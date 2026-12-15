import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthKey, prevMonth, lastMonths, todayStr, daysBetween, daysInMonth } from '../js/core/dates.js';

test('monthKey corta a data', () => assert.equal(monthKey('2026-12-15'), '2026-12'));
test('prevMonth vira o ano em janeiro', () => assert.equal(prevMonth('2026-01'), '2025-12'));
test('prevMonth normal', () => assert.equal(prevMonth('2026-12'), '2026-11'));
test('lastMonths devolve do mais antigo ao atual', () =>
  assert.deepEqual(lastMonths('2026-02', 3), ['2025-12', '2026-01', '2026-02']));
test('daysInMonth fevereiro e dezembro', () => {
  assert.equal(daysInMonth('2026-02'), 28);
  assert.equal(daysInMonth('2028-02'), 29);
  assert.equal(daysInMonth('2026-12'), 31);
});
test('daysBetween conta dias', () => {
  assert.equal(daysBetween('2026-12-15', '2026-12-18'), 3);
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
});
test('todayStr usa data local', () => assert.equal(todayStr(new Date(2026, 0, 5)), '2026-01-05'));
import { addDays } from '../js/core/dates.js';
test('addDays atravessa mês e ano', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});
import { nextMonth } from '../js/core/dates.js';
test('nextMonth vira o ano em dezembro', () => assert.equal(nextMonth('2026-12'), '2027-01'));
