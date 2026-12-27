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

// Returns & cancellations: the date/refund line ran into the item name ("500 gm27 Dec 2026").
test('a request item puts its date and refund on their own line', () => {
  const rules = css('styles/app.css').split('}').filter((r) => /(^|[\s,])\.request-meta\s*[,{]/.test(r));
  assert.ok(rules.some((r) => /display:\s*block/.test(r)), 'a .request-meta rule sets display: block');
});

// The closed phone menu is only faded out (opacity 0); its dozen links were still reached by Tab.
test('the closed phone menu is inert', () => {
  const nav = readFileSync(new URL('../components/Nav.tsx', import.meta.url), 'utf8');
  assert.match(nav, /className=\{`mobile-menu \$\{menuOpen \? 'open' : ''\}`\}[^>]*inert=\{!menuOpen\}/);
});

// The bag page offered a "+" on a sold-out suggestion (only a toast said no).
test('bag page suggestions cannot add a sold-out size', () => {
  const cart = readFileSync(new URL('../components/CartPageClient.tsx', import.meta.url), 'utf8');
  const plus = cart.split('className="luxury-prod-plus-btn"')[1]?.split('<svg')[0] ?? '';
  assert.match(plus, /disabled=\{!currentOpt\.inStock\}/);
});
