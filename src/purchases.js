// Goo for real money: three packs sold through the same checkout as the Lumipals diamonds (the prism repository's
// create-checkout function and payment webhooks; supabase/slime_goo.sql there). Only on the website and only for a
// signed-in player; the store apps would need the stores' own in-app purchases, so they don't show it.
// The server keeps each player's goo bought as a running total; the game adds whatever it hasn't seen yet to the goo
// on the device (`slime.gooBoughtSeen`), so a purchase arrives once on every device, and a refund is taken back.
import { supabase } from './account.js';
import { store } from './storage.js';

/** The packs: id (as in the database), goo, and the price shown. */
export const GOO_PACKS = [
  { id: 'goo-1000', goo: 1000, price: '€0.99' },
  { id: 'goo-6000', goo: 6000, price: '€4.99', tag: 'Popular' },
  { id: 'goo-13000', goo: 13000, price: '€9.99', tag: 'Best value' },
];

/** How much more goo per euro a pack gives than the smallest one, rounded to 10% (0 for the smallest): 20 and 30. */
export function extraGooPercent(pack) {
  const perEuro = (p) => p.goo / parseFloat(p.price.replace(/[^\d.]/g, ''));
  return Math.round((perEuro(pack) / perEuro(GOO_PACKS[0]) - 1) * 10) * 10;
}

/** Opens the secure checkout page for a pack. Resolves with an error message when it can't. */
export async function buyGoo(packId) {
  const { data, error } = await supabase.functions.invoke('create-checkout', {
    body: { packId, returnUrl: `${window.location.origin}/?checkout=thanks` },
  });
  if (data?.url) {
    window.location.href = data.url;
    return null;
  }
  // The server says why (not signed in, a pack without a price yet, the payment service not set up): show that.
  const said = await error?.context?.json?.().catch(() => null);
  return said?.error ?? data?.error ?? `The shop’s checkout isn’t open yet (${error?.message ?? 'no answer'}). Try again later.`;
}

/** The goo bought so far on the account (0 if none or unreachable: then nothing changes). */
async function gooBoughtTotal(userId) {
  const { data, error } = await supabase.from('slime_goo_bought').select('goo').eq('user_id', userId).maybeSingle();
  return error ? null : (data?.goo ?? 0);
}

/**
 * Adds goo bought and not yet seen on this device (or takes back a refund). @returns the change (0 when none).
 * @param addGoo (n) => void, adds n goo (n may be negative) to the player's goo
 */
export async function collectBoughtGoo(userId, addGoo) {
  if (!userId) return 0;
  const total = await gooBoughtTotal(userId);
  if (total == null) return 0;
  const seen = store.get('slime.gooBoughtSeen', 0);
  const change = total - seen;
  if (change !== 0) {
    store.set('slime.gooBoughtSeen', total);
    addGoo(change);
  }
  return change;
}
