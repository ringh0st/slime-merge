import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extrasAfterGame } from './afterGame.js';

test('the week’s “Make a …” task counts the biggest slime of the game (round 5: it never did)', () => {
  const date = new Date('2026-12-28T12:00:00Z');
  const game = { score: 3000, top: 9, run: { kings: 1, rocks: 0, maxCombo: 3, rainbows: 0 }, jarId: 'classic', starJar: 'classic', isDaily: false, isTwist: false, streak: 0, tasksDone: 0, allTasks: false, jarGamesBefore: 0, habits: { games: 3, score: 3000, top: 7 } };
  const first = extrasAfterGame({ owned: [] }, game, date);
  const big = first.weekly.tasks.find((task) => task.kind === 'big2');
  assert.ok(big, 'this week has a Make a … task');
  assert.equal(big.have, Math.min(big.n, 1));
});
