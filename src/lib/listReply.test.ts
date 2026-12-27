import test from 'node:test';
import assert from 'node:assert/strict';
import { itemsOf } from './listReply.ts';

test('list replies: array, page and resource-keyed shapes', () => {
  assert.deepEqual(itemsOf([1, 2]), [1, 2]);
  assert.deepEqual(itemsOf({ items: [3] }), [3]);
  // /cancellations/my and /returns/my answer { cancellations: [...] } / { returns: [...] }.
  assert.deepEqual(itemsOf({ cancellations: [{ id: 'c1' }] }, 'cancellations'), [{ id: 'c1' }]);
  assert.deepEqual(itemsOf({ returns: [] }, 'returns'), []);
  // Never undefined (React Query rejects undefined data).
  assert.deepEqual(itemsOf({ other: [1] } as never, 'returns'), []);
  assert.deepEqual(itemsOf(null), []);
});
