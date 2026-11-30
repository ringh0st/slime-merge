// Makes supabase/dev/slime_dev.sql: the staging copy's own area (schema `slime_dev`) in the same Supabase project as
// the real game (src/stage.js). It is the real SQL files, in order, with every `public.` table and function moved to
// `slime_dev.`, so the test copy has the same tables and functions but never touches the real ones.
// Run `npm run dev-sql` after changing any file in supabase/, then run the output in Supabase's SQL Editor.
import { readFileSync, writeFileSync } from 'node:fs';

const FILES = ['slime_records', 'slime_accounts', 'slime_testers', 'slime_name_notices', 'slime_insights'];
const SCHEMA = 'slime_dev';

const parts = FILES.map((name) => {
  const sql = readFileSync(new URL(`../supabase/${name}.sql`, import.meta.url), 'utf8')
    .replaceAll('public.', `${SCHEMA}.`)
    .replaceAll('set search_path = public', `set search_path = ${SCHEMA}, public`)
    // Policies and constraints are named per table, so only the names inside the test area change.
    .replace(/on schema public/g, `on schema ${SCHEMA}`);
  return `-- ============================== ${name}.sql ==============================\n\n${sql}`;
});

const head = `-- The staging copy's own area in the Supabase project (made by scripts/make-dev-sql.mjs from the files in
-- supabase/; don't edit by hand). Creates the schema \`${SCHEMA}\` with the same tables and functions as the real
-- game, so slime.lumipals.app/staging/ never touches real scores, names or counts. Safe to run again.
-- After running it once: Project Settings -> Data API -> Exposed schemas: add \`${SCHEMA}\`, Save.
create schema if not exists ${SCHEMA};
grant usage on schema ${SCHEMA} to anon, authenticated;
`;

const tail = `
-- The test admin page's password (slime.lumipals.app/staging/?stats); change it if you like.
insert into ${SCHEMA}.slime_owner (id, password) values (1, extensions.crypt('test1234', extensions.gen_salt('bf'))) on conflict (id) do update set password = excluded.password;
-- The owner as a tester here too: every jar open when playing as Rinny.
insert into ${SCHEMA}.slime_testers (name) select 'Rinny' where not exists (select 1 from ${SCHEMA}.slime_testers where name = 'Rinny');
-- The Data API picks up the new area.
notify pgrst, 'reload schema';
`;

writeFileSync(new URL(`../supabase/dev/${SCHEMA}.sql`, import.meta.url), `${head}\n${parts.join('\n\n')}\n${tail}`);
console.log(`supabase/dev/${SCHEMA}.sql written`);
