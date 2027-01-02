/**
 * Alle teksten van de site zelf (menu's, knoppen, koppen), in de drie talen. De inhoud uit het
 * CMS staat hier niet: die heeft eigen velden per taal (zie src/lib/talen.mjs).
 *
 * Een waarde is een tekst, of een functie voor teksten met een getal of naam erin.
 * test/talen.test.mjs controleert dat elke sleutel in elke taal bestaat.
 */
const meervoud = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;

export const TEKSTEN = {
  taalnaam: { nl: 'Nederlands', en: 'English', fr: 'Français' },
  taal: { nl: 'Taal', en: 'Language', fr: 'Langue' },
  overslaan: { nl: 'Naar de inhoud', en: 'Skip to content', fr: 'Aller au contenu' },
  hoofdmenu: { nl: 'Hoofdmenu', en: 'Main menu', fr: 'Menu principal' },
  naarStart: { nl: 'Naar de startpagina', en: 'To the home page', fr: 'Vers la page d’accueil' },
  niveauHoger: {
    nl: (n) => `Eén niveau hoger: ${n}`,
    en: (n) => `One level up: ${n}`,
    fr: (n) => `Un niveau plus haut : ${n}`,
  },
  overzicht: { nl: 'Overzicht', en: 'Overview', fr: 'Aperçu' },
  start: { nl: 'Start', en: 'Home', fr: 'Accueil' },
  kruimelpad: { nl: 'Kruimelpad', en: 'Breadcrumb', fr: 'Fil d’Ariane' },
  zoeken: { nl: 'Zoeken', en: 'Search', fr: 'Rechercher' },
  kaart: { nl: 'Kaart', en: 'Map', fr: 'Carte' },
  begrippen: { nl: 'Begrippen', en: 'Glossary', fr: 'Glossaire' },
  bunkertypes: { nl: 'Bunkertypes', en: 'Bunker types', fr: 'Types de bunkers' },
  troepen: { nl: 'Troepen', en: 'Units', fr: 'Unités' },
  afkortingen: { nl: 'Afkortingen', en: 'Abbreviations', fr: 'Abréviations' },
  buiten: { nl: 'Buiten de Atlantikwall', en: 'Beyond the Atlantikwall', fr: 'Hors de l’Atlantikwall' },
  meer: { nl: 'Meer', en: 'More', fr: 'Plus' },
  menu: { nl: 'Menu', en: 'Menu', fr: 'Menu' },
  // Voor schermlezers: de balk onderaan op een telefoon.
  snelmenu: { nl: 'Snelmenu', en: 'Quick menu', fr: 'Menu rapide' },
  naslag: { nl: 'Naslag', en: 'Reference', fr: 'Références' },
  contact: { nl: 'Contact', en: 'Contact', fr: 'Contact' },
  contactUitleg: { nl: 'Een vraag, een fout of een foto?', en: 'A question, a mistake or a photo?', fr: 'Une question, une erreur ou une photo ?' },
  bijgewerktKort: { nl: 'Laatst bijgewerkt', en: 'Last updated', fr: 'Dernière mise à jour' },
  bijgewerkt: {
    nl: (d) => `Laatst bijgewerkt op ${d}`,
    en: (d) => `Last updated on ${d}`,
    fr: (d) => `Dernière mise à jour le ${d}`,
  },
  thema: { nl: 'Donkere weergave', en: 'Dark mode', fr: 'Mode sombre' },
  naarBoven: { nl: 'Naar boven', en: 'Back to top', fr: 'Haut de page' },
  opDezePagina: { nl: 'Op deze pagina', en: 'On this page', fr: 'Sur cette page' },
  fotos: { nl: 'Foto’s', en: 'Photos', fr: 'Photos' },
  beschrijving: { nl: 'Beschrijving', en: 'Description', fr: 'Description' },

  // Startpagina
  /** Voor zoekmachines en gedeelde links; de inleiding zelf ("Kies hieronder…") zegt daar weinig. */
  startBeschrijving: {
    nl: 'De Duitse stellingen van de Atlantikwall: Stützpunkte, Widerstandsnester en batterijen, met kaart, foto’s en bunkertypes.',
    en: 'The German positions of the Atlantic Wall: Stützpunkte, Widerstandsnester and batteries, with a map, photos and bunker types.',
    fr: 'Les positions allemandes du Mur de l’Atlantique : Stützpunkte, Widerstandsnester et batteries, avec carte, photos et types de bunkers.',
  },
  zoekveld: {
    nl: 'Zoek een plaats of bunker',
    en: 'Search for a place or bunker',
    fr: 'Chercher un lieu ou un bunker',
  },
  indeling: { nl: 'Indeling', en: 'Structure', fr: 'Organisation' },
  allePosities: { nl: 'Alle posities', en: 'All positions', fr: 'Toutes les positions' },
  cijfers: { nl: 'In cijfers', en: 'In numbers', fr: 'En chiffres' },
  aantalPosities: {
    nl: (n) => meervoud(n, 'positie', 'posities'),
    en: (n) => meervoud(n, 'position', 'positions'),
    fr: (n) => meervoud(n, 'position', 'positions'),
  },
  aantalTroepen: {
    nl: (n) => meervoud(n, 'troep', 'troepen'),
    en: (n) => meervoud(n, 'military unit', 'military units'),
    fr: (n) => meervoud(n, 'unité militaire', 'unités militaires'),
  },
  // Onder het zoekveld: waar een eerste bezoeker kan beginnen.
  beginPosities: { nl: 'Bladeren op naam', en: 'Browse by name', fr: 'Parcourir par nom' },
  beginPositiesOnder: { nl: 'alle posities van A tot Z', en: 'all positions from A to Z', fr: 'toutes les positions de A à Z' },
  beginPlaats: { nl: 'Bladeren op plaats', en: 'Browse by place', fr: 'Parcourir par lieu' },
  beginPlaatsOnder: { nl: 'de posities per gemeente', en: 'the positions by municipality', fr: 'les positions par commune' },
  beginNieuw: { nl: 'Nieuw hier?', en: 'New here?', fr: 'Première visite ?' },
  beginNieuwOnder: {
    nl: 'de Duitse termen uitgelegd',
    en: 'the German terms explained',
    fr: 'les termes allemands expliqués',
  },
  aantalFotos: {
    nl: (n) => meervoud(n, 'foto', 'foto’s'),
    en: (n) => meervoud(n, 'photo', 'photos'),
    fr: (n) => meervoud(n, 'photo', 'photos'),
  },
  aantalTypes: {
    nl: (n) => meervoud(n, 'bunkertype', 'bunkertypes'),
    en: (n) => meervoud(n, 'bunker type', 'bunker types'),
    fr: (n) => meervoud(n, 'type de bunker', 'types de bunkers'),
  },
  recent: { nl: 'Recent toegevoegd', en: 'Recently added', fr: 'Ajouts récents' },
  rijStil: { nl: 'Foto’s stilzetten', en: 'Pause the photos', fr: 'Arrêter le défilement' },
  rijVerder: { nl: 'Foto’s laten lopen', en: 'Play the photos', fr: 'Relancer le défilement' },
  vanDeDag: { nl: 'Bunker van de dag', en: 'Bunker of the day', fr: 'Bunker du jour' },
  bekijkPositie: { nl: 'Bekijk deze positie', en: 'View this position', fr: 'Voir cette position' },
  verras: { nl: 'Verras me: een willekeurige positie', en: 'Surprise me: a random position', fr: 'Surprenez-moi : une position au hasard' },
  terugVanDeDag: { nl: 'Terug naar bunker van de dag', en: 'Back to the bunker of the day', fr: 'Retour au bunker du jour' },
  // Voor schermlezers, gevolgd door de naam van de positie (vandedag.ts).
  weerVanDeDag: { nl: 'Weer de bunker van de dag:', en: 'Bunker of the day again:', fr: 'De nouveau le bunker du jour :' },
  nieuw: { nl: 'Nieuw', en: 'New', fr: 'Nouveau' },
  paginaGewijzigd: {
    nl: (d) => `Deze pagina werd het laatst gewijzigd op ${d}.`,
    en: (d) => `This page was last changed on ${d}.`,
    fr: (d) => `Cette page a été modifiée pour la dernière fois le ${d}.`,
  },
  toegevoegd: {
    nl: (d) => `toegevoegd op ${d}`,
    en: (d) => `added on ${d}`,
    fr: (d) => `ajouté le ${d}`,
  },

  // Eenheid
  bezettendeTroepen: { nl: 'Bezettende troepen', en: 'Occupying troops', fr: 'Troupes d’occupation' },
  bezettendeTroepenIn: {
    nl: (n) => `De bezettende troepen in ${n}`,
    en: (n) => `The occupying troops in ${n}`,
    fr: (n) => `Les troupes d’occupation dans ${n}`,
  },
  onderliggend: { nl: 'Onderliggende eenheden', en: 'Subordinate units', fr: 'Unités subordonnées' },
  // De tabs bovenaan een lange pagina, zo kort mogelijk.
  delenLabel: { nl: 'Delen van deze pagina', en: 'Sections of this page', fr: 'Sections de cette page' },
  deelEenheden: { nl: 'Eenheden', en: 'Units', fr: 'Unités' },
  deelInfo: { nl: 'Info', en: 'Info', fr: 'Infos' },
  deelVergelijkbaar: { nl: 'Vergelijkbaar', en: 'Similar', fr: 'Similaires' },
  leeg: {
    nl: 'Over deze eenheid staat nog geen informatie op de site.',
    en: 'There is no information about this unit on the site yet.',
    fr: 'Il n’y a pas encore d’informations sur cette unité sur le site.',
  },
  nogLeeg: { nl: 'nog geen informatie', en: 'no information yet', fr: 'pas encore d’informations' },
  positiesIn: {
    nl: (n) => `Posities in ${n}`,
    en: (n) => `Positions in ${n}`,
    fr: (n) => `Positions dans ${n}`,
  },
  ligging: { nl: 'Ligging', en: 'Location', fr: 'Emplacement' },
  geenFotos: {
    nl: 'Van deze plaats staan nog geen foto’s op de site.',
    en: 'There are no photos of this place on the site yet.',
    fr: 'Il n’y a pas encore de photos de cet endroit sur le site.',
  },
  inDeIndeling: { nl: 'Plaats in de indeling', en: 'Place in the structure', fr: 'Place dans l’organisation' },
  plaatsIn: {
    nl: (n, van) => `${n} van ${van} op dit niveau`,
    en: (n, van) => `${n} of ${van} at this level`,
    fr: (n, van) => `${n} sur ${van} à ce niveau`,
  },
  vorige: { nl: 'Vorige', en: 'Previous', fr: 'Précédent' },
  volgende: { nl: 'Volgende', en: 'Next', fr: 'Suivant' },
  andereIn: {
    nl: (n) => `Andere eenheden in ${n}`,
    en: (n) => `Other units in ${n}`,
    fr: (n) => `Autres unités dans ${n}`,
  },
  toestand: { nl: 'Toestand', en: 'Condition', fr: 'État' },
  toegang: { nl: 'Toegang', en: 'Access', fr: 'Accès' },
  coordinaten: { nl: 'Coördinaten', en: 'Coordinates', fr: 'Coordonnées' },
  toonOpKaart: { nl: 'Toon op de kaart', en: 'Show on the map', fr: 'Voir sur la carte' },
  inDeBuurt: { nl: 'In de buurt', en: 'Nearby', fr: 'À proximité' },
  meerZoalsDit: { nl: 'Meer zoals dit', en: 'More like this', fr: 'Plus de positions comme celle-ci' },
  kopieer: { nl: 'Kopiëren', en: 'Copy', fr: 'Copier' },
  kopieerCoordinaten: { nl: 'Coördinaten kopiëren', en: 'Copy coordinates', fr: 'Copier les coordonnées' },
  gekopieerd: { nl: 'Gekopieerd', en: 'Copied', fr: 'Copié' },
  route: { nl: 'Route hierheen', en: 'Directions', fr: 'Itinéraire' },
  viaGoogle: { nl: 'via Google Maps', en: 'via Google Maps', fr: 'via Google Maps' },
  bezetting: { nl: 'Bezetting', en: 'Occupation', fr: 'Occupation' },
  bewapening: { nl: 'Bewapening', en: 'Armament', fr: 'Armement' },
  watBetekent: {
    nl: 'Wat betekenen deze afkortingen?',
    en: 'What do these abbreviations mean?',
    fr: 'Que signifient ces abréviations ?',
  },
  vanaf: { nl: (d) => `vanaf ${d}`, en: (d) => `from ${d}`, fr: (d) => `à partir du ${d}` },
  tot: { nl: (d) => `tot ${d}`, en: (d) => `until ${d}`, fr: (d) => `jusqu’au ${d}` },
  zonderDatum: { nl: 'zonder datum', en: 'no date', fr: 'sans date' },
  heelGebied: {
    nl: (n) => `De troepen die heel ${n} bezetten:`,
    en: (n) => `The troops that occupied all of ${n}:`,
    fr: (n) => `Les troupes qui occupaient tout le ${n} :`,
  },

  // Foto's
  vergroten: {
    nl: (n) => `Foto vergroten: ${n}`,
    en: (n) => `Enlarge photo: ${n}`,
    fr: (n) => `Agrandir la photo : ${n}`,
  },
  fotoVan: { nl: (n) => `Foto van ${n}`, en: (n) => `Photo of ${n}`, fr: (n) => `Photo de ${n}` },
  troepenIn: {
    nl: (n) => `de troepen in ${n}`,
    en: (n) => `the troops in ${n}`,
    fr: (n) => `les troupes dans ${n}`,
  },
  conceptMelding: {
    nl: 'Een deel van de tekst op deze pagina is automatisch vertaald en nog niet nagekeken.',
    en: 'Some of the text on this page was translated automatically and has not been reviewed yet.',
    fr: 'Une partie du texte de cette page a été traduite automatiquement et n’a pas encore été relue.',
  },
  alleFotos: {
    nl: (n) => `Alle ${n} foto’s tonen`,
    en: (n) => `Show all ${n} photos`,
    fr: (n) => `Afficher les ${n} photos`,
  },
  fotoGroot: { nl: 'Foto, groot', en: 'Photo, enlarged', fr: 'Photo agrandie' },
  sluiten: { nl: 'Sluiten', en: 'Close', fr: 'Fermer' },
  vorigeFoto: { nl: 'Vorige foto', en: 'Previous photo', fr: 'Photo précédente' },
  volgendeFoto: { nl: 'Volgende foto', en: 'Next photo', fr: 'Photo suivante' },
  fotoNr: { nl: 'Foto {n}', en: 'Photo {n}', fr: 'Photo {n}' },
  fotoStrook: { nl: 'Alle foto’s van deze reeks', en: 'All photos in this series', fr: 'Toutes les photos de cette série' },

  // Kaart
  kaartVan: { nl: (n) => `Kaart: ${n}`, en: (n) => `Map: ${n}`, fr: (n) => `Carte : ${n}` },
  kaartLaden: { nl: 'Kaart laden…', en: 'Loading map…', fr: 'Chargement de la carte…' },
  kaartFout: {
    nl: 'De kaart kan in deze browser niet geladen worden.',
    en: 'The map cannot be loaded in this browser.',
    fr: 'La carte ne peut pas être chargée dans ce navigateur.',
  },
  kaartLijst: {
    nl: 'De posities op deze kaart:',
    en: 'The positions on this map:',
    fr: 'Les positions sur cette carte :',
  },
  kaartAlle: {
    nl: 'Alle posities van A tot Z',
    en: 'All positions from A to Z',
    fr: 'Toutes les positions de A à Z',
  },
  kaartTelling: {
    nl: (n, van) => `${n} van de ${van} posities ${n === 1 ? 'heeft' : 'hebben'} al een plaats op de kaart.`,
    en: (n, van) => `${n} of the ${van} positions ${n === 1 ? 'has' : 'have'} a place on the map so far.`,
    fr: (n, van) => `${n} des ${van} positions ${n === 1 ? 'a' : 'ont'} déjà un emplacement sur la carte.`,
  },
  dichtbij: { nl: 'Bij mij in de buurt', en: 'Near me', fr: 'Près de moi' },
  alles: { nl: 'Alles', en: 'All', fr: 'Tout' },
  kaartTitel: { nl: 'Kaart van alle posities', en: 'Map of all positions', fr: 'Carte de toutes les positions' },
  kaartBeschrijving: {
    nl: 'De Stützpunkte, Widerstandsnester en batterijen van de Atlantikwall op één kaart',
    en: 'The Stützpunkte, Widerstandsnester and batteries of the Atlantic Wall on one map',
    fr: 'Les Stützpunkte, Widerstandsnester et batteries du Mur de l’Atlantique sur une seule carte',
  },
  geenPosities: {
    nl: 'Er staan nog geen posities op de kaart.',
    en: 'There are no positions on the map yet.',
    fr: 'Il n’y a pas encore de positions sur la carte.',
  },
  opDeKaart: { nl: 'Op de kaart', en: 'On the map', fr: 'Sur la carte' },

  // Zoeken
  zoekVenster: { nl: 'Zoeken en indeling', en: 'Search and structure', fr: 'Recherche et organisation' },
  zoekLabel: { nl: 'Zoek een eenheid', en: 'Search for a unit', fr: 'Chercher une unité' },
  zoekVoorbeeld: {
    nl: 'Zoek, bv. Breskens, WN 42 of Tobruk',
    en: 'Search, e.g. Breskens, WN 42 or Tobruk',
    fr: 'Chercher, p. ex. Breskens, WN 42 ou Tobruk',
  },
  zoekFout: {
    nl: 'De indeling kon niet geladen worden. Probeer het later opnieuw.',
    en: 'The structure could not be loaded. Please try again later.',
    fr: 'L’organisation n’a pas pu être chargée. Réessayez plus tard.',
  },
  // {vraag} en {n} vult het zoekvenster zelf in, in de browser.
  zoekNiets: {
    nl: 'Niets gevonden voor "{vraag}". Probeer een deel van de naam.',
    en: 'Nothing found for "{vraag}". Try part of the name.',
    fr: 'Aucun résultat pour « {vraag} ». Essayez une partie du nom.',
  },
  zoekMeer: {
    nl: 'Nog {n} andere. Typ meer om te verfijnen.',
    en: '{n} more. Type more to narrow down.',
    fr: 'Encore {n} autres. Précisez la recherche.',
  },
  zoekOnder: { nl: 'Onder {naam}', en: 'Under {naam}', fr: 'Sous {naam}' },
  zoekBijna: {
    nl: 'Niets gevonden voor "{vraag}". Bedoelde u een van deze?',
    en: 'Nothing found for "{vraag}". Did you mean one of these?',
    fr: 'Aucun résultat pour « {vraag} ». Vouliez-vous dire l’un de ceux-ci ?',
  },
  zoekPlek: {
    nl: 'De posities het dichtst bij {plek}:',
    en: 'The positions closest to {plek}:',
    fr: 'Les positions les plus proches de {plek} :',
  },
  zoekGeenPlek: {
    nl: 'Er staan nog geen posities met een locatie op de site.',
    en: 'There are no positions with a location on the site yet.',
    fr: 'Il n’y a pas encore de positions avec un emplacement sur le site.',
  },
  foto: { nl: 'Foto', en: 'Photo', fr: 'Photo' },
  // Het soort treffer in het zoekvenster, voor wat geen positie is.
  soortTroep: { nl: 'Troep', en: 'Unit', fr: 'Troupe' },
  soortBegrip: { nl: 'Begrip', en: 'Term', fr: 'Terme' },
  posities: { nl: 'Posities', en: 'Positions', fr: 'Positions' },
  positiesBeschrijving: {
    nl: 'Alle Stützpunkte, Widerstandsnester en batterijen op naam, van A tot Z.',
    en: 'All Stützpunkte, Widerstandsnester and batteries by name, from A to Z.',
    fr: 'Tous les Stützpunkte, Widerstandsnester et batteries par nom, de A à Z.',
  },
  positiesOnder: {
    nl: (n) => `${n} Stützpunkte, Widerstandsnester en batterijen op naam, van A tot Z.`,
    en: (n) => `${n} Stützpunkte, Widerstandsnester and batteries by name, from A to Z.`,
    fr: (n) => `${n} Stützpunkte, Widerstandsnester et batteries par nom, de A à Z.`,
  },
  perGemeente: { nl: 'Per gemeente', en: 'By municipality', fr: 'Par commune' },
  opNaam: { nl: 'Op naam', en: 'By name', fr: 'Par nom' },
  // Onder een eenheid met posities: hoeveel er zijn, en hoeveel daarvan foto's hebben.
  positieTelling: {
    nl: (n, m) => `${n} ${n === 1 ? 'positie' : 'posities'}${m ? `, ${m} met ${m === 1 ? 'foto' : 'foto’s'}` : ''}`,
    en: (n, m) => `${n} ${n === 1 ? 'position' : 'positions'}${m ? `, ${m} with ${m === 1 ? 'photo' : 'photos'}` : ''}`,
    fr: (n, m) => `${n} position${n === 1 ? '' : 's'}${m ? `, ${m} avec ${m === 1 ? 'photo' : 'photos'}` : ''}`,
  },
  // Bij de kaartjes naar de vorige en volgende eenheid: de plaats in de rij.
  nummerVan: {
    nl: (n, totaal) => `${n} van ${totaal}`,
    en: (n, totaal) => `${n} of ${totaal}`,
    fr: (n, totaal) => `${n} sur ${totaal}`,
  },
  plekGraden: { nl: 'Toon in graden, minuten en seconden', en: 'Show as degrees, minutes and seconds', fr: 'Afficher en degrés, minutes et secondes' },
  plekDecimaal: { nl: 'Toon als decimale getallen', en: 'Show as decimal numbers', fr: 'Afficher en nombres décimaux' },
  // Het zoekvenster: de soorten treffers als filter, en hoeveel er zijn.
  zoekAlles: { nl: 'Alles', en: 'All', fr: 'Tout' },
  zoekSoort: { nl: 'Soort treffer', en: 'Kind of result', fr: 'Type de résultat' },
  zoekAantalEen: { nl: '1 resultaat', en: '1 result', fr: '1 résultat' },
  zoekAantalMeer: { nl: '{n} resultaten', en: '{n} results', fr: '{n} résultats' },
  zoekToonAlle: { nl: 'Toon alle {n}', en: 'Show all {n}', fr: 'Tout afficher ({n})' },
  zoekRecent: { nl: 'Recent gezocht', en: 'Recent searches', fr: 'Recherches récentes' },
  zoekWissen: { nl: 'Wissen', en: 'Clear', fr: 'Effacer' },
  zoekBekeken: { nl: 'Laatst bekeken', en: 'Recently viewed', fr: 'Consultés récemment' },
  naarLetter: { nl: 'Naar letter', en: 'Jump to letter', fr: 'Aller à la lettre' },

  // 404
  nietGevonden: { nl: 'Pagina niet gevonden', en: 'Page not found', fr: 'Page introuvable' },
  misschienVerplaatst: {
    nl: 'Misschien is deze eenheid hernoemd of verplaatst.',
    en: 'This unit may have been renamed or moved.',
    fr: 'Cette unité a peut-être été renommée ou déplacée.',
  },
  bedoeldU: { nl: 'Bedoelde u misschien:', en: 'Did you mean:', fr: 'Vouliez-vous dire :' },
  naarOverzicht: { nl: 'Naar het overzicht', en: 'To the overview', fr: 'Vers l’aperçu' },

  // Begrippen
  begrippenOnder: {
    nl: 'De Duitse termen en afkortingen op deze site',
    en: 'The German terms and abbreviations on this site',
    fr: 'Les termes et abréviations allemands de ce site',
  },
  begrippenBeschrijving: {
    nl: 'Wat betekenen Stützpunkt, Widerstandsnest, KVA en Regelbau?',
    en: 'What do Stützpunkt, Widerstandsnest, KVA and Regelbau mean?',
    fr: 'Que signifient Stützpunkt, Widerstandsnest, KVA et Regelbau ?',
  },
  grootNaarKlein: { nl: 'Van groot naar klein', en: 'From large to small', fr: 'Du plus grand au plus petit' },
  legercommando: { nl: 'Legercommando', en: 'Army command', fr: 'Commandement d’armée' },
  kustsector: { nl: 'Kustsector', en: 'Coastal sector', fr: 'Secteur côtier' },
  onderverdeling: { nl: 'Onderverdeling', en: 'Subdivision', fr: 'Subdivision' },
  stellingen: { nl: 'Stellingen', en: 'Positions', fr: 'Positions' },
  of: { nl: 'of', en: 'or', fr: 'ou' },
  enOf: { nl: 'en/of', en: 'and/or', fr: 'et/ou' },
  nietElkNiveau: {
    nl: 'Niet elk niveau komt overal voor: de indeling verschilde per streek en periode.',
    en: 'Not every level occurs everywhere: the structure differed by region and period.',
    fr: 'Chaque niveau n’existe pas partout : l’organisation variait selon la région et la période.',
  },

  // Bunkertypes
  kenmerken: { nl: 'Kenmerken', en: 'Specifications', fr: 'Caractéristiques' },
  plattegrond: { nl: 'Plattegrond', en: 'Floor plan', fr: 'Plan' },
  plattegrondVan: { nl: (n) => `Plattegrond van een ${n}`, en: (n) => `Floor plan of a ${n}`, fr: (n) => `Plan d’un ${n}` },
  bron: { nl: 'Bron', en: 'Source', fr: 'Source' },
  bunkertype: { nl: 'Bunkertype', en: 'Bunker type', fr: 'Type de bunker' },
  soortPositie: { nl: 'Soort', en: 'Kind', fr: 'Sorte' },
  metFoto: { nl: 'Met foto', en: 'With photo', fr: 'Avec photo' },
  zonderFoto: { nl: 'Zonder foto', en: 'Without photo', fr: 'Sans photo' },
  bunkertypeNaam: {
    nl: (n) => `Bunkertype ${n}`,
    en: (n) => `Bunker type ${n}`,
    fr: (n) => `Type de bunker ${n}`,
  },
  waarVoorkomt: {
    nl: (n) => `Waar komt bunkertype ${n} voor?`,
    en: (n) => `Where does bunker type ${n} occur?`,
    fr: (n) => `Où trouve-t-on le type de bunker ${n} ?`,
  },
  waarDitType: { nl: 'Waar dit type voorkomt', en: 'Where this type occurs', fr: 'Où se trouve ce type' },
  kiesType: {
    nl: 'Kies een type om te zien waar het voorkomt',
    en: 'Choose a type to see where it occurs',
    fr: 'Choisissez un type pour voir où il se trouve',
  },
  typesBeschrijving: {
    nl: 'Alle bunkertypes op deze site, met de plaatsen waar ze voorkomen',
    en: 'All bunker types on this site, with the places where they occur',
    fr: 'Tous les types de bunkers de ce site, avec les lieux où ils se trouvent',
  },
  geenTypes: {
    nl: 'Er zijn nog geen bunkertypes ingevuld.',
    en: 'No bunker types have been entered yet.',
    fr: 'Aucun type de bunker n’a encore été saisi.',
  },
  plaatsen: {
    nl: (n) => meervoud(n, 'plaats', 'plaatsen'),
    en: (n) => meervoud(n, 'place', 'places'),
    fr: (n) => meervoud(n, 'lieu', 'lieux'),
  },

  // Buiten de Atlantikwall
  buitenOnder: {
    nl: 'Foto’s en uitleg van plaatsen die niet bij de Atlantikwall horen',
    en: 'Photos of and notes on places that were not part of the Atlantikwall',
    fr: 'Photos et explications sur des lieux qui ne faisaient pas partie de l’Atlantikwall',
  },
  buitenLeeg: {
    nl: 'Over deze plaats staat nog geen informatie op de site.',
    en: 'There is no information about this place on the site yet.',
    fr: 'Il n’y a pas encore d’informations sur ce lieu sur le site.',
  },

  // Troepen
  troep: { nl: 'Eenheid', en: 'Unit', fr: 'Unité' },
  troepenOnder: {
    nl: 'De Duitse eenheden die de posities op deze site bezetten',
    en: 'The German units that occupied the positions on this site',
    fr: 'Les unités allemandes qui occupaient les positions de ce site',
  },
  troepBeschrijving: {
    nl: (n) => `Welke posities ${n} bezette, en wanneer`,
    en: (n) => `Which positions ${n} occupied, and when`,
    fr: (n) => `Les positions occupées par ${n}, et quand`,
  },
  bezettePosities: { nl: 'Bezette posities', en: 'Positions held', fr: 'Positions occupées' },
  tijdlijn: { nl: 'Tijdlijn', en: 'Timeline', fr: 'Chronologie' },
  tijdlijnUitleg: {
    nl: 'Enkel de data die op deze site staan. Zonder einddatum loopt de balk uit.',
    en: 'Only the dates on this site. Without an end date, the bar fades out.',
    fr: 'Uniquement les dates présentes sur ce site. Sans date de fin, la barre s’estompe.',
  },
  bezettingPosities: {
    nl: 'Bezetting van de posities',
    en: 'Occupation of the positions',
    fr: 'Occupation des positions',
  },
  geenTroepen: {
    nl: 'Er is nog geen bezetting ingevuld.',
    en: 'No occupation has been entered yet.',
    fr: 'Aucune occupation n’a encore été saisie.',
  },
  ookGeschreven: {
    nl: 'Ook geschreven als',
    en: 'Also written as',
    fr: 'Aussi écrit',
  },

  // Afkortingen
  afkortingenOnder: {
    nl: 'Wapens, land van herkomst en eenheden',
    en: 'Weapons, country of origin and units',
    fr: 'Armes, pays d’origine et unités',
  },
  afkortingenBeschrijving: {
    nl: 'Wat betekenen sMg, Pak, KwK en (b) in de bewapening?',
    en: 'What do sMg, Pak, KwK and (b) mean in the armament lists?',
    fr: 'Que signifient sMg, Pak, KwK et (b) dans l’armement ?',
  },
};

/** Waarden uit de keuzelijsten van .pages.yml; de site toont ze vertaald. */
export const KEUZES = {
  'Goed bewaard': { nl: 'Goed bewaard', en: 'Well preserved', fr: 'Bien conservé' },
  Beschadigd: { nl: 'Beschadigd', en: 'Damaged', fr: 'Endommagé' },
  Ruïne: { nl: 'Ruïne', en: 'Ruin', fr: 'Ruine' },
  Verdwenen: { nl: 'Verdwenen', en: 'Gone', fr: 'Disparu' },
  'Vrij toegankelijk': { nl: 'Vrij toegankelijk', en: 'Freely accessible', fr: 'Accès libre' },
  Museum: { nl: 'Museum', en: 'Museum', fr: 'Musée' },
  'Enkel van buitenaf te zien': {
    nl: 'Enkel van buitenaf te zien',
    en: 'Only visible from outside',
    fr: 'Visible uniquement de l’extérieur',
  },
  Privéterrein: { nl: 'Privéterrein', en: 'Private property', fr: 'Propriété privée' },
  // Kenmerken van een bunkertype
  'Dikte van de muren': { nl: 'Dikte van de muren', en: 'Wall thickness', fr: 'Épaisseur des murs' },
  'Dikte van het dak': { nl: 'Dikte van het dak', en: 'Roof thickness', fr: 'Épaisseur du toit' },
  Lengte: { nl: 'Lengte', en: 'Length', fr: 'Longueur' },
  Breedte: { nl: 'Breedte', en: 'Width', fr: 'Largeur' },
  Hoogte: { nl: 'Hoogte', en: 'Height', fr: 'Hauteur' },
  Beton: { nl: 'Beton', en: 'Concrete', fr: 'Béton' },
  Bemanning: { nl: 'Bemanning', en: 'Crew', fr: 'Équipage' },
  Bewapening: { nl: 'Bewapening', en: 'Armament', fr: 'Armement' },
  // Landen, bij Buiten de Atlantikwall
  België: { nl: 'België', en: 'Belgium', fr: 'Belgique' },
  Denemarken: { nl: 'Denemarken', en: 'Denmark', fr: 'Danemark' },
  Duitsland: { nl: 'Duitsland', en: 'Germany', fr: 'Allemagne' },
  Finland: { nl: 'Finland', en: 'Finland', fr: 'Finlande' },
  Frankrijk: { nl: 'Frankrijk', en: 'France', fr: 'France' },
  Griekenland: { nl: 'Griekenland', en: 'Greece', fr: 'Grèce' },
  Italië: { nl: 'Italië', en: 'Italy', fr: 'Italie' },
  Kroatië: { nl: 'Kroatië', en: 'Croatia', fr: 'Croatie' },
  Luxemburg: { nl: 'Luxemburg', en: 'Luxembourg', fr: 'Luxembourg' },
  Nederland: { nl: 'Nederland', en: 'Netherlands', fr: 'Pays-Bas' },
  Noorwegen: { nl: 'Noorwegen', en: 'Norway', fr: 'Norvège' },
  Oostenrijk: { nl: 'Oostenrijk', en: 'Austria', fr: 'Autriche' },
  Polen: { nl: 'Polen', en: 'Poland', fr: 'Pologne' },
  Slovenië: { nl: 'Slovenië', en: 'Slovenia', fr: 'Slovénie' },
  Spanje: { nl: 'Spanje', en: 'Spain', fr: 'Espagne' },
  Tsjechië: { nl: 'Tsjechië', en: 'Czechia', fr: 'Tchéquie' },
  'Verenigd Koninkrijk': { nl: 'Verenigd Koninkrijk', en: 'United Kingdom', fr: 'Royaume-Uni' },
  Zwitserland: { nl: 'Zwitserland', en: 'Switzerland', fr: 'Suisse' },
};

/** Datums zoals een bezoeker ze in zijn taal leest: "10 dec 1941". */
const LOCALE = { nl: 'nl-BE', en: 'en-GB', fr: 'fr-BE' };
export const locale = (taal) => LOCALE[taal];

/** Wanneer de site gebouwd werd: zo ziet de redacteur of een wijziging al online staat. */
export const bouwmoment = (taal) =>
  new Intl.DateTimeFormat(LOCALE[taal], { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Brussels' }).format(
    new Date(),
  );

/**
 * De vertaler voor één taal: t('kaart'), t('positiesIn', 'KVA B'), t.keuze('Ruïne'),
 * t.datum('1941-12-10').
 */
export function vertaler(taal) {
  const t = (sleutel, ...args) => {
    const waarde = TEKSTEN[sleutel]?.[taal];
    if (waarde === undefined) throw new Error(`Geen vertaling voor "${sleutel}" in ${taal}`);
    return typeof waarde === 'function' ? waarde(...args) : waarde;
  };
  t.taal = taal;
  t.keuze = (waarde) => KEUZES[waarde]?.[taal] ?? waarde;
  t.datum = (iso, stijl = 'medium') =>
    new Intl.DateTimeFormat(LOCALE[taal], { dateStyle: stijl, timeZone: 'UTC' }).format(new Date(iso));
  t.getal = (n) => new Intl.NumberFormat(LOCALE[taal]).format(n);
  return t;
}

/**
 * Teksten die de kaart zelf toont, in de browser. {n}, {van}, {naam}: vult kaart.ts in.
 * De sleutels met een punt zijn die van MapLibre (de knoppen op de kaart).
 */
export const KAART = {
  nl: {
    'AttributionControl.ToggleAttribution': 'Bronvermelding tonen of verbergen',
    'Map.Title': 'Kaart',
    'NavigationControl.ZoomIn': 'Inzoomen',
    'NavigationControl.ZoomOut': 'Uitzoomen',
    'Popup.Close': 'Sluiten',
    'CooperativeGesturesHandler.WindowsHelpText': 'Houd Ctrl ingedrukt en scrol om te zoomen',
    'CooperativeGesturesHandler.MacHelpText': 'Houd ⌘ ingedrukt en scrol om te zoomen',
    'CooperativeGesturesHandler.MobileHelpText': 'Gebruik twee vingers om de kaart te verplaatsen',
    gefilterd: '{n} van {van} posities',
    geenKeuze: 'Geen enkele positie past bij deze keuze.',
    zoekLocatie: 'Uw locatie wordt bepaald…',
    uwLocatie: 'Uw locatie',
    dichtstbij: 'Dichtstbij: ',
    op: ', op {afstand}',
    geenToestemming: 'Uw browser geeft uw locatie niet door. Geef deze site toestemming en probeer opnieuw.',
    geenLocatie: 'Uw locatie kon niet bepaald worden. Probeer het later opnieuw.',
    details: '{naam}, details tonen',
    bekijk: 'Bekijk deze positie',
  },
  en: {
    'AttributionControl.ToggleAttribution': 'Show or hide attribution',
    'Map.Title': 'Map',
    'NavigationControl.ZoomIn': 'Zoom in',
    'NavigationControl.ZoomOut': 'Zoom out',
    'Popup.Close': 'Close',
    'CooperativeGesturesHandler.WindowsHelpText': 'Hold Ctrl and scroll to zoom',
    'CooperativeGesturesHandler.MacHelpText': 'Hold ⌘ and scroll to zoom',
    'CooperativeGesturesHandler.MobileHelpText': 'Use two fingers to move the map',
    gefilterd: '{n} of {van} positions',
    geenKeuze: 'No position matches this selection.',
    zoekLocatie: 'Finding your location…',
    uwLocatie: 'Your location',
    dichtstbij: 'Nearest: ',
    op: ', {afstand} away',
    geenToestemming: 'Your browser does not share your location. Allow this site and try again.',
    geenLocatie: 'Your location could not be determined. Please try again later.',
    details: '{naam}, show details',
    bekijk: 'View this position',
  },
  fr: {
    'AttributionControl.ToggleAttribution': 'Afficher ou masquer les sources',
    'Map.Title': 'Carte',
    'NavigationControl.ZoomIn': 'Zoom avant',
    'NavigationControl.ZoomOut': 'Zoom arrière',
    'Popup.Close': 'Fermer',
    'CooperativeGesturesHandler.WindowsHelpText': 'Maintenez Ctrl et faites défiler pour zoomer',
    'CooperativeGesturesHandler.MacHelpText': 'Maintenez ⌘ et faites défiler pour zoomer',
    'CooperativeGesturesHandler.MobileHelpText': 'Utilisez deux doigts pour déplacer la carte',
    gefilterd: '{n} sur {van} positions',
    geenKeuze: 'Aucune position ne correspond à ce choix.',
    zoekLocatie: 'Recherche de votre position…',
    uwLocatie: 'Votre position',
    dichtstbij: 'La plus proche : ',
    op: ', à {afstand}',
    geenToestemming:
      'Votre navigateur ne transmet pas votre position. Autorisez ce site et réessayez.',
    geenLocatie: 'Votre position n’a pas pu être déterminée. Réessayez plus tard.',
    details: '{naam}, afficher les détails',
    bekijk: 'Voir cette position',
  },
};
