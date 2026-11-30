// Production or staging (owner: "another env … to test new developments before production"). The `staging` branch is
// built with VITE_STAGE=staging and published at slime.lumipals.app/staging/ (deploy workflow). The test copy uses
// the same Supabase project as the real game but its own area in it (the `slime_dev` schema, from
// supabase/dev/slime_dev.sql), so test scores, names, reports and Insights never mix with the real ones; its Arena
// channels have their own names, so test players only meet test players. On the phone it keeps its own memory
// (storage keys start with "staging:", so trying it never touches the real game's save), shows a TEST label, and has
// no sign-in or goo for money.
export const isStaging = import.meta.env?.VITE_STAGE === 'staging';
export const STORE_PREFIX = isStaging ? 'staging:' : '';
/** The database area the game talks to (null: the normal one). */
export const DB_SCHEMA = isStaging ? 'slime_dev' : null;
/** The start of the Arena's live channel names. */
export const CHANNEL_PREFIX = isStaging ? 'dev-' : '';
/**
 * The Slime Arena is still being made (owner: "the arena in prod 'coming soon…' with cute slimes jumping"): the real
 * game shows a coming-soon screen in its place, the staging copy has the real Arena to try.
 */
export const isArenaOpen = isStaging;
