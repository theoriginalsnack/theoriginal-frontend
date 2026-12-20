import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DELIVERY_DAYS,
  LAUNCH_OFFER,
  buildWhatsAppOrderUrl,
  formatInrWhole,
  getEffectivePrice,
  originFor,
  shouldShowHyderabadHub,
} from './order.config.ts';

test('prices stay as entered while the launch offer is off', () => {
  assert.equal(LAUNCH_OFFER.enabled, false);
  assert.equal(getEffectivePrice(730) * 2, 1460);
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
