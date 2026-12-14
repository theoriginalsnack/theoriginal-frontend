import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOX,
  PRODUCTS,
  buildBoxWhatsAppUrl,
  canFitPack,
  computeBoxTotals,
  formatBoxWeight,
} from './box.config.ts';

describe('box.config calculations', () => {
  it('computes exact subtotal and weight for mixed grades and pack sizes', () => {
    const w180 = PRODUCTS.find((p) => p.id === 'w180')!;
    const w240 = PRODUCTS.find((p) => p.id === 'w240')!;
    const w320 = PRODUCTS.find((p) => p.id === 'w320')!;

    const totals = computeBoxTotals([
      { productId: 'w180', packGm: 500, quantity: 1, unitPrice: w180.prices![500] },
      { productId: 'w240', packGm: 350, quantity: 1, unitPrice: w240.prices![350] },
      { productId: 'w320', packGm: 500, quantity: 1, unitPrice: w320.prices![500] },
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

  it('keeps Skinny unpriced and encodes WhatsApp links properly', () => {
    const skinny = PRODUCTS.find((p) => p.id === 'skinny')!;
    assert.equal(skinny.prices, null);
    assert.equal(
      buildBoxWhatsAppUrl(BOX.copy.needMoreMessage),
      'https://wa.me/916302009886?text=Hi%2C%20I%20want%20a%20bigger%20TO%20Box',
    );
    assert.equal(
      buildBoxWhatsAppUrl(BOX.copy.skinnyMessage),
      'https://wa.me/916302009886?text=Hi%2C%20I%20want%20to%20order%20Skinny%20cashews',
    );
  });
});
