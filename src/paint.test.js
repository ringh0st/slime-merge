import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAINT, isFever, matchWinner, paintShare, roundWinner, stealOwner, botMove, splashTarget, splashGain } from './paint.js';

test('a merge takes the color of the newer slime', () => {
  assert.equal(stealOwner({ owner: 0, born: 100 }, { owner: 1, born: 200 }), 1);
  assert.equal(stealOwner({ owner: 0, born: 300 }, { owner: 1, born: 200 }), 0);
  assert.equal(stealOwner({ owner: 1, born: 5 }, { owner: 1, born: 9 }), 1);
});

test('the share is by size, so one big slime beats a few small ones', () => {
  assert.deepEqual(paintShare([]), [0.5, 0.5]);
  const [pink, green] = paintShare([{ owner: 0, r: 40 }, { owner: 1, r: 20 }, { owner: 1, r: 20 }]);
  assert.ok(Math.abs(pink - 2 / 3) < 1e-9 && Math.abs(green - 1 / 3) < 1e-9);
  assert.deepEqual(paintShare([{ owner: 0, r: 10 }, { r: 50 }]), [1, 0], 'pieces nobody owns do not count');
});

test('rounds, fever and the best of three', () => {
  assert.equal(roundWinner([0.62, 0.38]), 0);
  assert.equal(roundWinner([0.4, 0.6]), 1);
  assert.equal(roundWinner([0.501, 0.499]), null);
  assert.ok(isFever(PAINT.feverMs) && isFever(1) && !isFever(PAINT.feverMs + 1) && !isFever(0));
  assert.equal(matchWinner([1, 1]), null);
  assert.equal(matchWinner([2, 0]), 0);
  assert.equal(matchWinner([1, 2]), 1);
});

test('the computer steals when it can, and splashes where the other color is thickest', () => {
  const radius = (tier) => 15 + tier * 10;
  const pieces = [
    { x: 80, y: 560, r: radius(2), tier: 2, owner: 0 },
    { x: 300, y: 560, r: radius(1), tier: 1, owner: 1 },
  ];
  // Holding a tier 2: onto pink's tier 2 (a steal), not by its own tier 1.
  const move = botMove(pieces, [2, 1], radius, 1, { lineY: 120, width: 400, slip: 0 });
  assert.ok(Math.abs(move.x - 80) < 40);
  assert.equal(move.swap, false);
  // Holding a tier 3 with a tier 1 next: it swaps to merge with its own tier 1.
  const swap = botMove(pieces, [3, 1], radius, 1, { lineY: 120, width: 400, slip: 0 });
  assert.equal(swap.swap, true);
  const target = splashTarget([...pieces, { x: 110, y: 540, r: 30, tier: 1, owner: 0 }], 1);
  assert.ok(target.x < 150 && target.gain > 0);
  assert.equal(splashGain(3, true, true), 12);
});
