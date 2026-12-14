import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DELIVERY_DAYS,
  LAUNCH_OFFER,
  PRODUCTS,
  buildWhatsAppOrderUrl,
  formatInrWhole,
  getEffectivePrice,
  originFor,
  shouldShowHyderabadHub,
} from './order.config.ts';

test('PRODUCTS prices match exact INR catalog and Skinny is price on request', () => {
  const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
  assert.deepEqual(byId.w180.prices, { 500: 730, 350: 510 });
  assert.deepEqual(byId.w240.prices, { 500: 600, 350: 420 });
  assert.deepEqual(byId.w320.prices, { 500: 580, 350: 410 });
  assert.deepEqual(byId.splits.prices, { 500: 590, 350: 410 });
  assert.equal(byId.skinny.prices, null);

  // Subtotals when launch offer is disabled
  assert.equal(LAUNCH_OFFER.enabled, false);
  assert.equal(getEffectivePrice(byId.w180.prices![500]) * 2, 1460);
  assert.equal(getEffectivePrice(byId.w180.prices![350]) * 3, 1530);
  assert.equal(getEffectivePrice(byId.w240.prices![500]) * 2, 1200);
  assert.equal(getEffectivePrice(byId.w320.prices![350]) * 4, 1640);
  assert.equal(getEffectivePrice(byId.splits.prices![500]) * 2, 1180);
  assert.equal(formatInrWhole(1460), '₹1,460');
});

test('originFor follows Andhra Pradesh -> Palasa and Telangana/Bangalore -> Hyderabad with override', () => {
  assert.equal(originFor('Andhra Pradesh'), 'Palasa');
  assert.equal(originFor('AP'), 'Palasa');
  assert.equal(originFor('Telangana'), 'Hyderabad');
  assert.equal(originFor('Bangalore'), 'Hyderabad');
  assert.equal(originFor('Karnataka', 'Bengaluru'), 'Hyderabad');
  assert.equal(originFor('Maharashtra', 'Mumbai'), 'Palasa');
  assert.equal(originFor('Andhra Pradesh', 'Visakhapatnam', 'Hyderabad'), 'Hyderabad');
  assert.equal(originFor('Telangana', 'Hyderabad', 'Palasa'), 'Palasa');

  assert.equal(shouldShowHyderabadHub('Palasa', 'Visakhapatnam', 'Andhra Pradesh'), false);
  assert.equal(shouldShowHyderabadHub('Palasa', 'Bengaluru', 'Karnataka'), true);
  assert.equal(shouldShowHyderabadHub('Hyderabad', 'Bengaluru', 'Karnataka'), false);
  assert.equal(DELIVERY_DAYS, null);
});

test('WhatsApp order link URL-encodes name, pack size, and quantity', () => {
  assert.equal(
    buildWhatsAppOrderUrl('W180', 500, 2),
    'https://wa.me/916302009886?text=Hi%2C%20I%20want%20to%20order%20W180%2C%20500%20gm%2C%202',
  );
  assert.equal(
    buildWhatsAppOrderUrl('2 Splits', 350, 3),
    'https://wa.me/916302009886?text=Hi%2C%20I%20want%20to%20order%202%20Splits%2C%20350%20gm%2C%203',
  );
});
