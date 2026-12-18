// 500 coins for signing in, once per account (prism's supabase/slime_signin_gift.sql). The server puts them on the
// account's coin ledger, so they arrive the same way as coins bought (purchases.js collectBoughtGoo).
import { supabase } from './account.js';

export const SIGNIN_GIFT = 500;

/** Asks for the gift. @returns the coins given now (0 when given before), or null when the server can't be reached. */
export async function claimSigninGift() {
  const { data, error } = await supabase.rpc('claim_slime_signin_gift');
  return error ? null : Number(data) || 0;
}
