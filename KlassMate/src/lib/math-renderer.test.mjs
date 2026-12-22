import assert from 'node:assert/strict';
import test from 'node:test';

import { parseMathBlocks, parseMathDocument, parseMathLine } from './math-renderer.ts';

test('parses inline fractions into numerator and denominator parts', () => {
  assert.deepEqual(parseMathLine('3/5 + \\frac{1}{2}'), [
    { kind: 'fraction', numerator: '3', denominator: '5', bold: false },
    { kind: 'text', text: ' + ', bold: false },
    { kind: 'fraction', numerator: '1', denominator: '2', bold: false },
  ]);
});
test('formats powers, indices and common operators for small screens', () => {
  const parts = parseMathLine('x^{2} + a_1 \\times 3 \\leq 7');
  assert.deepEqual(parts, [{ kind: 'text', text: 'x² + a₁ × 3 ≤ 7', bold: false }]);
});
test('keeps simple Markdown headings and bullet rows', () => {
  assert.deepEqual(parseMathDocument('# Worked example\n- Add 1/2'), [
    { text: 'Worked example', heading: true, bullet: false },
    { text: 'Add 1/2', heading: false, bullet: true },
  ]);
});

test('groups headings, definitions, worked examples, calculations and numbered steps', () => {
  assert.deepEqual(parseMathBlocks('# Factors\nA factor is a number that divides another number exactly.\n\n### Worked example: Find the factors of 6.\n1 × 6 = 6\n2 × 3 = 6\nTherefore, the factors are 1, 2, 3 and 6.\n\n## Try it\n1. List factor pairs.\n2. Write the factors.'), [
    { type: 'heading', level: 1, text: 'Factors' },
    { type: 'definition', text: 'A factor is a number that divides another number exactly.' },
    {
      type: 'callout', variant: 'worked-example', title: 'Worked example: Find the factors of 6.', blocks: [
        { type: 'equation', text: '1 × 6 = 6' },
        { type: 'equation', text: '2 × 3 = 6' },
        { type: 'paragraph', text: 'Therefore, the factors are 1, 2, 3 and 6.' },
      ],
    },
    { type: 'heading', level: 2, text: 'Try it' },
    { type: 'list', ordered: true, items: ['List factor pairs.', 'Write the factors.'] },
  ]);
});

test('shows unexpected and empty note formatting as safe content', () => {
  assert.deepEqual(parseMathBlocks('## Heading\nA note: check that the denominator is not zero.'), [
    { type: 'heading', level: 2, text: 'Heading' },
    { type: 'callout', variant: 'note', title: 'Important note', blocks: [
      { type: 'paragraph', text: 'check that the denominator is not zero.' },
    ] },
  ]);
  assert.deepEqual(parseMathBlocks(''), []);
});
