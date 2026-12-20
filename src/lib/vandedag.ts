/**
 * "Bunker van de dag" en "Verras me" op de startpagina. De keuze van de dag hangt enkel af van de
 * datum: iedereen ziet dezelfde, en ze wisselt om middernacht, zonder dat de site opnieuw gebouwd
 * moet worden.
 */

interface Kandidaat {
  titel: string;
  href: string;
  ouder: string;
  foto: string;
}

/** Dagen sinds 1 januari 1970, volgens de kalender van de bezoeker. */
export const dagNummer = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);

/**
 * Elke dag een andere, in een vaste maar door elkaar geschudde volgorde: niet alfabetisch na
 * elkaar, en pas na alle andere dezelfde opnieuw.
 */
export function kiesVanDeDag(dag: number, aantal: number) {
  if (aantal < 1) return 0;
  const ronde = Math.floor(dag / aantal);
  const plaats = dag % aantal;
  // Een stap van ongeveer 0,618 keer het aantal (de gulden snede) verspreidt de keuzes goed; zonder
  // gemeenschappelijke deler met het aantal doorloopt ze alle posities één keer per ronde.
  let stap = Math.max(1, Math.round(aantal * 0.618)) + (ronde % 3);
  while (ggd(stap, aantal) !== 1) stap++;
  return (plaats * stap + ronde) % aantal;
}

const ggd = (a: number, b: number): number => (b ? ggd(b, a % b) : a);

export function startVanDeDag(sectie: HTMLElement | null) {
  if (!sectie) return;
  const kandidaten = JSON.parse(sectie.dataset.vanDeDag!) as Kandidaat[];
  const k = kandidaten[kiesVanDeDag(dagNummer(new Date()), kandidaten.length)];
  const kaart = sectie.querySelector<HTMLAnchorElement>('.dag-kaart');
  if (!k || !kaart || kaart.getAttribute('href') === k.href) return;
  vul(kaart, k);
}

/** Zet een kandidaat op het kaartje: link, foto, naam en waar ze ligt. */
function vul(kaart: HTMLAnchorElement, k: Kandidaat) {
  kaart.href = k.href;
  kaart.querySelector('img')!.src = k.foto;
  kaart.querySelector('.dag-naam')!.textContent = k.titel;
  const onder = kaart.querySelector('.dag-onder');
  if (onder) onder.textContent = k.ouder;
}

/** Zonder animaties voor wie minder beweging wil: dan wisselt de inhoud meteen. */
const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Hoeveel vorige keuzes "Verras me" overslaat, zodat dezelfde niet meteen terugkomt. */
const ONTHOUD = 3;

/** Leest wat er nu op het kaartje staat, om het later ongewijzigd terug te zetten. */
function lees(kaart: HTMLAnchorElement): Kandidaat {
  return {
    href: kaart.getAttribute('href') ?? '',
    foto: kaart.querySelector('img')?.getAttribute('src') ?? '',
    titel: kaart.querySelector('.dag-naam')?.textContent ?? '',
    ouder: kaart.querySelector('.dag-onder')?.textContent ?? '',
  };
}

/**
 * Draait het kaartje om, als een archiefkaart, en zet onderweg een andere kandidaat erop. Zowel
 * "Verras me" als de weg terug gebruiken dit, zodat beide er hetzelfde uitzien.
 */
async function draai(kaart: HTMLAnchorElement, k: Kandidaat) {
  // De foto alvast ophalen, zodat de achterkant niet leeg omdraait.
  const foto = new Image();
  foto.src = k.foto;
  const geladen = foto.decode().catch(() => {});
  if (rustig()) {
    vul(kaart, k);
    return;
  }
  try {
    // Eerst tot op de kant, dan de andere kant terug: de inhoud wisselt als niemand ze ziet.
    // Op de kant blijven staan (fill) tot de nieuwe foto er is.
    const heen = kaart.animate(
      [{ transform: 'perspective(70rem) rotateY(0deg)' }, { transform: 'perspective(70rem) rotateY(90deg)' }],
      { duration: 230, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)', fill: 'forwards' },
    );
    await heen.finished;
    await Promise.race([geladen, new Promise((r) => setTimeout(r, 600))]);
    vul(kaart, k);
    heen.cancel();
    await kaart.animate(
      [
        { transform: 'perspective(70rem) rotateY(-90deg)' },
        { transform: 'perspective(70rem) rotateY(8deg)', offset: 0.75 },
        { transform: 'perspective(70rem) rotateY(0deg)' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
    ).finished;
  } catch {
    vul(kaart, k);
  }
}

/**
 * Kiest een willekeurige kandidaat, niet die van de dag en niet een van de laatste keuzes. Zijn er
 * te weinig, dan enkel niet wat er nu op staat.
 */
function kiesWillekeurig(kandidaten: Kandidaat[], nu: string, overslaan: string[]) {
  let andere = kandidaten.filter((k) => k.href !== nu && !overslaan.includes(k.href));
  if (!andere.length) andere = kandidaten.filter((k) => k.href !== nu);
  return andere[Math.floor(Math.random() * andere.length)];
}

/**
 * "Verras me": het kaartje draait om en toont op de achterkant een willekeurige andere positie met
 * een foto. Een klik op het kaartje brengt je erheen; "Terug naar bunker van de dag" draait het weer
 * terug. Zonder kandidaten met foto gaat de knop meteen naar een willekeurige positie, nooit de
 * pagina waar je al bent.
 */
export function startVerras(knop: HTMLButtonElement | null) {
  if (!knop) return;
  const hrefs = JSON.parse(knop.dataset.verras!) as string[];
  const sectie = knop.closest<HTMLElement>('[data-van-de-dag]');
  const kaart = sectie?.querySelector<HTMLAnchorElement>('.dag-kaart');
  const kandidaten = sectie ? (JSON.parse(sectie.dataset.vanDeDag!) as Kandidaat[]) : [];
  const melding = sectie?.querySelector<HTMLElement>('[data-gekozen]');
  const terug = sectie?.querySelector<HTMLButtonElement>('[data-dag-terug]');
  // De bunker van de dag zoals hij bij het laden op het kaartje staat (na startVanDeDag), om hem
  // straks zonder opnieuw opbouwen terug te zetten.
  const vanDeDag = kaart ? lees(kaart) : null;
  const recent: string[] = [];
  knop.hidden = false;
  let bezig = false;

  knop.addEventListener('click', async () => {
    if (!kaart || !vanDeDag || kandidaten.length < 2) {
      const andere = hrefs.filter((h) => h !== location.pathname);
      location.href = andere[Math.floor(Math.random() * andere.length)];
      return;
    }
    if (bezig) return;
    const k = kiesWillekeurig(kandidaten, kaart.getAttribute('href') ?? '', [vanDeDag.href, ...recent]);
    if (!k) return;
    recent.unshift(k.href);
    recent.length = Math.min(recent.length, ONTHOUD);
    if (melding) melding.textContent = k.titel;
    if (terug) terug.hidden = false;
    bezig = true;
    try {
      await draai(kaart, k);
    } finally {
      bezig = false;
    }
  });

  terug?.addEventListener('click', async () => {
    if (!kaart || !vanDeDag || bezig) return;
    // De knop verdwijnt zo meteen: de focus eerst naar "Verras me", anders valt ze terug op body.
    knop.focus();
    terug.hidden = true;
    if (melding) melding.textContent = `${terug.dataset.melding} ${vanDeDag.titel}`;
    bezig = true;
    try {
      await draai(kaart, vanDeDag);
    } finally {
      bezig = false;
    }
  });
}
