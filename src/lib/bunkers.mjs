/**
 * Brengt schrijfwijzen van een bunkertype samen: "621", "r 621" en "Regelbau 621" worden "R621".
 * Wat niet op een typenummer lijkt ("Ringstand"), blijft zoals het ingevuld is.
 */
export function leesBunkertype(invoer) {
  const tekst = invoer.trim().replace(/\s+/g, ' ');
  const regelbau = /^(?:regelbau\s*)?r?[\s.-]*(\d{2,4})\s*([a-z]?)$/i.exec(tekst);
  if (regelbau) return `R${regelbau[1]}${regelbau[2].toLowerCase()}`;
  const ander = /^(?:regelbau\s*)?([a-z]{1,3})[\s.-]*(\d+)\s*([a-z]?)$/i.exec(tekst);
  if (ander) {
    const [, letters, cijfers, variant] = ander;
    const soort = letters[0].toUpperCase() + letters.slice(1).toLowerCase();
    return `${soort}${cijfers}${variant.toLowerCase()}`;
  }
  return tekst;
}

/** Adres van de pagina van een type, en tegelijk de sleutel om gelijke types te groeperen. */
export const bunkerSlug = (type) =>
  type
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
