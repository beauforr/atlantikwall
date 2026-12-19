// Markeringen per type. Het verschil zit in de vorm, niet enkel in kleur:
// een Stützpunkt is een getrapt vierkant (het schietgat van de site), een
// Widerstandsnest een kleinere ronde stelling, een Batterie een ruit.
export const tekens: Record<string, string> = {
  'Stp.':
    '<svg class="teken" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path class="rand" d="M2 2h24v24H2z"/><path class="vulling" d="M4 4h20v20H4z"/><path class="lijn" d="M8.5 8.5h11v11h-11z"/><path class="kern" d="M12 12h4v4h-4z"/></svg>',
  WN: '<svg class="teken" viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><circle class="rand" cx="11" cy="11" r="10"/><circle class="vulling" cx="11" cy="11" r="8"/><circle class="kern" cx="11" cy="11" r="3"/></svg>',
  Batterie:
    '<svg class="teken" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path class="rand" d="M14 1l13 13-13 13L1 14z"/><path class="vulling" d="M14 4l10 10-10 10L4 14z"/><path class="kern" d="M14 11l3 3-3 3-3-3z"/></svg>',
};
