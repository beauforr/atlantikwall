import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const map = new URL('../src/styles/', import.meta.url);
const bestanden = readdirSync(map)
  .filter((naam) => naam.endsWith('.css'))
  .map((naam) => [naam, readFileSync(new URL(naam, map), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')]);

test('elke animatie heeft een eigen naam: een tweede met dezelfde naam vervangt de eerste, ook uit een ander bestand', () => {
  const waar = new Map();
  for (const [bestand, css] of bestanden) {
    for (const [, naam] of css.matchAll(/@keyframes\s+([\w-]+)/g)) {
      waar.set(naam, [...(waar.get(naam) ?? []), bestand]);
    }
  }
  assert.ok(waar.size > 0);
  assert.deepEqual(
    [...waar].filter(([, plaatsen]) => plaatsen.length > 1),
    [],
  );
});

test('elk stijlbestand wordt ergens ingeladen', () => {
  const bron = readdirSync(new URL('../src/', import.meta.url), { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile() && /\.(astro|ts|css)$/.test(item.name))
    .map((item) => readFileSync(`${item.parentPath}/${item.name}`, 'utf8'))
    .join('\n');
  assert.deepEqual(
    bestanden.map(([naam]) => naam).filter((naam) => !new RegExp(`import[^;]*/${naam.replace('.', '\\.')}['"]`).test(bron)),
    [],
  );
});
