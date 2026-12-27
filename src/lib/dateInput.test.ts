// India: a local midnight is the previous day in UTC, which is what used to shift saved dates.
process.env.TZ = 'Asia/Kolkata';
import test from 'node:test';
import assert from 'node:assert/strict';
import { dateFieldValue, fromDateInput, toDateInput } from './dateInput.ts';

test('picked dates are local days; until-dates last the whole day', () => {
  const start = new Date(fromDateInput('2026-12-31'));
  const end = new Date(fromDateInput('2026-12-31', true));
  assert.equal(start.getDate(), 31);
  assert.equal(start.getHours(), 0);
  assert.equal(end.getDate(), 31);
  assert.equal(end.getHours(), 23);
  assert.equal(end.getMinutes(), 59);
  // Round trip shows the same day in the date input.
  assert.equal(toDateInput(fromDateInput('2026-12-31')), '2026-12-31');
  assert.equal(toDateInput(fromDateInput('2026-12-31', true)), '2026-12-31');
  assert.equal(toDateInput(null), '');
  assert.equal(toDateInput('2026-12-25'), '2026-12-25');
});

test('saving a form without touching a saved date keeps the same day', () => {
  const savedFrom = fromDateInput('2026-12-31'); // 2026-12-30T18:30:00.000Z
  const savedUntil = fromDateInput('2027-01-15', true);
  assert.equal(dateFieldValue(savedFrom), savedFrom);
  assert.equal(dateFieldValue(savedUntil, true), savedUntil);
  assert.equal(dateFieldValue('2026-12-31'), savedFrom);
});
