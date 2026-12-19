/**
 * Maakt van begrippen (Tobruk, Gasschleuse) en namen van posities (Batterie Simon) links in
 * bijschriften en teksten. Enkel hele woorden, en per tekst enkel de eerste keer.
 */

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LETTER = '\\p{L}\\p{N}';

/**
 * @param {{ woorden: string[], href: string, titel?: string }[]} doelen
 * @returns {(html: string, opties?: { niet?: string }) => string} werkt op HTML-tekst; `niet` is
 *   een href die niet gelinkt mag worden (de pagina zelf).
 */
export function maakKoppelaar(doelen) {
  const perWoord = new Map();
  for (const doel of doelen) {
    for (const woord of doel.woorden) {
      const w = woord?.trim();
      // Eén letter (R voor Regelbau) zou overal opduiken.
      if (!w || w.length < 2) continue;
      const sleutel = w.toLocaleLowerCase('de');
      if (!perWoord.has(sleutel)) perWoord.set(sleutel, doel);
    }
  }
  if (!perWoord.size) return (html) => html;
  // Langste eerst: "Batterie Simon" gaat voor "Batterie", "MG-Stellung" voor "Stellung".
  const woorden = [...perWoord.keys()].sort((a, b) => b.length - a.length);
  // De HTML-tekst is al ge-escaped; ’ en ' zijn geen letters, dus "l’entrée" splitst goed.
  const patroon = new RegExp(
    `(?<![${LETTER}])(${woorden.map((w) => escape(escapeHtml(w))).join('|')})(?![${LETTER}])`,
    'giu',
  );

  return (html, { niet } = {}) => {
    if (!html) return html;
    const gedaan = new Set();
    let inLink = 0;
    let inKop = 0;
    return html
      .split(/(<[^>]+>)/)
      .map((stuk) => {
        if (stuk.startsWith('<')) {
          const tag = /^<\/?\s*([a-z0-9]+)/i.exec(stuk)?.[1]?.toLowerCase();
          const sluit = stuk.startsWith('</');
          if (tag === 'a') inLink += sluit ? -1 : 1;
          if (/^h[1-6]$/.test(tag ?? '')) inKop += sluit ? -1 : 1;
          return stuk;
        }
        if (inLink > 0 || inKop > 0) return stuk;
        return stuk.replace(patroon, (gevonden) => {
          const doel = perWoord.get(unescapeHtml(gevonden).toLocaleLowerCase('de'));
          if (!doel || doel.href === niet || gedaan.has(doel)) return gevonden;
          gedaan.add(doel);
          const titel = doel.titel ? ` title="${escapeHtml(doel.titel)}"` : '';
          return `<a class="begrip" href="${escapeHtml(doel.href)}"${titel}>${gevonden}</a>`;
        });
      })
      .join('');
  };
}

export const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unescapeHtml = (s) =>
  s.replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
