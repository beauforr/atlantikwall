import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

/**
 * Markdown uit het CMS naar veilige HTML. sanitize-html sluit ook elke open tag af,
 * zodat een fout in de tekst nooit de rest van de pagina kan meeslepen.
 */
export function maakHtml(markdown) {
  if (!markdown?.trim()) return '';
  return sanitizeHtml(marked.parse(markdown, { async: false, gfm: true }), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'del', 'ins'],
    allowedAttributes: {
      a: ['href', 'title', 'rel'],
      img: ['src', 'alt', 'title'],
      th: ['align', 'colspan', 'rowspan'],
      td: ['align', 'colspan', 'rowspan'],
      ol: ['start'],
    },
    transformTags: {
      // De paginatitel is de enige h1.
      h1: 'h2',
      a: (tagName, attribs) => ({
        tagName,
        attribs: /^(https?:)?\/\//i.test(attribs.href ?? '')
          ? { ...attribs, rel: 'noopener noreferrer' }
          : attribs,
      }),
    },
  });
}

const UPLOAD = /(<img[^>]*\s)src="(\/uploads\/[^"]+)"/g;

/** "mijn%20foto.jpg" in de HTML is "mijn foto.jpg" op schijf. */
function bestandsnaam(src) {
  try {
    return decodeURI(src.replaceAll('&amp;', '&'));
  } catch {
    return src;
  }
}

/** Alle geüploade afbeeldingen die in een stuk HTML gebruikt worden. */
export const uploadsIn = (html) => [
  ...new Set([...html.matchAll(UPLOAD)].map((m) => bestandsnaam(m[2]))),
];

/** Vervangt het src-attribuut van elke geüploade afbeelding door wat `maak(bestand)` teruggeeft. */
export const vervangUploads = (html, maak) =>
  html.replace(UPLOAD, (_, begin, src) => begin + maak(bestandsnaam(src)));

/** Afbeeldingen die niet geüpload zijn: van een andere site, of geplakt zonder bestand. */
export const vreemdeAfbeeldingen = (html) =>
  [...html.matchAll(/<img\b[^>]*>/g)]
    .map(([tag]) => /\ssrc="([^"]*)"/.exec(tag)?.[1] ?? '')
    .filter((src) => !src.startsWith('/uploads/'));

/** Het begin van een tekst als gewone zin, voor de samenvatting in zoekmachines. Zonder opmaak. */
export function eersteZin(markdown, max = 110) {
  const kaal = maakHtml(markdown)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '’')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (kaal.length <= max) return kaal;
  return `${kaal.slice(0, kaal.lastIndexOf(' ', max)).replace(/[\s,;:.–-]+$/, '')}…`;
}
