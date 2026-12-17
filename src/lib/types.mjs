import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

// Keuzelijsten staan op één plaats: in .pages.yml. De site leest ze daar.
const config = parse(readFileSync('.pages.yml', 'utf8'));
const { fields } = config.content.find((c) => c.name === 'eenheden');
const opties = (veld) => fields.find((f) => f.name === veld).options.values;
const waarden = (veld) => opties(veld).map((o) => o.value ?? o);

export const types = waarden('type');
export const toestanden = waarden('toestand');
export const toegangen = waarden('toegang');
export const verbergbaar = waarden('verberg');

// Een label als "KVA – Küstenverteidigungsabschnitt" levert ook de uitleg op de site.
export const uitleg = Object.fromEntries(
  opties('type').map((o) => [o.value, o.label.split(' – ')[1] ?? o.value]),
);
