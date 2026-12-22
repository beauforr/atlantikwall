// Golven, schuim en helmgras voor het strand onderaan elke pagina (Voet.astro, strand.css).

export const BEELD = 1440;

const getal = (n) => Math.round(n * 100) / 100;

/** Een vast "toevalsgetal" tussen 0 en 1: elke bouw dezelfde tekening, maar zonder strak patroon. */
const toeval = (i, zaad) => {
  const r = Math.sin((i + 1) * 12.9898 + zaad * 78.233) * 43758.5453;
  return r - Math.floor(r);
};

/** Een hoogte per kam tussen 55% en 100% van de grootste. Golflijn en schuim delen ze. */
function kamhoogtes(periode, hoogte, zaad) {
  if (BEELD % periode) throw new Error(`De periode ${periode} past niet in ${BEELD}.`);
  return Array.from({ length: BEELD / periode }, (_, i) => hoogte * (0.55 + 0.45 * toeval(i, zaad)));
}

/**
 * Een golflijn die twee beeldbreedtes lang is, met de tweede helft gelijk aan de eerste: schuift ze
 * een beeldbreedte op, dan ziet ze er weer hetzelfde uit (de animatie "aanrollen"). De kammen zijn
 * niet allemaal even hoog, zodat het geen strak patroon wordt. Elke kam en elk dal heeft een vlakke
 * raaklijn, dus de lijn blijft glad hoe hoog de kammen ook zijn.
 */
export function golflijn({ y, periode, hoogte, zaad = 1, dicht = false }) {
  const hoogtes = kamhoogtes(periode, hoogte, zaad);
  const kammen = hoogtes.length;
  const half = periode / 2;
  const stuur = half * 0.45;
  // Om de halve periode afwisselend een kam (omhoog) en een dal (een derde zo diep).
  const punt = (k) => {
    const a = hoogtes[Math.floor(k / 2) % kammen];
    return [k * half, getal(k % 2 === 0 ? y - a : y + a / 3)];
  };
  let [x0, y0] = punt(0);
  let d = `M${x0} ${y0}`;
  for (let k = 1; k <= kammen * 4; k++) {
    const [x, yk] = punt(k);
    d += ` C${getal(x0 + stuur)} ${y0} ${getal(x - stuur)} ${yk} ${getal(x)} ${yk}`;
    [x0, y0] = [x, yk];
  }
  return dicht ? `${d} V220 H0 Z` : d;
}

/**
 * Schuimkoppen op de kammen van dezelfde golflijn: een smal sikkeltje dat aan de uiteinden spits
 * toeloopt, elk met een eigen lengte en dikte, en hier en daar een kam zonder schuim. Verdeeld over
 * `groepen` paden, zodat de CSS ze elk apart kan laten opkomen en vergaan. Net als de golflijn
 * herhaalt het na een beeldbreedte, en de kam op 2 × BEELD staat er ook, voor de naad.
 */
export function schuimkoppen({ y, periode, hoogte, zaad = 1, dikte = 1.6, groepen = 3 }) {
  const hoogtes = kamhoogtes(periode, hoogte, zaad);
  const kammen = hoogtes.length;
  const half = periode / 2;
  const delen = Array.from({ length: groepen }, () => []);
  for (let i = 0; i <= kammen * 2; i++) {
    const n = i % kammen;
    // Een op de zes kammen breekt niet.
    if (toeval(n + 50, zaad) < 0.17) continue;
    const a = hoogtes[n];
    const xc = i * periode;
    const top = y - a;
    // Hoe ver het schuim over de kam ligt, en hoeveel lager de golf daar al is (zoals de golflijn).
    const u = 0.22 + 0.28 * toeval(n + 100, zaad);
    const zak = ((4 * a) / 3) * (3 * u * u - 2 * u * u * u);
    const w = u * half;
    const dik = dikte * (0.6 + 0.8 * toeval(n + 150, zaad));
    const eind = top + zak;
    const boven = 2 * (top - 0.35 * dik) - eind;
    const onder = 2 * (top + 0.65 * dik) - eind;
    delen[Math.floor(toeval(n + 200, zaad) * groepen)].push(
      `M${getal(xc - w)} ${getal(eind)} Q${getal(xc)} ${getal(boven)} ${getal(xc + w)} ${getal(eind)} Q${getal(xc)} ${getal(onder)} ${getal(xc - w)} ${getal(eind)}Z`,
    );
  }
  return delen.map((d) => d.join(' '));
}

/** De hoogte van de waterlijn op plaats x: de bovenrand van het natte zand, zoals WATERLIJN ze tekent. */
export function kust(x) {
  const [van, stuur1, stuur2, tot] = x < BEELD / 2 ? [150, 140, 146, 142] : [142, 138, 136, 146];
  const half = BEELD / 2;
  const t = (Math.min(Math.max(x, 0), BEELD) - (x < half ? 0 : half)) / half;
  const r = 1 - t;
  return r ** 3 * van + 3 * r * r * t * stuur1 + 3 * r * t * t * stuur2 + t ** 3 * tot;
}
export const WATERLIJN = 'M0 150 C 240 140 480 146 720 142 S 1200 136 1440 146';

/** Een vloeiende lijn door de punten, met een vlakke raaklijn in elk punt (zonder de eerste M). */
const vloeiend = (punten) =>
  punten
    .slice(1)
    .map(([x, y], i) => {
      const [x0, y0] = punten[i];
      const stuur = (x - x0) * 0.45;
      return `C${getal(x0 + stuur)} ${getal(y0)} ${getal(x - stuur)} ${getal(y)} ${getal(x)} ${getal(y)}`;
    })
    .join(' ');

/** Een strook schuim langs een lijn: in elk punt even dik als `dikte(i)` zegt, naar boven toe. */
const strook = (punten, dikte) => {
  const terug = punten.map(([x, y], i) => [x, y - dikte(i)]).reverse();
  return `M${getal(punten[0][0])} ${getal(punten[0][1])} ${vloeiend(punten)} L${getal(terug[0][0])} ${getal(terug[0][1])} ${vloeiend(terug)}Z`;
};

/**
 * Een stuk branding rond plaats x: een golf die komt aanrollen (`golf`, met `kop` als schuim erop) en
 * daarna het strand op loopt: het water (`water`) met lobben zoals op echt zand, een schuimrand
 * (`rand`) en het zand dat nat achterblijft (`spoor`). De golf is rond (0, 0) getekend, de rest op zijn plaats, zo ver het water komt; de CSS
 * laat ze bewegen (breken en uitlopen in strand.css).
 */
export function branding({ x, breedte, diepte, zaad }) {
  const n = 2 * Math.max(3, Math.round(breedte / 64));
  const links = x - breedte / 2;
  // Aan de uiteinden loopt alles op niets uit: geen rand waar een stuk begint of ophoudt.
  const omhul = Array.from({ length: n + 1 }, (_, i) => Math.sin((Math.PI * i) / n) ** 0.7);
  omhul[n] = 0;
  const lijn = omhul.map((o, i) => {
    const schuif = o === 0 ? 0 : (toeval(i, zaad) - 0.5) * 0.5;
    const px = links + ((i + schuif) * breedte) / n;
    const lob = (i % 2 ? 1 : 0.6) * (0.75 + 0.25 * toeval(i + 30, zaad));
    return [px, kust(px) + diepte * o * lob];
  });
  const [begin, einde] = [lijn[0], lijn[n]];
  const water =
    `M${getal(begin[0])} ${getal(begin[1])} ${vloeiend(lijn)} ` +
    `Q${getal(x)} ${getal(kust(x) - 12)} ${getal(begin[0])} ${getal(begin[1])}Z`;
  // Het zand dat nat wordt: enkel tussen de waterlijn en de verste rand, niet onder zee.
  const oever = lijn.map(([px]) => [px, kust(px)]).reverse();
  const spoor = `M${getal(begin[0])} ${getal(begin[1])} ${vloeiend(lijn)} ${oever.map(([px, y]) => `L${getal(px)} ${getal(y)}`).join(' ')}Z`;
  const rand = strook(lijn, (i) => omhul[i] * (0.9 + 1.5 * toeval(i + 60, zaad)));

  const w = breedte * 0.36;
  const hoog = 4.5;
  const kam = omhul.map((_, i) => {
    const u = (2 * i) / n - 1;
    return [u * w, -hoog * (1 - u * u) + omhul[i] * (0.8 + 2.2 * toeval(i + 90, zaad))];
  });
  const kop = strook(kam, (i) => kam[i][1] + hoog * (1 - ((2 * i) / n - 1) ** 2));
  const golf = `M${getal(-w)} 0 Q0 ${-2 * hoog} ${getal(w)} 0 Q0 ${hoog} ${getal(-w)} 0Z`;
  return { x, y: getal(kust(x)), golf, kop, water, spoor, rand };
}

/**
 * Een pol helmgras op voet (x, y): vier tot zes sprieten, elk met een eigen lengte en buiging, en de
 * hele pol een beetje scheef. Een of twee sprieten zijn lichter (`licht`), en een of twee bredere
 * bladen buigen door en hangen over (`bladen`, gevuld en spits): zo is een pol geen bundel gelijke
 * strepen. Met een ander zaad een andere pol, zodat ze niet gekopieerd ogen.
 */
export function helmpol(x, y, grootte, zaad) {
  const s = grootte;
  const sprieten = 4 + Math.floor(toeval(0, zaad) * 3);
  const scheef = (toeval(1, zaad) - 0.5) * 6;
  const gewoon = [];
  const licht = [];
  // Altijd minstens één lichte spriet, nooit allemaal.
  const lichte = new Set([Math.floor(toeval(40, zaad) * sprieten)]);
  if (toeval(41, zaad) < 0.5) lichte.add(Math.floor(toeval(42, zaad) * sprieten));
  for (let j = 0; j < sprieten; j++) {
    const plaats = j - (sprieten - 1) / 2;
    const lang = (17 + 13 * toeval(j + 2, zaad)) * s;
    const dx = (plaats * 3.4 + scheef + (toeval(j + 20, zaad) - 0.5) * 4) * s;
    (lichte.has(j) ? licht : gewoon).push(
      `M${getal(x + plaats * 1.7 * s)} ${getal(y)} q${getal(dx * 0.15)} ${getal(-lang * 0.55)} ${getal(dx)} ${getal(-lang)}`,
    );
  }
  const bladen = [];
  const aantal = 1 + (toeval(60, zaad) < 0.5 ? 1 : 0);
  for (let b = 0; b < aantal; b++) {
    // Naar links of naar rechts, en bij twee bladen elk een andere kant.
    const kant = (toeval(61, zaad) < 0.5 ? -1 : 1) * (b === 0 ? 1 : -1);
    const hoog = (15 + 8 * toeval(62 + b, zaad)) * s;
    const ver = (10 + 6 * toeval(64 + b, zaad)) * s;
    const voet = x + kant * (0.5 + toeval(66 + b, zaad)) * s;
    const breed = (1.6 + 0.8 * toeval(68 + b, zaad)) * s;
    // De punt hangt lager dan de boog: het blad buigt door.
    const puntX = voet + kant * ver;
    const puntY = y - hoog * (0.45 + 0.15 * toeval(70 + b, zaad));
    bladen.push(
      `M${getal(voet)} ${getal(y)} Q${getal(voet + kant * 1.5 * s)} ${getal(y - hoog * 1.25)} ${getal(puntX)} ${getal(puntY)}` +
        ` Q${getal(voet + kant * 3.5 * s)} ${getal(y - hoog * 0.85)} ${getal(voet + kant * breed)} ${getal(y)}Z`,
    );
  }
  return { gewoon: gewoon.join(' '), licht: licht.join(' '), bladen: bladen.join(' ') };
}
