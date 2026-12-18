import test from 'node:test';
import assert from 'node:assert/strict';
import { ageFromBirthday } from './age.js';

const dec18 = new Date(2026, 11, 18);

test('the age counts a birthday month already past', () => {
  assert.equal(ageFromBirthday(5, 2014, dec18), 12);
  assert.equal(ageFromBirthday(11, 1985, dec18), 41);
});

test('a birthday in this month or later counts as not had yet', () => {
  assert.equal(ageFromBirthday(12, 2013, dec18), 12);
  assert.equal(ageFromBirthday(3, 2014, new Date(2027, 1, 10)), 12);
});
