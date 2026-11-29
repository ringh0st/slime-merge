import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOORS, doorsWaiting, isCalendarTime, openDoor, openableUpTo } from './calendar.js';
import { lookById } from './shop.js';

test('the calendar pays 1,000 goo in 31 doors of 10 to 100, New Year’s Eve 100', () => {
  assert.equal(DOORS.length, 31);
  assert.equal(DOORS.reduce((sum, d) => sum + d.goo, 0), 1000);
  assert.ok(DOORS.every((d) => d.goo >= 10 && d.goo <= 100));
  assert.equal(DOORS.at(-1).goo, 100);
});

test('five looks: two for Hanukkah, two for Christmas, all real looks', () => {
  const looks = DOORS.filter((d) => d.look);
  assert.equal(looks.length, 5);
  assert.equal(looks.filter((d) => d.holiday === 'hanukkah').length, 2);
  assert.equal(looks.filter((d) => d.holiday === 'christmas').length, 2);
  assert.ok(looks.every((d) => lookById(d.look)));
});

test('doors open by date, once, and missed ones can be caught up until January 7', () => {
  const dec3 = { year: 2026, month: 12, day: 3 };
  assert.equal(openableUpTo({ year: 2026, month: 11, day: 30 }), 0);
  assert.equal(doorsWaiting(null, dec3).length, 3);
  assert.equal(openDoor(null, 4, dec3), null);
  const first = openDoor(null, 2, dec3);
  assert.deepEqual(first.log.opened, [2]);
  assert.equal(openDoor(first.log, 2, dec3), null);
  const jan5 = { year: 2027, month: 1, day: 5 };
  assert.equal(openableUpTo(jan5), 31);
  assert.ok(isCalendarTime(jan5, [1]));
  assert.ok(!isCalendarTime({ year: 2027, month: 1, day: 8 }, [1]));
});
