import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_GUEST, guestErrors, loadGuestDraft, saveGuestDraft, clearGuestDraft } from './guestDetails.ts';

test('every field except the landmark is required', () => {
  assert.deepEqual(Object.keys(guestErrors(EMPTY_GUEST)).sort(), ['city', 'email', 'line1', 'name', 'phone', 'state', 'zipCode']);
});
test('a complete form passes; wrong phone, PIN and email are caught', () => {
  const ok = { ...EMPTY_GUEST, name: 'Asha', phone: '9876543210', email: 'a@b.in', zipCode: '530002', line1: '12 Beach Road', city: 'Vizag', state: 'Andhra Pradesh' };
  assert.deepEqual(guestErrors(ok), {});
  assert.deepEqual(Object.keys(guestErrors({ ...ok, phone: '1234567890', zipCode: '012345', email: 'a@b' })).sort(), ['email', 'phone', 'zipCode']);
});

test('guest details survive a failed payment round trip in the same tab', () => {
  const m = new Map<string, string>();
  const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  const filled = { ...EMPTY_GUEST, name: 'Asha', phone: '9876543210', email: 'a@b.in', zipCode: '532222', line1: '12 Street', city: 'Palasa', state: 'Andhra Pradesh' };
  assert.deepEqual(loadGuestDraft(s), EMPTY_GUEST);
  saveGuestDraft(filled, s);
  assert.deepEqual(loadGuestDraft(s), filled);
  // Junk or foreign values never reach the form.
  m.set('to_guest_checkout', JSON.stringify({ name: 7, city: 'X', extra: 'y' }));
  assert.deepEqual(loadGuestDraft(s), { ...EMPTY_GUEST, city: 'X' });
  m.set('to_guest_checkout', '{oops');
  assert.deepEqual(loadGuestDraft(s), EMPTY_GUEST);
  // Paid: forgotten.
  saveGuestDraft(filled, s);
  clearGuestDraft(s);
  assert.deepEqual(loadGuestDraft(s), EMPTY_GUEST);
  // An emptied form isn't stored.
  saveGuestDraft(filled, s);
  saveGuestDraft(EMPTY_GUEST, s);
  assert.equal(m.size, 0);
});
