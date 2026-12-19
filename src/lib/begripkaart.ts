/**
 * Een kaartje met de uitleg bij een begrip, zodra de muis op een link naar de begrippenlijst rust of
 * het toetsenbord erop staat. De uitleg zelf staat al in het title-attribuut (zie koppelingen.mjs):
 * zonder JavaScript toont de browser die als gewone tooltip.
 */
export function startBegripkaart() {
  const links = document.querySelectorAll<HTMLAnchorElement>('a.begrip[title]');
  if (!links.length) return;

  const kaart = document.createElement('div');
  kaart.className = 'begripkaart';
  kaart.id = 'begripkaart';
  kaart.setAttribute('role', 'tooltip');
  kaart.hidden = true;
  const naam = document.createElement('strong');
  const uitleg = document.createElement('p');
  kaart.append(naam, uitleg);
  document.body.append(kaart);

  let huidig: HTMLAnchorElement | undefined;
  let wacht: number | undefined;

  const toon = (link: HTMLAnchorElement) => {
    huidig = link;
    naam.textContent = link.textContent;
    uitleg.textContent = link.dataset.uitleg!;
    link.setAttribute('aria-describedby', kaart.id);
    kaart.hidden = false;
    kaart.classList.remove('open');
    plaats(link);
    requestAnimationFrame(() => kaart.classList.add('open'));
  };
  const verberg = () => {
    clearTimeout(wacht);
    huidig?.removeAttribute('aria-describedby');
    huidig = undefined;
    kaart.hidden = true;
    kaart.classList.remove('open');
  };

  /** Onder de link, of erboven als daar geen plaats is; nooit buiten het venster. */
  function plaats(link: HTMLAnchorElement) {
    const r = link.getBoundingClientRect();
    const k = kaart.getBoundingClientRect();
    const marge = 8;
    const left = Math.min(Math.max(marge, r.left), innerWidth - k.width - marge);
    const onder = r.bottom + 8 + k.height < innerHeight;
    const top = onder ? r.bottom + 8 : r.top - 8 - k.height;
    kaart.style.left = `${left + scrollX}px`;
    kaart.style.top = `${top + scrollY}px`;
    kaart.dataset.kant = onder ? 'onder' : 'boven';
  }

  for (const link of links) {
    // De eigen kaart vervangt de tooltip van de browser.
    link.dataset.uitleg = link.title;
    link.removeAttribute('title');
    link.addEventListener('mouseenter', () => {
      clearTimeout(wacht);
      wacht = window.setTimeout(() => toon(link), 250);
    });
    link.addEventListener('mouseleave', () => {
      clearTimeout(wacht);
      wacht = window.setTimeout(verberg, 120);
    });
    link.addEventListener('focus', () => toon(link));
    link.addEventListener('blur', verberg);
  }
  // Met de muis naar het kaartje gaan, houdt het open.
  kaart.addEventListener('mouseenter', () => clearTimeout(wacht));
  kaart.addEventListener('mouseleave', verberg);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && verberg());
  addEventListener('scroll', () => huidig && !kaart.matches(':hover') && plaats(huidig), { passive: true });
}
