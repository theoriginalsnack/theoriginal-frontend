import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchState, placeFrom } from './pincode.ts';

test('India Post response → district and our state spelling', () => {
  const json = [{ Status: 'Success', PostOffice: [{ District: 'Srikakulam', State: 'Andhra Pradesh', Block: 'Palasa' }] }];
  assert.deepEqual(placeFrom(json), { city: 'Srikakulam', state: 'Andhra Pradesh' });
  assert.equal(placeFrom([{ Status: 'Error', PostOffice: null }]), null);
  assert.equal(placeFrom(null), null);
});

test('state names: & vs and, old names, unknown', () => {
  assert.equal(matchState('Jammu & Kashmir'), 'Jammu and Kashmir');
  assert.equal(matchState('Pondicherry'), 'Puducherry');
  assert.equal(matchState('Atlantis'), '');
});
