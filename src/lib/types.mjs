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

// De keuzelijst "Land" bij Buiten de Atlantikwall.
export const landen = config.content
  .find((c) => c.name === 'buiten')
  .fields.find((f) => f.name === 'land').options.values;

// De keuzelijst "Kenmerk" bij Bunkertypes.
const bunkertypes = config.content.find((c) => c.name === 'bunkertypes').fields[0].fields;
export const kenmerken = bunkertypes
  .find((f) => f.name === 'kenmerken')
  .fields.find((f) => f.name === 'kenmerk').options.values;

// Een label als "KVA – Küstenverteidigungsabschnitt" levert ook de uitleg op de site.
export const uitleg = Object.fromEntries(
  opties('type').map((o) => [o.value, o.label.split(' – ')[1] ?? o.value]),
);
