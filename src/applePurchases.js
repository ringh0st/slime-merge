// Goo bought inside the iPhone app, through Apple's in-app purchases (StoreKit). Apple requires this for anything
// sold for real money in an app; the website sells the same three packs through the shared checkout (purchases.js).
//
// Signed in: Apple's payment sheet → the app sends the transaction's id to the shared server (the prism repository's
// apple-purchase function), which asks Apple what was bought and adds the goo to the account's goo bought
// (slime_goo_bought), the same ledger as the website's packs, so it reaches every device and a refund is taken back.
// A guest: the goo goes straight onto this phone, like all a guest's goo (StoreKit has already checked the payment).
// Either way Apple is told it was delivered only after the goo is in, and a purchase paid but not delivered (the app
// closed, no network) waits on the phone and is delivered the next time the app opens.
import { Capacitor } from '@capacitor/core';
import { supabase } from './account.js';
import { store } from './storage.js';
import { GOO_PACKS } from './purchases.js';

/** The iPhone app sells goo through Apple (Android would need Google Play's own billing, not set up yet). */
export const canBuyInApp = Capacitor.getPlatform() === 'ios';

const BUNDLE_ID = 'com.ringh0st.slimemerge';

/** Goo pack → App Store product. Must match GOO_PACK_FOR_PRODUCT in prism's supabase/functions/_shared/appStore.ts. */
export const APPLE_GOO_PRODUCTS = {
  'goo-1000': 'com.ringh0st.slimemerge.goo1000',
  'goo-6000': 'com.ringh0st.slimemerge.goo6000',
  'goo-13000': 'com.ringh0st.slimemerge.goo13000',
};

const packOfProduct = (productId) => Object.keys(APPLE_GOO_PRODUCTS).find((id) => APPLE_GOO_PRODUCTS[id] === productId);
const gooOfPack = (packId) => GOO_PACKS.find((pack) => pack.id === packId)?.goo ?? 0;

// Guest purchases already put on this phone (so one can't be added twice if telling Apple failed).
const DELIVERED_KEY = 'slime.appleGooDelivered';

// The StoreKit plugin is only loaded in the app, and only when the shop needs it.
// The plugin is never returned from an async function or awaited itself: Capacitor's plugin object answers every
// property, `then` too, so `await plugin` waits forever (the Shop said "no answer (start)").
let plugin = null;
let connecting = null;
function connectAppStore() {
  connecting ??= (async () => {
    const { NativePurchases } = await import('@capgo/native-purchases');
    // Nothing is marked as delivered until the goo is in.
    await NativePurchases.configure({ autoFinishTransactions: false });
    plugin = NativePurchases;
  })().catch((error) => {
    connecting = null;
    throw error;
  });
  return connecting;
}

/** Gives up on a step of the App Store that never answers, so the Shop can say so instead of waiting forever. */
const withTimeout = (promise, step, ms = 15000) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`no answer (${step})`)), ms))]);

/**
 * Each pack's price as the App Store shows it in the player's own currency, and what the App Store answered (shown
 * small in the Shop when a pack is missing, so a screenshot tells why): { prices: { 'goo-1000': '0,99 €', … }, report }.
 */
export async function fetchApplePrices() {
  await withTimeout(connectAppStore(), 'start');
  const { products } = await withTimeout(plugin.getProducts({ productIdentifiers: Object.values(APPLE_GOO_PRODUCTS) }), 'packs');
  const priceOf = Object.fromEntries(products.map((product) => [product.identifier, product.priceString]));
  const country = await withTimeout(plugin.getStorefront(), 'country', 5000)
    .then((storefront) => storefront.countryCode)
    .catch((error) => error?.message ?? 'unknown');
  return {
    prices: Object.fromEntries(Object.entries(APPLE_GOO_PRODUCTS).map(([packId, productId]) => [packId, priceOf[productId]])),
    report: `App Store ${country}: ${products.length} of ${Object.keys(APPLE_GOO_PRODUCTS).length} packs${products.length ? ` (${products.map((product) => product.identifier.split('.').pop()).join(', ')})` : ''}`,
  };
}

/**
 * Puts a paid purchase's goo in, then tells Apple it's delivered.
 * @returns {'account'|'phone'|null} where the goo went (null: it waits for a sign-in or the network)
 */
async function deliver(transaction, userId, addGoo) {
  const packId = packOfProduct(transaction.productIdentifier);
  if (!packId) return null;
  let where;
  if (userId) {
    // The server credits the account the purchase was stamped with; the game then collects it (collectBoughtGoo).
    const { data, error } = await supabase.functions.invoke('apple-purchase', {
      body: { transactionId: transaction.transactionId, bundleId: BUNDLE_ID },
    });
    if (error || !data?.granted) return null;
    where = 'account';
  } else {
    // Bought for an account, then signed out before it arrived: it waits for that sign-in.
    if (transaction.appAccountToken) return null;
    const delivered = store.get(DELIVERED_KEY, []);
    if (!delivered.includes(transaction.transactionId)) {
      addGoo(gooOfPack(packId));
      store.set(DELIVERED_KEY, [...delivered, transaction.transactionId].slice(-50));
    }
    where = 'phone';
  }
  await connectAppStore();
  await plugin.finishTransaction({ transactionId: transaction.transactionId }).catch(() => {});
  return where;
}

/**
 * Opens Apple's payment sheet for a pack and delivers the goo.
 * @param userId the signed-in player (null for a guest)
 * @param addGoo (n) => void, adds goo on this phone (a guest's purchase)
 * @returns {Promise<{ where?: 'account'|'phone', problem?: string } | null>} null when the sheet was closed without buying
 */
export async function buyGooInApp(packId, userId, addGoo) {
  await connectAppStore();
  let transaction;
  try {
    transaction = await plugin.purchaseProduct({
      productIdentifier: APPLE_GOO_PRODUCTS[packId],
      quantity: 1,
      // Stamps the purchase with the buyer's account, so the server credits the right player.
      ...(userId ? { appAccountToken: userId } : {}),
      autoAcknowledgePurchases: false,
    });
  } catch (error) {
    if (/cancel/i.test(error?.message ?? '')) return null;
    return { problem: 'The purchase didn’t go through. You were not charged.' };
  }
  const where = await deliver(transaction, userId, addGoo);
  return where ? { where } : { problem: 'Your payment went through, but the coins are late. They arrive when you open the app again.' };
}

/**
 * Delivers purchases that were paid but never delivered (called when the app opens, and after signing in).
 * @returns {Promise<boolean>} whether any went onto the account (so the game should collect it)
 */
export async function deliverWaitingApplePurchases(userId, addGoo) {
  if (!canBuyInApp) return false;
  await connectAppStore();
  const { transactions } = await plugin.getUnfinishedTransactions();
  let toAccount = false;
  for (const transaction of transactions) {
    const where = await deliver(transaction, userId, addGoo).catch(() => null);
    if (where === 'account') toAccount = true;
  }
  return toAccount;
}
