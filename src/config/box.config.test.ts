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
    assert.equal(formatBoxWeight(BOX.maxGrams), '2 kg');
    assert.equal(totals.discountApplied, false);
    assert.equal(totals.discountAmount, 0);
    assert.equal(totals.finalSubtotal, 1730);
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

  it('applies discount only when enabled and minGrams rule is met', () => {
    const enabledBox = {
      ...BOX,
      discount: { ...BOX.discount, enabled: true, percent: 15, rule: { type: 'minGrams' as const, value: 1000 } },
    };

    const underRule = computeBoxTotals(
      [{ productId: 'w180', packGm: 500, quantity: 1, unitPrice: 730 }],
      enabledBox,
    );
    assert.equal(underRule.discountApplied, false);
    assert.equal(underRule.finalSubtotal, 730);

    const meetsRule = computeBoxTotals(
      [
        { productId: 'w180', packGm: 500, quantity: 1, unitPrice: 730 },
        { productId: 'w240', packGm: 500, quantity: 1, unitPrice: 600 },
      ],
      enabledBox,
    );
    assert.equal(meetsRule.discountApplied, true);
    assert.equal(meetsRule.subtotal, 1330);
    assert.equal(meetsRule.discountAmount, 200);
    assert.equal(meetsRule.finalSubtotal, 1130);
  });

  it('builds a URL-encoded WhatsApp link from config', () => {
    const url = buildBoxWhatsAppUrl(BOX.copy.needMoreMessage, BOX.whatsapp);
    assert.ok(url.startsWith(`https://wa.me/${BOX.whatsapp}?text=`));
    assert.ok(url.includes(encodeURIComponent(BOX.copy.needMoreMessage)));
  });
});
