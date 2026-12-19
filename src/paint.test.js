import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAINT, isFever, matchWinner, paintShare, roundWinner, stealOwner } from './paint.js';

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
