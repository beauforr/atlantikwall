import { createHash } from 'node:crypto';

/**
 * Klein script in de head, vóór de pagina getekend wordt:
 * - het thema dat de bezoeker zelf koos (licht of donker); anders volgt de site het systeem;
 * - de taal die de bezoeker eerder zelf koos in het taalmenu. Staat de pagina in een andere taal,
 *   dan gaat het naar dezelfde pagina in die taal (de <link rel="alternate"> in de head).
 *   Wie nooit koos (ook een zoekmachine), wordt nooit doorgestuurd.
 * Staat inline; astro.config.mjs laat het toe via de hash hieronder. Een wijziging hier verandert
 * de hash vanzelf.
 */
export const TAALSCRIPT =
  "try{var d=document.documentElement,s=localStorage,m=s.getItem('thema');if(m)d.dataset.thema=m;" +
  "var t=s.getItem('taal');if(t&&t!==d.lang){var l=document.querySelector('link[rel=alternate][hreflang=\"'+t+'\"]');" +
  // Enkel het pad: de links zijn volledige adressen van de echte site, ook in een testversie.
  "if(l){var p=new URL(l.href).pathname;if(p!==location.pathname)location.replace(p+location.search+location.hash)}}}catch(e){}";

export const TAALSCRIPT_HASH = `sha256-${createHash('sha256').update(TAALSCRIPT).digest('base64')}`;
