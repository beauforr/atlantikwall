/**
 * De pagina /afkortingen/: wat de afkortingen in "Bewapening" en "Bezetting" betekenen.
 * Enkel vaste, algemeen gebruikte betekenissen. Wat onzeker is, staat hier niet.
 *
 * Per groep een kop en een uitleg, per afkorting de Duitse vorm en de betekenis in elke taal.
 */
export const AFKORTINGEN = [
  {
    kop: { nl: 'Land van herkomst', en: 'Country of origin', fr: 'Pays d’origine' },
    uitleg: {
      nl: 'Buitgemaakte wapens behielden een Duitse naam met een letter voor het land van herkomst, bv. 7,5 cm Beutegeschütz (b).',
      en: 'Captured weapons were given a German designation with a letter for the country of origin, e.g. 7,5 cm Beutegeschütz (b).',
      fr: 'Les armes prises à l’ennemi recevaient une désignation allemande suivie d’une lettre pour le pays d’origine, p. ex. 7,5 cm Beutegeschütz (b).',
    },
    termen: [
      ['(b)', 'belgisch', { nl: 'Belgisch', en: 'Belgian', fr: 'belge' }],
      ['(d)', 'dänisch', { nl: 'Deens', en: 'Danish', fr: 'danois' }],
      ['(e)', 'englisch', { nl: 'Brits', en: 'British', fr: 'britannique' }],
      ['(f)', 'französisch', { nl: 'Frans', en: 'French', fr: 'français' }],
      ['(h)', 'holländisch', { nl: 'Nederlands', en: 'Dutch', fr: 'néerlandais' }],
      ['(i)', 'italienisch', { nl: 'Italiaans', en: 'Italian', fr: 'italien' }],
      ['(j)', 'jugoslawisch', { nl: 'Joegoslavisch', en: 'Yugoslav', fr: 'yougoslave' }],
      ['(n)', 'norwegisch', { nl: 'Noors', en: 'Norwegian', fr: 'norvégien' }],
      ['(p)', 'polnisch', { nl: 'Pools', en: 'Polish', fr: 'polonais' }],
      ['(r)', 'russisch', { nl: 'Russisch', en: 'Russian', fr: 'russe' }],
      ['(t)', 'tschechisch', { nl: 'Tsjechisch', en: 'Czech', fr: 'tchèque' }],
    ],
  },
  {
    kop: { nl: 'Wapens', en: 'Weapons', fr: 'Armes' },
    uitleg: {
      nl: 'Het getal na een wapen is meestal het model (MG 34) of het kaliber (5 cm KwK).',
      en: 'The number after a weapon is usually the model (MG 34) or the calibre (5 cm KwK).',
      fr: 'Le nombre après une arme est généralement le modèle (MG 34) ou le calibre (5 cm KwK).',
    },
    termen: [
      ['MG', 'Maschinengewehr', { nl: 'machinegeweer', en: 'machine gun', fr: 'mitrailleuse' }],
      [
        'sMg, sMG',
        'schweres Maschinengewehr',
        { nl: 'zwaar machinegeweer', en: 'heavy machine gun', fr: 'mitrailleuse lourde' },
      ],
      [
        'lMg, lMG',
        'leichtes Maschinengewehr',
        { nl: 'licht machinegeweer', en: 'light machine gun', fr: 'mitrailleuse légère' },
      ],
      ['MP, Mp', 'Maschinenpistole', { nl: 'machinepistool', en: 'submachine gun', fr: 'pistolet-mitrailleur' }],
      ['Kar.', 'Karabiner', { nl: 'karabijn', en: 'carbine', fr: 'carabine' }],
      ['Gewehre', 'Gewehre', { nl: 'geweren', en: 'rifles', fr: 'fusils' }],
      ['Pistolen', 'Pistolen', { nl: 'pistolen', en: 'pistols', fr: 'pistolets' }],
      [
        'Panzerbüchse',
        'Panzerbüchse',
        { nl: 'antitankgeweer', en: 'anti-tank rifle', fr: 'fusil antichar' },
      ],
      ['GrW, Grwfr', 'Granatwerfer', { nl: 'mortier', en: 'mortar', fr: 'mortier' }],
      [
        'sGrW, sGrwrfr, sGwfr',
        'schwerer Granatwerfer',
        { nl: 'zware mortier', en: 'heavy mortar', fr: 'mortier lourd' },
      ],
      [
        'lGrW, lGrwfr',
        'leichter Granatwerfer',
        { nl: 'lichte mortier', en: 'light mortar', fr: 'mortier léger' },
      ],
      [
        'Pak, PaK',
        'Panzerabwehrkanone',
        { nl: 'antitankkanon', en: 'anti-tank gun', fr: 'canon antichar' },
      ],
      ['KwK', 'Kampfwagenkanone', { nl: 'tankkanon', en: 'tank gun', fr: 'canon de char' }],
      [
        'lIG, l Inf. Geschütz',
        'leichtes Infanteriegeschütz',
        { nl: 'licht infanteriekanon', en: 'light infantry gun', fr: 'canon d’infanterie léger' },
      ],
      ['Haubitze', 'Haubitze', { nl: 'houwitser', en: 'howitzer', fr: 'obusier' }],
      [
        'houfnice vz.',
        'houfnice vzor',
        { nl: 'houwitser, model (Tsjechisch)', en: 'howitzer, model (Czech)', fr: 'obusier, modèle (tchèque)' },
      ],
      [
        'Beutegeschütz',
        'Beutegeschütz',
        { nl: 'buitgemaakt kanon', en: 'captured gun', fr: 'canon pris à l’ennemi' },
      ],
    ],
  },
  {
    kop: { nl: 'Eenheden', en: 'Units', fr: 'Unités' },
    uitleg: {
      nl: 'Een Romeins cijfer met een punt is een bataljon, een gewoon cijfer een compagnie: III./574 is het derde bataljon van regiment 574, 7./ de zevende compagnie.',
      en: 'A Roman numeral with a full stop is a battalion, an ordinary number a company: III./574 is the third battalion of regiment 574, 7./ the seventh company.',
      fr: 'Un chiffre romain suivi d’un point désigne un bataillon, un chiffre ordinaire une compagnie : III./574 est le troisième bataillon du régiment 574, 7./ la septième compagnie.',
    },
    termen: [
      ['Div.', 'Division', { nl: 'divisie', en: 'division', fr: 'division' }],
      [
        'Inf. Div.',
        'Infanterie-Division',
        { nl: 'infanteriedivisie', en: 'infantry division', fr: 'division d’infanterie' },
      ],
      [
        'Luftwaffen-Feld-Division',
        'Luftwaffen-Feld-Division',
        {
          nl: 'velddivisie van de Luftwaffe: infanterie met personeel van de luchtmacht',
          en: 'Luftwaffe field division: infantry made up of air force personnel',
          fr: 'division de campagne de la Luftwaffe : infanterie composée de personnel de l’armée de l’air',
        },
      ],
      ['Rgt.', 'Regiment', { nl: 'regiment', en: 'regiment', fr: 'régiment' }],
      [
        'Inf. Rgt., IR',
        'Infanterie-Regiment',
        { nl: 'infanterieregiment', en: 'infantry regiment', fr: 'régiment d’infanterie' },
      ],
      ['JR', 'Jäger-Regiment', { nl: 'jagersregiment', en: 'Jäger (light infantry) regiment', fr: 'régiment de chasseurs' }],
      [
        'Abt.',
        'Abteilung',
        { nl: 'afdeling, bij de artillerie een bataljon', en: 'battalion (artillery)', fr: 'groupe (artillerie)' },
      ],
      [
        'Art. Abt.',
        'Artillerie-Abteilung',
        { nl: 'artilleriebataljon', en: 'artillery battalion', fr: 'groupe d’artillerie' },
      ],
      ['Kp.', 'Kompanie', { nl: 'compagnie', en: 'company', fr: 'compagnie' }],
    ],
  },
];
