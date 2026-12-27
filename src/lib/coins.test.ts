import test from 'node:test';
import assert from 'node:assert/strict';
import { billAfterCoins, coinsForBag, coinsForValue, type CoinRules } from './coins.ts';

const rules: CoinRules = { enabled: true, earnPercent: 5, redeemCapPercent: 10, expiryDays: 90, welcomeCoins: 10, gstPercent: 5, pricesIncludeGst: true };

test('counts 5% of the value before GST, rounded down', () => {
  assert.equal(coinsForValue(300, 5), 15);
  assert.equal(coinsForValue(550, 5), 27);
  assert.equal(coinsForBag(630, rules), 30);
  assert.equal(coinsForBag(600, rules), 28);
  assert.equal(coinsForBag(600, { ...rules, pricesIncludeGst: false }), 30);
  assert.equal(coinsForBag(0, rules), 0);
});

test('coins come off before GST, so GST added on top shrinks with them (as the server charges)', () => {
  // Goods 2750, 150 coins, 5% on top: 2600 + 130 = 2730 (not 2887.50 - 150 = 2737.50).
  assert.deepEqual(billAfterCoins(2750, 150, false, 5), { gst: 130, payable: 2730 });
  // Prices include GST: a coin is exactly ₹1 off.
  assert.deepEqual(billAfterCoins(1460, 139, true, 5), { gst: 62.9, payable: 1321 });
  assert.deepEqual(billAfterCoins(100, 500, false, 5), { gst: 0, payable: 0 });
});
