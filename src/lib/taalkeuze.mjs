import { createHash } from 'node:crypto';

/**
 * Klein script in de head, vóór de pagina getekend wordt:
 * - het thema dat de bezoeker zelf koos (licht of donker); anders volgt de site het systeem;
 * - de taal die de bezoeker eerder zelf koos in het taalmenu. Staat de pagina in een andere taal,
 *   dan gaat het naar dezelfde pagina in die taal (de <link rel="alternate"> in de head).
 *   Wie nooit koos (ook een zoekmachine), wordt nooit doorgestuurd.
 * - bij een overgang tussen twee pagina's (zie "@view-transition" in site.css): de klasse
 *   "overgang" op <html>, zodat de titel niet ook nog eens gestempeld wordt, en de richting
 *   ("verder" of "terug") als je naar de volgende of vorige eenheid ging. Die richting zet
 *   bediening.ts bij de klik; pagereveal moet vóór het eerste beeld luisteren, dus hier.
 * - de klasse "js" op <html>: wat enkel zonder JavaScript nodig is, blijft dan weg.
 * Staat inline; astro.config.mjs laat het toe via de hash hieronder. Een wijziging hier verandert
 * de hash vanzelf.
 */
export const TAALSCRIPT =
  "document.documentElement.classList.add('js');" +
  "try{var d=document.documentElement,o=sessionStorage;" +
  "addEventListener('pageswap',function(e){var r=o.getItem('richting');if(r&&e.viewTransition)e.viewTransition.types.add(r)});" +
  "addEventListener('pagereveal',function(e){var r=o.getItem('richting');o.removeItem('richting');" +
  "if(!e.viewTransition)return;d.classList.add('overgang');if(r)e.viewTransition.types.add(r)})}catch(e){}" +
  "try{var d=document.documentElement,s=localStorage,m=s.getItem('thema');if(m)d.dataset.thema=m;" +
  "var t=s.getItem('taal');if(t&&t!==d.lang){var l=document.querySelector('link[rel=alternate][hreflang=\"'+t+'\"]');" +
  // Enkel het pad: de links zijn volledige adressen van de echte site, ook in een testversie.
  "if(l){var p=new URL(l.href).pathname;if(p!==location.pathname)location.replace(p+location.search+location.hash)}}}catch(e){}";

export const TAALSCRIPT_HASH = `sha256-${createHash('sha256').update(TAALSCRIPT).digest('base64')}`;
