import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakHtml, eersteZin } from '../src/lib/tekst.mjs';

test('gevaarlijke HTML komt nooit op de site', () => {
  const html = maakHtml(
    [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      '[klik](javascript:alert(1))',
      '<a href="javascript:alert(1)">a</a>',
      '<a href="data:text/html,x">b</a>',
      '<iframe src="https://example.com"></iframe>',
      '<svg onload=alert(1)><circle/></svg>',
      '<form action="https://example.com"><input></form>',
      '<p style="position:fixed" onclick="x()">c</p>',
      '<style>body{display:none}</style>',
    ].join('\n\n'),
  );
  assert.doesNotMatch(html, /<(script|iframe|svg|form|input|style)/i);
  assert.doesNotMatch(html, /<[^>]*\s(on\w+|style)=/i);
  assert.doesNotMatch(html, /href="(javascript|data):/i);
});
test('links naar andere sites krijgen rel, eigen links niet', () => {
  assert.match(maakHtml('[a](https://example.com)'), /rel="noopener noreferrer"/);
  assert.match(maakHtml('[a](//example.com)'), /rel="noopener noreferrer"/);
  assert.doesNotMatch(maakHtml('[a](/aok-15/)'), /rel=/);
});

test('eersteZin: gewone tekst zonder opmaak, afgebroken tussen twee woorden', () => {
  assert.equal(eersteZin('Een **korte** tekst & meer.'), 'Een korte tekst & meer.');
  assert.equal(eersteZin('Een zin, die te lang is', 10), 'Een zin…');
});
