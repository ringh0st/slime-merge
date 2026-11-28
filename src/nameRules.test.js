// node --test src/nameRules.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLOCKED_PARTS, BLOCKED_WORDS, isBlockedName } from './nameRules.js';

test('blocked names are refused, friendly ones are not', () => {
  for (const name of ['Nazi Kid', 'N4zi', 'Free Palestine', 'FreePalestine', 'Israel Fan', 'TrumpFan', 'Trump 2028', 'isis', 'Hitler88', 'sh1t', 'Killer', 'The Admin'])
    assert.ok(isBlockedName(name), `${name} should be blocked`);
  for (const name of ['Rini', 'HappyMochi42', 'Trumpet Star', 'Crisis Cat', 'Horizon', 'Midfield', 'Gazelle', 'Sparky Pony', 'Bubbly Bee', 'SkillMaster', 'Peacock', 'Canal Boat', 'Spicy Taco', 'Parsec', 'Shooting Star', 'Bass Fish'])
    assert.ok(!isBlockedName(name), `${name} should be allowed`);
});

test('the server blocks the same words', () => {
  const sql = readFileSync(new URL('../supabase/slime_records.sql', import.meta.url), 'utf8');
  const list = (name) => JSON.stringify(sql.match(new RegExp(`${name} text\\[\\] := array\\[([^\\]]*)\\]`))?.[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1)));
  assert.equal(list('v_parts'), JSON.stringify(BLOCKED_PARTS));
  assert.equal(list('v_words'), JSON.stringify(BLOCKED_WORDS));
});
