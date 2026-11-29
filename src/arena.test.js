import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meetRocks, rocksFor } from './arena.js';

test('small merges throw nothing, bigger ones more, combos and fever add', () => {
  assert.equal(rocksFor(2), 0);
  assert.equal(rocksFor(4), 1);
  assert.equal(rocksFor(8), 3);
  assert.equal(rocksFor(9), 4);
  assert.equal(rocksFor(2, 3), 1);
  assert.equal(rocksFor(6, 1, true), 4);
});

test('rocks thrown knock back rocks on their way first', () => {
  assert.deepEqual(meetRocks(3, 2), { incoming: 1, thrown: 0, knocked: 2 });
  assert.deepEqual(meetRocks(1, 4), { incoming: 0, thrown: 3, knocked: 1 });
});
