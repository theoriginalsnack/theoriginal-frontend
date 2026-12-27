import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.tsx') ? [p] : [];
  });

// An inline grid-template-columns beats every @media rule, so the grid never collapses on a phone
// (the privacy policy's two-column cards ran 34px off a 375px screen). Use a class instead.
test('storefront grids take their columns from CSS, not inline styles', () => {
  const root = new URL('..', import.meta.url).pathname;
  const offenders = [...files(join(root, 'pages')), ...files(join(root, 'components'))].filter((f) => /gridTemplateColumns/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(offenders, []);
});
