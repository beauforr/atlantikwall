import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leesLocatie } from '../src/lib/locatie.mjs';

const goed = {
  'gewoon paar': ['51.40123, 3.54321', 51.40123, 3.54321],
  'zonder komma': ['51.40123 3.54321', 51.40123, 3.54321],
  'tussen haakjes': ['(51.40123, 3.54321)', 51.40123, 3.54321],
  'zonder spatie': ['51.40123,3.54321', 51.40123, 3.54321],
  'negatieve lengtegraad': ['48.64, -2.01', 48.64, -2.01],
  'Nederlandse komma’s': ['51,40123 3,54321', 51.40123, 3.54321],
  'Nederlandse komma’s met komma ertussen': ['51,40123, 3,54321', 51.40123, 3.54321],
  'Nederlandse komma’s, negatief': ['48,64123, -2,01234', 48.64123, -2.01234],
  windletters: ['51.40123 N, 3.54321 E', 51.40123, 3.54321],
  'windletters vooraan': ['N 48.64 W 2.01', 48.64, -2.01],
  'lengtegraad eerst, met letters': ['3.54321E 51.40123N', 51.40123, 3.54321],
  'graden, minuten, seconden': [`51°24'04.4"N 3°32'35.6"E`, 51.401222, 3.543222],
  'plaatslink: speld wint van kaartbeeld': [
    'https://www.google.com/maps/place/Breskens/@51.39,3.50,13z/data=!3m1!4b1!4m6!3m5!1s0x47c4:0x1!8m2!3d51.40123!4d3.54321!16s',
    51.40123,
    3.54321,
  ],
  kaartbeeld: ['https://www.google.nl/maps/@51.40123,3.54321,15z', 51.40123, 3.54321],
  'q-parameter': ['https://maps.google.com/?q=51.40123,3.54321', 51.40123, 3.54321],
  'zoekopdracht in pad': [
    'https://www.google.com/maps/search/51.40123,+3.54321?entry=tts',
    51.40123,
    3.54321,
  ],
  'DMS in pad': [
    "https://www.google.com/maps/place/51%C2%B024'04.4%22N+3%C2%B032'35.6%22E/@51.4,3.5,17z",
    51.401222,
    3.543222,
  ],
  toestemmingspagina: [
    'https://consent.google.com/m?continue=https%3A%2F%2Fwww.google.com%2Fmaps%2Fsearch%2F51.40123%2C%2B3.54321&gl=NL',
    51.40123,
    3.54321,
  ],
};
for (const [naam, [invoer, lat, lng]] of Object.entries(goed)) {
  test(`leest: ${naam}`, () => assert.deepEqual(leesLocatie(invoer), { lat, lng }));
}

test('herkent een korte link, ook met tekst ervoor', () => {
  assert.deepEqual(leesLocatie('Bunker https://maps.app.goo.gl/AbC123?g_st=ic'), {
    korteLink: 'https://maps.app.goo.gl/AbC123?g_st=ic',
  });
});

const fout = {
  omgewisseld: ['3.54321, 51.40123', /omgewisseld.*bedoel je "51.40123, 3.54321"/],
  'buiten het gebied': ['40.7128, -74.006', /buiten het gebied/],
  'onmogelijke waarde': ['514.0123, 3.54321', /buiten het gebied/],
  'één getal': ['51.40123', /geen geldige locatie/],
  'dubbelzinnige komma': ['51,3', /geen geldige locatie/],
  'gewone tekst': ['Breskens', /geen geldige locatie/],
  'cijfers in tekst': ['bunker 51.4 bij paal 3.5', /geen geldige locatie/],
  'windletter O (oost of ouest?)': ['48.64 N, 2.01 O', /geen geldige locatie/],
  'link zonder coördinaten': ['https://www.google.com/maps/place/Breskens/', /geen coördinaten/],
};
for (const [naam, [invoer, melding]] of Object.entries(fout)) {
  test(`weigert: ${naam}`, () => assert.match(leesLocatie(invoer).fout, melding));
}

test('afstand tussen twee punten, leesbaar', async () => {
  const { meters, toonAfstand } = await import('../src/lib/locatie.mjs');
  // Oostende – Brugge: ongeveer 21 km.
  const m = meters({ lat: 51.2154, lng: 2.9286 }, { lat: 51.2093, lng: 3.2247 });
  assert.ok(m > 20_000 && m < 22_000, String(m));
  assert.equal(toonAfstand(344, 'nl-BE'), '340 m');
  assert.equal(toonAfstand(3, 'nl-BE'), '10 m');
  assert.equal(toonAfstand(1234, 'nl-BE'), '1,2 km');
  assert.equal(toonAfstand(24_400, 'en-GB'), '24 km');
});
