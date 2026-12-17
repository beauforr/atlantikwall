const basis = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * Maakt van een pad binnen de site ("/aok-15/") een URL die ook onder /<repo>/ werkt. Letters als
 * ß en œ worden gecodeerd zoals de browser het doet; wat al gecodeerd was, blijft zo.
 */
export const url = (pad: string) =>
  `${basis}/${encodeURI(pad.replace(/^\//, '')).replaceAll('%25', '%')}`;
