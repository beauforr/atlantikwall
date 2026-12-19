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
  kaart.href = k.href;
  kaart.querySelector('img')!.src = k.foto;
  kaart.querySelector('.dag-naam')!.textContent = k.titel;
  const onder = kaart.querySelector('.dag-onder');
  if (onder) onder.textContent = k.ouder;
}

/** Een willekeurige positie, maar nooit de pagina waar je al bent. */
export function startVerras(knop: HTMLButtonElement | null) {
  if (!knop) return;
  const hrefs = JSON.parse(knop.dataset.verras!) as string[];
  knop.hidden = false;
  knop.addEventListener('click', () => {
    const andere = hrefs.filter((h) => h !== location.pathname);
    location.href = andere[Math.floor(Math.random() * andere.length)];
  });
}
