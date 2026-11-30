// Production or staging (owner: "another env … to test new developments before production"). The `staging` branch is
// built with VITE_STAGE=staging and published at slime.lumipals.app/staging/ (deploy workflow). The test copy talks
// to its own Supabase project (VITE_SUPABASE_URL / VITE_SUPABASE_KEY), keeps its own memory on the phone (storage
// keys start with "staging:", so trying it never touches the real game's save), shows a TEST label, and has no
// sign-in or goo for money (those are set up for the real game only).
export const isStaging = import.meta.env?.VITE_STAGE === 'staging';
export const STORE_PREFIX = isStaging ? 'staging:' : '';
