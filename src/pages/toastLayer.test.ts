import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const zOf = (source: string, selector: string) => {
  const block = source.split(selector + ' {')[1] ?? source.split(selector + '{')[1];
  const m = block?.split('}')[0].match(/z-index:\s*(\d+)/);
  return m ? Number(m[1]) : NaN;
};

// The bag drawer covers a phone screen; a stock-limit or bag error toast behind it was never seen.
test('the global toast shows above the bag drawer and dialogs', () => {
  const toast = zOf(css('index.css'), '.global-toast');
  const drawer = zOf(css('styles/cart-drawer.css'), '.cd-overlay');
  assert.ok(drawer > 0);
  assert.ok(toast > drawer, `toast z-index ${toast} must beat the drawer's ${drawer}`);
  assert.ok(toast > zOf(css('styles/app.css'), '.dialog-overlay'));
});
