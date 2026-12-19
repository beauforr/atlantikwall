import { TALEN, veldVoor } from './talen.mjs';

/**
 * Opeenvolgende foto's met hetzelfde bijschrift in elke taal horen samen en krijgen één
 * bijschrift. In het CMS blijft elke foto een eigen rij. Foto's tellen vanaf 1, over de hele reeks
 * (zoals #foto-12 in het adres).
 * @template {Record<string, unknown>} F
 * @param {F[]} fotos
 * @returns {{ fotos: F[], eerste: number }[]}
 */
export function groepeer(fotos) {
  const sleutel = (f) => JSON.stringify(TALEN.map((t) => f[veldVoor('bijschrift', t)] ?? ''));
  const groepen = [];
  fotos.forEach((f, n) => {
    const laatste = groepen.at(-1);
    if (laatste && sleutel(laatste.fotos[0]) === sleutel(f)) laatste.fotos.push(f);
    else groepen.push({ fotos: [f], eerste: n + 1 });
  });
  return groepen;
}
