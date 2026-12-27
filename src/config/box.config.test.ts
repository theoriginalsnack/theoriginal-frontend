import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOX,
  buildBoxWhatsAppUrl,
  canFitPack,
  computeBoxTotals,
  formatBoxWeight,
} from './box.config.ts';

describe('box.config calculations', () => {
  it('computes exact subtotal and weight for mixed grades and pack sizes', () => {

    const totals = computeBoxTotals([
      { productId: 'w180', packGm: 500, quantity: 1, unitPrice: 730 },
      { productId: 'w240', packGm: 350, quantity: 1, unitPrice: 420 },
      { productId: 'w320', packGm: 500, quantity: 1, unitPrice: 580 },
    ]);

    assert.equal(totals.subtotal, 1730);
    assert.equal(totals.totalGrams, 1350);
    assert.equal(formatBoxWeight(totals.totalGrams), '1.35 kg');
    // 1.35 kg → 5% TO Box tier, per-unit rounding as in the cart.
    assert.equal(totals.percent, 5);
    assert.equal(totals.discountAmount, 86.5);
    assert.equal(totals.finalSubtotal, 1643.5);
    assert.equal(totals.nextPercent, 10);
    assert.equal(totals.overGrams, 2000);
  });

  it('formats grams below 1000 gm as gm and >= 1000 gm as kg', () => {
    assert.equal(formatBoxWeight(0), '0 gm');
    assert.equal(formatBoxWeight(350), '350 gm');
    assert.equal(formatBoxWeight(500), '500 gm');
    assert.equal(formatBoxWeight(850), '850 gm');
    assert.equal(formatBoxWeight(1000), '1 kg');
    assert.equal(formatBoxWeight(1350), '1.35 kg');
    assert.equal(formatBoxWeight(2000), '2 kg');
  });

  it('enforces maxGrams weight cap', () => {
    assert.equal(canFitPack(1500, 500, 2000), true);
    assert.equal(canFitPack(1650, 500, 2000), false);
    assert.equal(canFitPack(1650, 350, 2000), true);
    assert.equal(canFitPack(2000, 350, 2000), false);
  });

  it('uses the TO Box weight tiers: 10% over 2 kg, 15% over 5 kg', () => {
    const three = computeBoxTotals([{ productId: 'w180', packGm: 500, quantity: 6, unitPrice: 730 }]);
    assert.equal(three.percent, 10);
    assert.equal(three.discountAmount, 438);
    const six = computeBoxTotals([{ productId: 'w180', packGm: 500, quantity: 12, unitPrice: 700 }]);
    assert.equal(six.percent, 15);
    assert.equal(six.nextPercent, null);
    assert.equal(computeBoxTotals([]).discountApplied, false);
  });

  it('builds a URL-encoded WhatsApp link from config', () => {
    const url = buildBoxWhatsAppUrl(BOX.copy.needMoreMessage, BOX.whatsapp);
    assert.ok(url.startsWith(`https://wa.me/${BOX.whatsapp}?text=`));
    assert.ok(url.includes(encodeURIComponent(BOX.copy.needMoreMessage)));
  });
});
