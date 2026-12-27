import test from 'node:test';
import assert from 'node:assert/strict';
import { apiMessage } from './apiMessage.ts';

test('field errors replace a bare "Validation failed"', () => {
  assert.equal(
    apiMessage('Validation failed', [
      { field: 'validUntil', message: 'validFrom must be earlier than validUntil' },
      { field: 'validUntil', message: 'validUntil must be in the future' },
    ]),
    'validFrom must be earlier than validUntil. validUntil must be in the future.',
  );
});

test('a specific message is kept, field details follow; no details → message as is', () => {
  assert.equal(apiMessage('Coupon not saved', [{ field: 'code', message: 'Code already exists' }]), 'Coupon not saved. Code already exists.');
  assert.equal(apiMessage('Only 3 items available'), 'Only 3 items available');
  assert.equal(apiMessage('Validation failed', [{ field: 'a', message: 'x' }, { field: 'b', message: 'x' }]), 'x.');
});
