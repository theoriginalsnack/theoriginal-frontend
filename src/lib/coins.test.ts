import test from 'node:test';
import assert from 'node:assert/strict';
import { coinsForBag, coinsForValue, type CoinRules } from './coins.ts';

const rules: CoinRules = { enabled: true, earnPercent: 5, redeemCapPercent: 10, expiryDays: 90, welcomeCoins: 10, gstPercent: 5, pricesIncludeGst: true };

test('counts 5% of the value before GST, rounded down', () => {
  assert.equal(coinsForValue(300, 5), 15);
  assert.equal(coinsForValue(550, 5), 27);
  assert.equal(coinsForBag(630, rules), 30);
  assert.equal(coinsForBag(600, rules), 28);
  assert.equal(coinsForBag(600, { ...rules, pricesIncludeGst: false }), 30);
  assert.equal(coinsForBag(0, rules), 0);
});
