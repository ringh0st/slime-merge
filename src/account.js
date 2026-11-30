// Rinimini Games accounts: one Google or Apple sign-in for all the games (the same Supabase project as Lumipals).
// Signing in is optional; a guest plays as before with progress on the phone. Signed in, the phone's Slime Merge
// progress is combined with the account's copy and saved there after every game (supabase/slime_accounts.sql).
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { App as NativeApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { isNative } from './native.js';
import { SERVER_URL, API_KEY, moveNames } from './records.js';
import { store } from './storage.js';
import { DB_SCHEMA, STORE_PREFIX, isStaging } from './stage.js';
import { SAVE_KEYS, addsSomething, combineSaves } from './game/saveMerge.js';

export const supabase = createClient(SERVER_URL, API_KEY, {
  auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: `${STORE_PREFIX}slime.auth` },
  db: { schema: DB_SCHEMA ?? 'public' },
});

/** Which sign-in providers are switched on in Supabase ({ google: true, apple: false, … }), asked once. */
let providers = null;
export function enabledProviders() {
  providers ??= fetch(`${SERVER_URL}/auth/v1/settings`, { headers: { apikey: API_KEY } })
    .then((response) => (response.ok ? response.json() : {}))
    .then((settings) => settings.external ?? {})
    .catch(() => {
      providers = null;
      return {};
    });
  return providers;
}

/** Where sign-in brings the store app back (the URL scheme in ios/App/App/Info.plist and AndroidManifest.xml). */
export const NATIVE_AUTH_REDIRECT = 'com.ringh0st.slimemerge://auth';

/**
 * Sign in with Google or Apple. On the website the page goes to the provider and comes back here. In the store app
 * (owner: "I want apple and google sign in" in the app) the provider opens in a secure Safari sheet and comes back
 * through the app's own link (`listenForSignIn`), the way Lumipals does it.
 */
export async function signIn(provider) {
  if (!isNative) return supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}${window.location.pathname}` } });
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: NATIVE_AUTH_REDIRECT, skipBrowserRedirect: true } });
  if (error) return { error };
  await Browser.open({ url: data.url, presentationStyle: 'popover' });
  return { error: null };
}
export const signOut = () => supabase.auth.signOut();

/**
 * Deletes the signed-in player's Rinimini Games account and everything kept with it (Apple's rule: an app that
 * makes accounts lets players delete them in the app). The same server function Lumipals uses (delete_my_account);
 * the progress on this phone stays.
 */
export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return error.message;
  await supabase.auth.signOut();
  return null;
}

/** In the store app, sign-in comes back as com.ringh0st.slimemerge://auth?code=…: finish it and close the sheet. */
function listenForSignIn() {
  if (!isNative) return () => {};
  const listener = NativeApp.addListener('appUrlOpen', async ({ url }) => {
    if (!url.startsWith(NATIVE_AUTH_REDIRECT)) return;
    const code = new URL(url).searchParams.get('code');
    if (code) await supabase.auth.exchangeCodeForSession(code).catch(() => {});
    Browser.close().catch(() => {});
  });
  return () => listener.then((handle) => handle.remove());
}

/** This phone's progress, as kept in an account. */
export const localSave = () => Object.fromEntries(SAVE_KEYS.map((key) => [key, store.get(`slime.${key}`, null)]).filter(([, value]) => value != null));
/** Keep a combined copy on the phone: only the keys either copy had (an empty value isn't written over nothing). */
const writeLocal = (save, had) => SAVE_KEYS.forEach((key) => had.has(key) && save[key] != null && store.set(`slime.${key}`, save[key]));

/** Save this phone's progress to the account (after a game, or a purchase). Quiet when offline. */
export async function pushSave(userId) {
  if (!userId) return;
  await supabase.from('slime_saves').upsert({ user_id: userId, save: localSave(), updated_at: new Date().toISOString() }).then(
    () => {},
    () => {},
  );
}

/**
 * Right after signing in (or opening the game signed in): combine the account's copy with the phone's, keep the
 * result on both. @returns true when the phone got something new from the account (the game then reloads it).
 */
export async function syncSave(userId) {
  const { data, error } = await supabase.from('slime_saves').select('save').eq('user_id', userId).maybeSingle();
  if (error) return false;
  const mine = localSave();
  const theirs = data?.save ?? {};
  // Every device of an account owns its nicknames with the account's key: names this device claimed move over.
  if (theirs.nameKey && mine.nameKey && theirs.nameKey !== mine.nameKey) await moveNames(mine.nameKey, theirs.nameKey);
  const isNew = addsSomething(mine, theirs);
  const combined = combineSaves(mine, theirs);
  writeLocal(combined, new Set([...Object.keys(mine), ...Object.keys(theirs)]));
  // A Lumipals nickname is the player's name everywhere.
  const { data: profile } = await supabase.from('profiles').select('nickname').eq('id', userId).maybeSingle();
  if (profile?.nickname && !mine.name) store.set('slime.name', profile.nickname);
  await pushSave(userId);
  return isNew;
}

/** The last sync of the account (resolves at once when there's none), so name checks wait for the account's key. */
let lastSync = Promise.resolve();
export const whenSynced = () => lastSync;

/**
 * The signed-in player ({ id, name, email } or null) and whether sign-in has been checked yet. Opening the game
 * signed in, or coming back from Google, combines the saves once; a phone that got something new reloads to show it.
 */
export function useAccount() {
  const [state, setState] = useState({ user: null, isReady: false });
  useEffect(() => {
    // The staging copy has no sign-in: it never touches a real account's save.
    if (isStaging) {
      setState({ user: null, isReady: true });
      return undefined;
    }
    let synced = null;
    const take = (session) => {
      const user = session?.user ?? null;
      setState({ user: user && { id: user.id, name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? '', email: user.email ?? '' }, isReady: true });
      if (user && synced !== user.id) {
        synced = user.id;
        lastSync = syncSave(user.id).then((isNew) => {
          if (isNew) window.location.reload();
        });
      }
      // Back from Google: take ?code=… out of the address.
      if (user && window.location.search.includes('code=')) window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
    };
    supabase.auth.getSession().then(({ data }) => take(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => take(session));
    const stopListening = listenForSignIn();
    return () => {
      data.subscription.unsubscribe();
      stopListening();
    };
  }, []);
  return state;
}

/** Whether this player is on the testers' list (slime_testers.sql): by the signed-in account, or a nickname they own. */
export async function isTester(key) {
  const { data, error } = await supabase.rpc('slime_is_tester', { p_key: key });
  return !error && data === true;
}
