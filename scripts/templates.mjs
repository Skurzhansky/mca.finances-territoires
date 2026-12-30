// Gabarits du site — module pur, sans dépendance Node (fs/path).
// Importable tel quel depuis generate-pages.mjs (build statique) ET depuis
// l'admin dans le navigateur (régénération à la publication), pour éviter
// toute divergence entre les deux.

// Les titres/textes des articles Guide et des Événements viennent de l'admin
// (saisie libre) et sont interpolés tels quels dans le HTML publié — échapper
// systématiquement pour éviter à la fois une page cassée (ex. un titre
// contenant "</title>") et une injection de script stockée.
function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Texte éditable avec mise en forme légère : tout est échappé, puis seuls
// **gras**, *italique*, les liens [libellé](url) et les retours à la ligne
// sont convertis en HTML. Les URL relatives sont résolues depuis `base`
// (racine du site depuis la page courante).
export function richText(str, base = '../') {
  return escapeHtml(str)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const url = /^(https?:|mailto:|tel:|#|\/)/.test(href) ? href : `${base}${href}`;
      return `<a href="${url}">${label}</a>`;
    })
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)([^*\n]*[^*\s])\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\r?\n/g, '<br>');
}

// Signature du pied de page : « AIDES & SUBVENTIONS » passe sous
// « VOTRE PARTENAIRE » (retour à la ligne saisi dans l'admin respecté aussi).
// Corps des pages légales : chaque paragraphe saisi dans l'admin ; « ## » en
// tête = titre, « ### » = sous-titre, lignes commençant par « - » = liste.
function legalBody(body) {
  return (body || []).filter(x => String(x || '').trim()).map(t => {
    const s = String(t).trim();
    if (s.startsWith('### ')) return `<h3>${richText(s.slice(4))}</h3>`;
    if (s.startsWith('## ')) return `<h2>${richText(s.slice(3))}</h2>`;
    const lines = s.split(/\r?\n/);
    if (lines.every(l => /^\s*[-•]\s+/.test(l))) return `<ul>${lines.map(l => `<li>${richText(l.replace(/^\s*[-•]\s+/, ''))}</li>`).join('')}</ul>`;
    return `<p>${richText(s)}</p>`;
  }).join('\n    ');
}

// Programmes des formations, par année. Format actuel : b.years = [{ year,
// shown }] (une année masquée cache tous ses boutons d'un coup) et, sur chaque
// formation, programs = [{ year, href, label }]. L'ancien format (programHref /
// prevProgramHref + programYear / prevProgramYear) reste lu.
export function coursePrograms(b) {
  const hidden = new Set((b.years || []).filter(y => y && String(y.shown) === 'non').map(y => String(y.year).trim()));
  const legacyPrevShown = b.showPrevPrograms !== 'non' && b.showPrevPrograms !== false;
  const shownYear = y => !hidden.has(String(y || '').trim());
  const programsOf = c => {
    let list = Array.isArray(c.programs) ? c.programs.filter(x => x && x.href) : [];
    if (!Array.isArray(c.programs)) {
      if (c.programHref) list.push({ year: b.programYear || '', href: c.programHref, label: c.programLabel || '' });
      if (c.prevProgramHref && legacyPrevShown) list.push({ year: b.prevProgramYear || '', href: c.prevProgramHref });
    }
    return list.slice().sort((x, y) => String(y.year || '').localeCompare(String(x.year || ''), 'fr', { numeric: true }));
  };
  return { shownYear, programsOf };
}

function footerTagline(t) {
  const s = String(t).trim();
  const lines = s.includes('\n') ? s.split(/\r?\n/) : s.replace(/^(votre partenaire)\s+/i, '$1\n').split('\n');
  return lines.map(x => escapeHtml(x.trim())).filter(Boolean).join('<br>');
}

export const SECTIONS = {
  main:      { label: null },
  expertise: { label: 'Expertises et Solutions' },
  secteur:   { label: 'Profil de nos clients', hub: '../secteurs-dactivite/' },
  guide:     { label: 'Guide', hub: '../guide/' },
};

// --- Pages statiques protégées (non éditables depuis l'admin) ---
// Les articles Guide, Expertises, Secteurs et Événements sont gérés
// séparément (voir buildPages), éditables depuis l'admin. 'entreprise' et
// 'secteurs-dactivite' ont un rendu sur mesure (voir renderCustom) et
// restent ici plutôt que dans data/secteurs.json.

export const BASE_PAGES = [
  { slug: 'finances-et-territoires', title: 'Qui sommes-nous ?', section: 'main', type: 'custom' },
  { slug: 'les-reussites-de-nos-clients', title: 'Les réussites de nos clients', section: 'main', type: 'custom' },
  { slug: 'contact', title: 'Contact', section: 'main', type: 'custom' },
  { slug: 'guide', title: 'Guide', section: 'main', type: 'custom' },
  { slug: 'evenements', title: 'Événements', section: 'main', type: 'custom' },
  { slug: 'entreprise', title: 'Entreprise', section: 'secteur', type: 'custom', image: 'images/carte-calculatrice.jpg' },
  { slug: 'secteurs-dactivite', title: "Secteurs d'activité", section: 'secteur', type: 'secteur', isHub: true, image: 'images/paris-eiffel.jpg',
    lead: "Une expertise territoriale et sectorielle : nous adaptons notre accompagnement aux enjeux propres à chaque type de structure.",
    features: [] },
  // Pages légales liées depuis le pied de page (texte à fournir par BPCE F&T).
  { slug: 'mentions-legales', title: 'Mentions réglementaires', section: 'main', type: 'custom' },
  { slug: 'donnees-personnelles', title: 'Données personnelles', section: 'main', type: 'custom' },
  { slug: 'cookies', title: 'Gestion des cookies', section: 'main', type: 'custom' },
  { slug: 'vigilance-fraude', title: 'Vigilance fraude', section: 'main', type: 'custom' },
  { slug: 'accessibilite', title: 'Déclaration d’accessibilité', section: 'main', type: 'custom' },
];

export const LEGAL_SLUGS = ['mentions-legales', 'donnees-personnelles', 'cookies', 'vigilance-fraude', 'accessibilite'];
const LEGAL_PLACEHOLDER = ['[À COMPLÉTER — texte officiel à fournir par BPCE Finances & Territoires (service juridique / conformité)]'];

// --- Gabarits partagés ---

// Structure de navigation reprise du site réel : menus en cascade
// (un item avec "children" ouvre un sous-menu flottant à droite au survol/clic).
export const EXPERTISES_MENU = [
  { label: 'Détection des opportunités', href: 'detections-des-opportunites/', children: [
    { label: 'Veille continue', href: 'veille-personnalisee/' },
    { label: "Note d'opportunité", href: 'optimaides-subventions/' },
  ] },
  { label: 'Mobilisation des aides', href: 'mobilisation-des-aides/', children: [
    { label: 'Montage des dossiers', href: 'montage-des-dossiers/' },
  ] },
  { label: 'Pilotage des aides', href: 'gestion-des-aides/', children: [
    { label: 'Gestion des aides obtenues', href: 'gestion-des-aides/' },
  ] },
  { label: 'Fonds privés / Mécénat', href: 'fonds-prives-mecenat/', children: [
    { label: 'Fonds de dotation & collecte de fonds privés', href: 'fonds-de-dotation-mecenat-local/' },
    { label: 'Recherche de mécènes', href: 'fundraising/' },
    { label: 'AAP de fondations', href: 'recherche-de-fondations/' },
  ] },
  { label: 'Formations', href: 'nos-formations/' },
];

export const QUI_SOMMES_NOUS_MENU = [
  { label: 'BPCE Finances & Territoires', href: 'finances-et-territoires/' },
  { label: 'Profil de nos clients', href: 'secteurs-dactivite/', children: [
    { label: 'Collectivités & EPCI', href: 'collectivites-epci/' },
    { label: 'Santé (non lucratif)', href: 'etablissements-de-sante-publics-non-lucratifs/' },
    { label: 'Médico-Social & Social', href: 'structures-medico-sociales/' },
    { label: 'Entreprise Publique Locale', href: 'entreprises-publiques-locales-epl/' },
    { label: 'Bailleurs sociaux', href: 'logement-social/' },
    { label: 'SDIS & Service de secours', href: 'sdis-service-de-secours/' },
    { label: 'Entreprise privée', href: 'entreprise/' },
  ] },
  { label: 'Événements', href: 'evenements/' },
  { label: 'Guide', href: 'guide/' },
];

// Rangée « picto cibles » sous le bandeau d'accueil : ordre et libellés de la
// maquette ; l'icône est fixée par slug (CLIENT_TYPE_ICONS).
export const DEFAULT_HOMEPAGE_CLIENT_TYPES = [
  { slug: 'collectivites-epci', label: 'Collectivité\n& EPCI' },
  { slug: 'etablissements-de-sante-publics-non-lucratifs', label: 'Santé\n(non lucratif)' },
  { slug: 'structures-medico-sociales', label: 'Médico-Social\n& Social' },
  { slug: 'entreprises-publiques-locales-epl', label: 'Entreprise\nPublique Locale' },
  { slug: 'logement-social', label: 'Bailleurs\nsociaux' },
  { slug: 'sdis-service-de-secours', label: 'SDIS & Service\nde secours' },
  { slug: 'entreprise', label: 'Entreprise\nprivée' },
];

// Bandeau d'accueil (hero) : mosaïque de 4 photos pleine largeur, dégradé
// violet qui s'estompe vers la droite, badge, titre avec mots en couleur
// d'accent (entre **doubles astérisques**) et deux appels à l'action.
export const DEFAULT_HERO = {
  badge: 'Filiale du Groupe BPCE',
  title: 'Mobilisez les **aides et subventions** pour vos projets',
  text: "BPCE Finances & Territoires accompagne collectivités, organismes de santé, acteurs du médico-social, bailleurs sociaux et entreprises dans la détection, le montage et la gestion des financements externes.",
  primaryLabel: '→ Découvrir nos solutions',
  primaryHref: 'detections-des-opportunites/',
  secondaryLabel: '→ Nous contacter',
  secondaryHref: 'contact/',
  // Mosaïque superposée (maquette de Natacha, 26/11) : grande photo à côté du
  // texte, deux photos en haut à droite, deux photos en bas qui chevauchent.
  photos: {
    big: 'images/hero-poignee-de-main.jpg',   // poignée de main (validée)
    top: 'images/hero-hopital.jpg',           // établissement de santé
    right: 'images/hero-solaire.jpg',         // transition énergétique
    bottom: 'images/hero-eoliennes.jpg',      // territoire, énergies renouvelables
    fifth: 'images/hero-industrie.jpg',       // site industriel
  },
};

// Navigation par défaut — reprise telle quelle dans data/navigation.json, que
// l'admin édite (libellés, liens, sous-menus, colonnes du footer).
export const DEFAULT_NAVIGATION = {
  header: {
    expertisesLabel: 'Expertises et Solutions',
    expertisesMenu: EXPERTISES_MENU,
    aboutLabel: 'Qui sommes-nous ?',
    aboutMenu: QUI_SOMMES_NOUS_MENU,
    reussitesLabel: 'Réussites',
    reussitesHref: 'les-reussites-de-nos-clients/',
    ctaLabel: 'Contactez-nous ›',
    ctaHref: 'contact/',
  },
  footer: {
    brand: 'FINANCES & TERRITOIRES',
    text: 'Expertise en financement public et privé — collectivités, santé, médico-social, bailleurs sociaux et entreprises.',
    subsidiary: 'Une filiale du Groupe BPCE',
    tagline: 'Filiale du Groupe BPCE',
    badge: 'Groupe BPCE',
    // Logo affiché dans le badge (remplace le texte ci-dessus, qui sert alors de texte alternatif).
    badgeLogo: 'images/logo-groupe-bpce.png',
    badgeLogoAlt: 'Groupe BPCE',
    // Mention au-dessus du logo du badge (ex. « Filiale du »), vide = aucune.
    badgeLabel: 'Filiale du',
    linkedin: '',
    youtube: '',
    phone: '04 69 96 61 60',
    email: 'info@finances-territoires.fr',
    address: "L'Amiral — 2B rue Simone Veil\n73000 Bassens (Savoie)",
    columns: [
      { title: 'Expertises', links: [
        { label: 'Détection des opportunités', href: 'detections-des-opportunites/' },
        { label: 'Mobilisation des aides', href: 'mobilisation-des-aides/' },
        { label: 'Pilotage des aides', href: 'gestion-des-aides/' },
        { label: 'Fonds privés / Mécénat', href: 'fonds-prives-mecenat/' },
        { label: 'Formations', href: 'nos-formations/' },
      ] },
      { title: 'Profil de nos clients', links: [
        { label: 'Collectivités & EPCI', href: 'collectivites-epci/' },
        { label: 'Santé (non lucratif)', href: 'etablissements-de-sante-publics-non-lucratifs/' },
        { label: 'Médico-Social & Social', href: 'structures-medico-sociales/' },
        { label: 'Entreprise Publique Locale', href: 'entreprises-publiques-locales-epl/' },
        { label: 'Bailleurs sociaux', href: 'logement-social/' },
        { label: 'SDIS & Service de secours', href: 'sdis-service-de-secours/' },
        { label: 'Entreprise privée', href: 'entreprise/' },
      ] },
      { title: 'Nous contacter', links: [
        { label: 'Réussites', href: 'les-reussites-de-nos-clients/' },
        { label: 'Qui sommes-nous ?', href: 'finances-et-territoires/' },
        { label: 'Événements', href: 'evenements/' },
        { label: 'Nous contacter', href: 'contact/' },
      ] },
    ],
    legal: [
      { label: 'Mentions réglementaires', href: 'mentions-legales/' },
      { label: 'Données personnelles', href: 'donnees-personnelles/' },
      { label: 'Gestion des cookies', href: 'cookies/' },
      { label: 'Vigilance fraude', href: 'vigilance-fraude/' },
      { label: 'Accessibilité : partiellement conforme', href: 'accessibilite/' },
    ],
    bottom: '© 2026 BPCE Finances & Territoires — Filiale du Groupe BPCE. Tous droits réservés.',
  },
};

// Contenu par défaut des pages de base (reprise dans data/pages.json, éditable
// depuis l'admin). `title` alimente la navigation et le fil d'Ariane,
// `headline` le <h1> quand il diffère du titre court.
export const DEFAULT_FINBOOST = {
  title: 'Nos experts, amplifiés par',
  consultantLabel: 'Le consultant — au cœur de votre accompagnement',
  consultantText: "Votre interlocuteur est avant tout un **expert métier** — ancien instructeur régional, spécialiste des financements européens, en philanthropie ou en ingénierie territoriale. C'est sa connaissance fine des dispositifs, des financeurs et des critères d'attribution qui fait la différence sur chaque dossier.",
  consultantBullets: ['Consultant dédié, votre interlocuteur unique', 'Expertise sectorielle et réglementaire', 'Interface directe avec les financeurs', 'Accompagnement de A à Z'],
  toolLabel: 'FinBoost — notre outil innovant interne',
  toolText: "Votre consultant s'appuie sur **FinBoost**, notre plateforme propriétaire, pour ne laisser passer aucune opportunité.",
  features: [
    { title: '+19 000 dispositifs', text: "Nationaux et européens, mis à jour en continu par une équipe d'une vingtaine de personnes appuyée par l'IA" },
    { title: 'Moteur multicritères', text: 'Territoire, statut, +80 thématiques croisées' },
    { title: 'Alertes personnalisées', text: "Notification dès qu'une aide s'ouvre sur vos projets" },
    { title: '~1 500 sources privées', text: 'Fondations et fonds de dotation mis à jour quotidiennement' },
  ],
  panelBadge: 'Plateforme expert — temps réel',
  panelCaption: 'Outil interne de nos consultants',
  panelValue: '19 000+',
  panelValueLabel: 'dispositifs ↑ continu',
  sideLabel: 'Sources privées',
  sideValue: '~1 500',
  sideText: 'fondations & fonds',
  primaryLabel: 'Parler à un expert →',
  primaryHref: 'contact/',
  secondaryLabel: 'Notre approche conseil',
  secondaryHref: 'finances-et-territoires/',
};

export const DEFAULT_PROJECT_CTA = {
  title: 'Analysons vos projets, identifions vos financements',
  text: "Décrivez-nous votre projet pour un premier échange gratuit et sans engagement avec nos équipes. Nos experts identifient ensuite précisément les aides accessibles à votre structure.",
  primaryLabel: 'Nous contacter →',
  primaryHref: 'contact/',
  secondaryLabel: 'Découvrir nos solutions →',
  secondaryHref: 'detections-des-opportunites/',
};

export const DEFAULT_ACCOMPAGNEMENT = {
  eyebrow: 'Notre accompagnement',
  title: 'De la détection au pilotage des aides',
  text: 'Un conseil stratégique expert à chaque étape du cycle de financement.',
  cards: [
    { tag: 'Détection des opportunités', title: "Veille continue & Note d'opportunité", text: 'Identification de toutes les aides mobilisables, pilotée par un consultant — en continu ou sur un projet ciblé.', items: ['+19 000 mesures de soutien référencées', 'Alertes et veille personnalisées par secteur', 'Détection des AAP de fondations', 'Cartographie priorisée des financements'], linkLabel: 'En savoir plus', linkHref: 'detections-des-opportunites/' },
    { tag: 'Mobilisation des aides', title: 'Montage des dossiers', text: "Constitution et dépôt des dossiers d'aides françaises et européennes, par un consultant expérimenté.", items: ['Rédaction des mémoires techniques', 'Recensement des pièces administratives', "Suivi de l'instruction des demandes", 'Principalement rémunéré au succès'], linkLabel: 'En savoir plus', linkHref: 'mobilisation-des-aides/' },
    { tag: 'Pilotage des aides', title: 'Gestion des aides obtenues', text: "Pilotage des demandes de paiement et accompagnement jusqu'au versement final.", items: ['Suivi des échéances et montants à percevoir', 'Alertes personnalisées sur les échéances administratives et financières', 'Assistance à la liquidation', "Appui aux bilans d'exécution (export et restitution projet par projet)"], linkLabel: 'En savoir plus', linkHref: 'gestion-des-aides/' },
    { tag: 'Fonds privés / Mécénat', title: 'Fonds de dotation & collecte de fonds privés', text: 'De la création de votre fonds de dotation à la mobilisation de mécènes.', items: ['Création et développement de fonds de dotation', 'Stratégie de mécénat et ciblage des mécènes', 'Recherche de mécènes et AAP de fondations', '~1 500 sources de financements privés'], linkLabel: 'En savoir plus', linkHref: 'fonds-prives-mecenat/' },
  ],
};

export const DEFAULT_ABOUT = {
  cardTitle: 'Une expertise ancrée dans le terrain',
  cardText: "Fondé en 2019, BPCE Finances & Territoires est né d'un constat de terrain : pour nombre d'acteurs, la recherche de financements constitue un frein majeur — faute de moyens humains, de temps ou de compétences spécifiques, mais aussi face à un paysage d'aides particulièrement vaste et épars, difficile à appréhender sans expertise dédiée.",
  badge: '',
  stats: [
    { value: '500', suffix: '+', label: 'Structures accompagnées' },
    { value: '1,2', suffix: 'Md€', label: "D'aides mobilisées" },
    { value: '2019', suffix: '', label: 'Depuis notre création' },
    { value: '100', suffix: '%', label: 'National + DROM-COM' },
  ],
  eyebrow: 'Qui sommes-nous ?',
  title: 'BPCE Finances & Territoires, votre partenaire de confiance',
  text: "Filiale du Groupe BPCE, basée à Bassens en Savoie, nous intervenons sur l'ensemble du territoire national auprès de collectivités, organismes de santé, acteurs du médico-social, bailleurs sociaux et entreprises.\n\nNotre approche allie expertise humaine et environnement de travail propriétaire pour maximiser les chances de succès à chaque étape.",
  values: [
    { title: 'Utilité', text: 'solutions concrètes et efficaces' },
    { title: 'Rigueur', text: 'expertise pointue et méthode' },
    { title: 'Confiance', text: 'écoute, transparence, co-construction' },
    { title: 'Ancrage', text: 'territorial fort, interventions nationales' },
    { title: 'Accompagnement', text: 'de bout en bout' },
    { title: 'Réseau', text: 'Groupe BPCE' },
  ],
  buttonLabel: 'En savoir plus →',
  buttonHref: 'finances-et-territoires/',
};

export const DEFAULT_REUSSITES = {
  eyebrow: 'Réussites clients',
  title: 'Ils nous ont fait confiance',
  text: 'Des résultats concrets, obtenus grâce à notre expertise et notre engagement.',
  linkLabel: 'Voir la réussite →',
  buttonLabel: 'Voir toutes les réussites →',
  buttonHref: 'les-reussites-de-nos-clients/',
  items: [
    { badge: 'Collectivité — Rhône', title: 'Pôle nautique — Financement sécurisé', text: "Une commune du Rhône accompagnée pour la reconstruction de son pôle nautique. 800 000 € mobilisés auprès du Secrétariat d'État chargé de la Mer.", href: 'collectivites-epci/', color: 'violet', icon: 'building' },
    { badge: 'Médico-social — Aisne', title: 'Complexe inclusif — Projet innovant', text: 'Association médico-sociale accompagnée pour un complexe inclusif (restauration + gîtes hôteliers). 250 000 € obtenus via le FNADT.', href: 'structures-medico-sociales/', color: 'turquoise', icon: 'plus' },
    { badge: 'Bailleurs sociaux — Bouches-du-Rhône', title: 'Renaturation résidence — 70 % financé', text: 'Bailleur social accompagné pour un projet de renaturation ambitieux. Reste à charge réduit à seulement 30 % grâce aux financements obtenus.', href: 'logement-social/', color: 'magenta', icon: 'house' },
    { badge: 'Collectivité — Île-de-France', title: 'Rénovation énergétique — 2,5 M€', text: 'Commune de 25 000 hab. accompagnée 3 ans sur son programme de rénovation énergétique des groupes scolaires. 6 montages gagnants.', href: 'collectivites-epci/', color: 'indigo', icon: 'school' },
    { badge: 'Médico-social — Nouvelle-Aquitaine', title: 'Résidence intergénérationnelle — 900 000 €', text: "Association médico-sociale accompagnée 2 ans pour la création d'une résidence intergénérationnelle innovante. 6 montages aboutis.", href: 'structures-medico-sociales/', color: 'prune', icon: 'person' },
  ],
};

export const REUSSITE_COLORS = {
  violet: 'linear-gradient(135deg,#581D74,#9176B4)',
  turquoise: 'linear-gradient(135deg,#01A193,#00749D)',
  magenta: 'linear-gradient(135deg,#B34A8C,#8A5599)',
  indigo: 'linear-gradient(135deg,#55579E,#6694CE)',
  prune: 'linear-gradient(135deg,#8A5599,#B34A8C)',
  orange: 'linear-gradient(135deg,#F08050,#D676AD)',
  vert: 'linear-gradient(135deg,#8AB973,#01A193)',
};

const REUSSITE_ICONS = {
  building: '<rect x="20" y="30" width="60" height="50"/><rect x="30" y="15" width="40" height="15"/><line x1="50" y1="15" x2="50" y2="8"/>',
  plus: '<circle cx="50" cy="50" r="35"/><line x1="50" y1="30" x2="50" y2="70"/><line x1="30" y1="50" x2="70" y2="50"/>',
  house: '<path d="M15 60L50 25l35 35"/><rect x="25" y="60" width="50" height="30"/>',
  school: '<rect x="10" y="40" width="80" height="50"/><rect x="30" y="20" width="40" height="20"/>',
  person: '<path d="M20 70c0-16 13-28 30-28s30 12 30 28"/><circle cx="50" cy="30" r="14"/>',
};

export const DEFAULT_COVERAGE = {
  eyebrow: 'Baromètre des aides et subventions en France',
  title: 'Une couverture nationale exhaustive',
  text: "Survolez un département pour découvrir le nombre de dispositifs disponibles — nos consultants veillent sur l'ensemble du territoire national, y compris les DROM-COM.",
  cards: [
    { value: '19 000', suffix: '+', text: 'dispositifs référencés\nà l’échelle nationale' },
    { value: '100', suffix: '%', text: 'du territoire couvert\nDROM-COM inclus' },
    { value: '~1 500', suffix: '', text: 'sources de financements privés\nfondations & fonds de dotation' },
  ],
  hqLabel: 'Moyenne nationale',
  hqValue: '3 000',
  hqText: 'dispositifs en moyenne\npar département',
  // Département mis en avant sur la carte (ex. 'd-73') — vide : aucun.
  hqRegion: '',
  regions: [
    { id: 'd-01', name: "Ain (01)", count: '' },
    { id: 'd-02', name: "Aisne (02)", count: '' },
    { id: 'd-03', name: "Allier (03)", count: '' },
    { id: 'd-04', name: "Alpes-de-Haute-Provence (04)", count: '' },
    { id: 'd-05', name: "Hautes-Alpes (05)", count: '' },
    { id: 'd-06', name: "Alpes-Maritimes (06)", count: '' },
    { id: 'd-07', name: "Ardèche (07)", count: '' },
    { id: 'd-08', name: "Ardennes (08)", count: '' },
    { id: 'd-09', name: "Ariège (09)", count: '' },
    { id: 'd-10', name: "Aube (10)", count: '' },
    { id: 'd-11', name: "Aude (11)", count: '' },
    { id: 'd-12', name: "Aveyron (12)", count: '' },
    { id: 'd-13', name: "Bouches-du-Rhône (13)", count: '' },
    { id: 'd-14', name: "Calvados (14)", count: '' },
    { id: 'd-15', name: "Cantal (15)", count: '' },
    { id: 'd-16', name: "Charente (16)", count: '' },
    { id: 'd-17', name: "Charente-Maritime (17)", count: '' },
    { id: 'd-18', name: "Cher (18)", count: '' },
    { id: 'd-19', name: "Corrèze (19)", count: '' },
    { id: 'd-21', name: "Côte-d'Or (21)", count: '' },
    { id: 'd-22', name: "Côtes-d'Armor (22)", count: '' },
    { id: 'd-23', name: "Creuse (23)", count: '' },
    { id: 'd-24', name: "Dordogne (24)", count: '' },
    { id: 'd-25', name: "Doubs (25)", count: '' },
    { id: 'd-26', name: "Drôme (26)", count: '' },
    { id: 'd-27', name: "Eure (27)", count: '' },
    { id: 'd-28', name: "Eure-et-Loir (28)", count: '' },
    { id: 'd-29', name: "Finistère (29)", count: '' },
    { id: 'd-2A', name: "Corse-du-Sud (2A)", count: '' },
    { id: 'd-2B', name: "Haute-Corse (2B)", count: '' },
    { id: 'd-30', name: "Gard (30)", count: '' },
    { id: 'd-31', name: "Haute-Garonne (31)", count: '' },
    { id: 'd-32', name: "Gers (32)", count: '' },
    { id: 'd-33', name: "Gironde (33)", count: '' },
    { id: 'd-34', name: "Hérault (34)", count: '' },
    { id: 'd-35', name: "Ille-et-Vilaine (35)", count: '' },
    { id: 'd-36', name: "Indre (36)", count: '' },
    { id: 'd-37', name: "Indre-et-Loire (37)", count: '' },
    { id: 'd-38', name: "Isère (38)", count: '' },
    { id: 'd-39', name: "Jura (39)", count: '' },
    { id: 'd-40', name: "Landes (40)", count: '' },
    { id: 'd-41', name: "Loir-et-Cher (41)", count: '' },
    { id: 'd-42', name: "Loire (42)", count: '' },
    { id: 'd-43', name: "Haute-Loire (43)", count: '' },
    { id: 'd-44', name: "Loire-Atlantique (44)", count: '' },
    { id: 'd-45', name: "Loiret (45)", count: '' },
    { id: 'd-46', name: "Lot (46)", count: '' },
    { id: 'd-47', name: "Lot-et-Garonne (47)", count: '' },
    { id: 'd-48', name: "Lozère (48)", count: '' },
    { id: 'd-49', name: "Maine-et-Loire (49)", count: '' },
    { id: 'd-50', name: "Manche (50)", count: '' },
    { id: 'd-51', name: "Marne (51)", count: '' },
    { id: 'd-52', name: "Haute-Marne (52)", count: '' },
    { id: 'd-53', name: "Mayenne (53)", count: '' },
    { id: 'd-54', name: "Meurthe-et-Moselle (54)", count: '' },
    { id: 'd-55', name: "Meuse (55)", count: '' },
    { id: 'd-56', name: "Morbihan (56)", count: '' },
    { id: 'd-57', name: "Moselle (57)", count: '' },
    { id: 'd-58', name: "Nièvre (58)", count: '' },
    { id: 'd-59', name: "Nord (59)", count: '' },
    { id: 'd-60', name: "Oise (60)", count: '' },
    { id: 'd-61', name: "Orne (61)", count: '' },
    { id: 'd-62', name: "Pas-de-Calais (62)", count: '' },
    { id: 'd-63', name: "Puy-de-Dôme (63)", count: '' },
    { id: 'd-64', name: "Pyrénées-Atlantiques (64)", count: '' },
    { id: 'd-65', name: "Hautes-Pyrénées (65)", count: '' },
    { id: 'd-66', name: "Pyrénées-Orientales (66)", count: '' },
    { id: 'd-67', name: "Bas-Rhin (67)", count: '' },
    { id: 'd-68', name: "Haut-Rhin (68)", count: '' },
    { id: 'd-69', name: "Rhône (69)", count: '' },
    { id: 'd-70', name: "Haute-Saône (70)", count: '' },
    { id: 'd-71', name: "Saône-et-Loire (71)", count: '' },
    { id: 'd-72', name: "Sarthe (72)", count: '' },
    { id: 'd-73', name: "Savoie (73)", count: '' },
    { id: 'd-74', name: "Haute-Savoie (74)", count: '' },
    { id: 'd-75', name: "Paris (75)", count: '' },
    { id: 'd-76', name: "Seine-Maritime (76)", count: '' },
    { id: 'd-77', name: "Seine-et-Marne (77)", count: '' },
    { id: 'd-78', name: "Yvelines (78)", count: '' },
    { id: 'd-79', name: "Deux-Sèvres (79)", count: '' },
    { id: 'd-80', name: "Somme (80)", count: '' },
    { id: 'd-81', name: "Tarn (81)", count: '' },
    { id: 'd-82', name: "Tarn-et-Garonne (82)", count: '' },
    { id: 'd-83', name: "Var (83)", count: '' },
    { id: 'd-84', name: "Vaucluse (84)", count: '' },
    { id: 'd-85', name: "Vendée (85)", count: '' },
    { id: 'd-86', name: "Vienne (86)", count: '' },
    { id: 'd-87', name: "Haute-Vienne (87)", count: '' },
    { id: 'd-88', name: "Vosges (88)", count: '' },
    { id: 'd-89', name: "Yonne (89)", count: '' },
    { id: 'd-90', name: "Territoire de Belfort (90)", count: '' },
    { id: 'd-91', name: "Essonne (91)", count: '' },
    { id: 'd-92', name: "Hauts-de-Seine (92)", count: '' },
    { id: 'd-93', name: "Seine-Saint-Denis (93)", count: '' },
    { id: 'd-94', name: "Val-de-Marne (94)", count: '' },
    { id: 'd-95', name: "Val-d'Oise (95)", count: '' },
    { id: 'd-971', name: "Guadeloupe (971)", count: '' },
    { id: 'd-972', name: "Martinique (972)", count: '' },
    { id: 'd-973', name: "Guyane (973)", count: '' },
    { id: 'd-974', name: "La Réunion (974)", count: '' },
    { id: 'd-976', name: "Mayotte (976)", count: '' },
  ],
};

export const DEFAULT_CONTENT = {
  cta: {
    title: 'Vous souhaitez mieux comprendre les aides possibles pour votre projet ?',
    text: 'Contactez-nous pour un échange personnalisé sur vos besoins en financement.',
    label: 'Contactez-nous →',
  },
  pages: {
    'finances-et-territoires': {
      title: 'Qui sommes-nous ?',
      lead: "Finances & Territoires est une filiale du Groupe BPCE, experte du financement public et privé des projets d'investissement des territoires depuis 13 ans.",
      stats: [
        { value: '1,2 Md€', label: 'mobilisés pour nos clients' },
        { value: '18 600', label: 'dispositifs référencés' },
        { value: '13 ans', label: "d'expertise territoriale" },
      ],
      features: [
        { title: 'Engagement humain', text: "Un accompagnement sur mesure avec un consultant dédié, à l'écoute de vos besoins." },
        { title: 'Impact et résultats', text: 'La concrétisation de vos projets dans une approche responsable et durable.' },
        { title: 'Excellence et fiabilité', text: 'Une veille rigoureuse et une méthodologie éprouvée, au service de la qualité.' },
      ],
    },
    'les-reussites-de-nos-clients': {
      title: 'Réussites',
      headline: 'Ils nous ont fait confiance',
      eyebrow: 'Réussites clients',
      bannerImage: 'images/handshake-reunion.webp',
      lead: 'Des résultats concrets, obtenus grâce à notre expertise et notre engagement aux côtés de chaque client.',
      sectionEyebrow: 'Réussites',
      sectionTitle: 'Des projets financés, des territoires transformés',
      counterValue: '1,2 Md€',
      counterLabel: 'obtenus pour les projets de nos clients',
      cases: [
        { badge: 'Collectivité — Île-de-France', title: 'Rénovation énergétique de groupes scolaires', text: 'Commune de 25 000 hab. accompagnée 3 ans. 6 dossiers montés avec succès sur son programme de rénovation.', amount: '2,5 M€', caption: 'mobilisés — 6 montages gagnants sur 3 ans', href: 'collectivites-epci/', color: 'violet' },
        { badge: 'Collectivité — Île-de-France', title: 'Gymnase, îlots de fraîcheur & espace culturel', text: "Commune de 11 000 hab. — 4 ans d'accompagnement. 20 dossiers sur projets variés.", amount: '2,8 M€', caption: 'mobilisés — 20 montages gagnants sur 4 ans', href: 'collectivites-epci/', color: 'indigo' },
        { badge: 'Collectivité — PACA', title: "Restauration d'une église & groupe scolaire", text: 'Commune de 2 000 hab. — 3 ans. Restauration du patrimoine local et rénovation du groupe scolaire.', amount: '2,2 M€', caption: 'mobilisés — 6 montages gagnants sur 3 ans', href: 'collectivites-epci/', color: 'turquoise' },
        { badge: 'Association sociale — Bourgogne-Franche-Comté', title: 'Friche industrielle & récupération de chaleur fatale', text: "Accompagnée 1 an sur la reconversion d'une friche et un dispositif de chaleur fatale.", amount: '555 000 €', caption: 'mobilisés — 5 montages gagnants en 1 an', href: 'structures-medico-sociales/', color: 'prune' },
        { badge: 'Association médico-sociale — Nouvelle-Aquitaine', title: 'Résidence intergénérationnelle', text: "Accompagnée 2 ans dans la structuration financière d'un projet de résidence intergénérationnelle innovante.", amount: '900 000 €', caption: 'mobilisés — 6 montages gagnants sur 2 ans', href: 'structures-medico-sociales/', color: 'magenta' },
        { badge: 'Bailleur social — Île-de-France', title: 'Projet de friche', text: "Bailleur social accompagné 1 an pour le financement d'une ambitieuse opération de reconversion de friche.", amount: '2 M€', caption: 'mobilisés — 1 montage gagnant en 1 an', href: 'logement-social/', color: 'violet' },
      ],
      cta: { title: 'Votre projet peut être notre prochaine réussite', text: 'Échanges gratuits et sans engagement. Nos experts analysent votre situation.', label: '→ Nous contacter' },
      testimonialsEyebrow: 'Témoignages', testimonials: [],
      stats: [],
    },
    contact: {
      title: 'Contact',
      lead: 'Un projet à financer ? Parlons-en. Décrivez-nous votre besoin, notre équipe vous recontacte pour un premier échange.',
      email: 'A-REMPLACER@exemple.fr',
      eyebrow: 'Contact',
      headline: 'Contactez-nous',
      image: 'images/contact-hero.jpg',
      formTitle: 'Parlons de vos projets',
      formText: 'Remplissez ce formulaire pour nous présenter votre structure et vos besoins. Nous vous recontacterons sous 48h ouvrées.',
      profiles: ['Collectivité & EPCI', 'Santé (non lucratif)', 'Médico-Social & Social', 'Entreprise Publique Locale (EPL)', 'Bailleur social', 'SDIS & Service de secours', 'Entreprise privée', 'Autre'],
      subjects: ["Détection d'opportunités — Veille continue", "Note d'opportunité — étude de faisabilité", 'Montage de dossiers de subvention', 'Pilotage et gestion des aides obtenues', 'Fonds de dotation & mécénat', 'Formation', 'Autre demande'],
      privacy: "En soumettant ce formulaire, vous acceptez que vos données soient utilisées pour vous recontacter dans le cadre de votre demande. Conformément au RGPD, vous disposez d'un droit d'accès, de rectification et de suppression de vos données en contactant [info@finances-territoires.fr](mailto:info@finances-territoires.fr).",
      submitLabel: 'Envoyer ma demande →',
      coordsTitle: 'Coordonnées',
      faqTitle: 'Questions fréquentes',
      faq: [
        { title: 'Le premier échange est-il gratuit ?', text: 'Oui, tous nos échanges exploratoires sont gratuits et sans engagement. Nous vous orientons avant toute mission.' },
        { title: "Quelle est votre zone d'intervention ?", text: 'Tout le territoire national, y compris les DROM-COM. Notre équipe peut intervenir sur place ou à distance.' },
        { title: 'Combien de temps dure une première étude ?', text: "Une Note d'opportunité s'inscrit sur une échéance courte, généralement de quelques semaines selon la complexité du projet, après l'échange initial. Pour une Veille continue, la mise en route est rapide." },
      ],
    },
    guide: {
      title: 'Guide',
      lead: 'Comprendre, anticiper et agir face aux évolutions du financement.',
    },
    evenements: {
      title: 'Événements',
      lead: 'Webinaires, rencontres et temps forts autour du financement des projets territoriaux.',
      emptyTitle: 'Aucun événement programmé pour le moment',
      emptyText: 'Revenez bientôt ou [contactez-nous](contact/) pour être informé des prochaines dates.',
    },
    entreprise: {
      title: 'Entreprise',
      eyebrow: 'Engagées pour un territoire durable',
      headline: 'Activez des leviers de financement et de partenariat pour vos projets à impact',
      lead: "Qu'il s'agisse de PME, d'ETI ou de grandes entreprises, de plus en plus d'acteurs économiques s'engagent sur leur territoire : transition écologique, innovation sociale, revitalisation des centres-bourgs, mécénat ou développement de projets collaboratifs. Ces initiatives peuvent bénéficier de financements publics, de soutiens privés, ou s'inscrire dans des partenariats stratégiques avec les collectivités.",
      ctaLabel: 'Contactez-nous →',
      sections: [
        { type: 'list', title: 'Vos enjeux', items: [
          'Identifier les aides et dispositifs mobilisables pour vos projets à visée sociale ou environnementale',
          'Structurer des collaborations efficaces avec le secteur public',
          'Valoriser votre impact RSE et territorial auprès de vos parties prenantes',
        ] },
        { type: 'blocks', title: 'Ce que nous vous proposons', blocks: [
          { title: 'Identification des dispositifs publics et privés adaptés', text: "Nous analysons vos projets pour repérer les aides disponibles : subventions à l'innovation ou à la transition énergétique, dispositifs territoriaux, soutien à l'investissement, mécénat, fonds européens…" },
          { title: 'Structuration de projets en co-développement avec le public', text: 'Nous vous accompagnons dans la construction de projets conjoints avec les collectivités (bailleurs sociaux, EPL, établissements de santé…), en intégrant les enjeux réglementaires, financiers et opérationnels.' },
          { title: 'Déploiement de démarches RSE territorialisées', text: 'Nous vous aidons à traduire vos engagements RSE en projets concrets et visibles, à identifier les bons leviers de financement, et à communiquer efficacement votre impact auprès de vos partenaires institutionnels, clients ou investisseurs.' },
          { title: "Mobilisation du mécénat et des clubs d'entreprises", text: "Nous accompagnons les entreprises désireuses de s'impliquer localement dans des initiatives d'intérêt général : constitution de clubs de mécènes, mécénat de compétence ou en nature, partenariats avec des structures non lucratives locales." },
        ] },
        { type: 'list', title: 'Ce que vous y gagnez', items: [
          'Une stratégie claire pour accéder à des aides souvent méconnues',
          'Des projets structurés en cohérence avec vos valeurs et votre stratégie RSE',
          'Une reconnaissance accrue auprès des acteurs publics et de vos partenaires économiques',
        ] },
      ],
      cta: {
        title: 'Vous développez un projet stratégique à fort impact territorial ?',
        text: 'Contactez-nous pour concevoir une solution de financement alignée sur vos ambitions économiques et sociales.',
        label: 'Contactez-nous →',
      },
    },
    'secteurs-dactivite': {
      title: "Secteurs d'activité",
      lead: "Une expertise territoriale et sectorielle : nous adaptons notre accompagnement aux enjeux propres à chaque type de structure.",
    },
    'mentions-legales': { title: 'Mentions réglementaires', lead: '', body: LEGAL_PLACEHOLDER },
    'donnees-personnelles': { title: 'Données personnelles', lead: '', body: LEGAL_PLACEHOLDER },
    cookies: { title: 'Gestion des cookies', lead: '', body: LEGAL_PLACEHOLDER },
    'vigilance-fraude': { title: 'Vigilance fraude', lead: '', body: LEGAL_PLACEHOLDER },
    accessibilite: { title: 'Déclaration d’accessibilité', lead: '', body: LEGAL_PLACEHOLDER },
  },
};

// Contenu d'une page de base : valeurs par défaut du gabarit, écrasées par
// data/pages.json (fusion champ par champ, un champ absent garde sa valeur).
export function pageContent(slug, content) {
  return { ...(DEFAULT_CONTENT.pages[slug] || {}), ...((content?.pages || {})[slug] || {}) };
}

export function navMenuItems(items, base) {
  return items.map(item => {
    if (item.children) {
      const labelInner = item.href
        ? `<a href="${base}${item.href}">${escapeHtml(item.label)}</a>`
        : `<span class="nav-menu-item__text">${escapeHtml(item.label)}</span>`;
      return `<div class="nav-menu-item">
          <span class="nav-menu-item__label">${labelInner}<button type="button" class="nav-menu-item__arrow" aria-label="Afficher le sous-menu">›</button></span>
          <div class="nav-submenu">
            ${item.children.map(c => `<a href="${base}${c.href}">${escapeHtml(c.label)}</a>`).join('\n            ')}
          </div>
        </div>`;
    }
    return `<a href="${base}${item.href}" class="nav-menu-item__leaf">${escapeHtml(item.label)}</a>`;
  }).join('\n        ');
}

export function navDropdown(triggerLabel, items, base) {
  return `
    <div class="nav-dropdown">
      <button class="nav-dropdown__trigger" type="button" aria-expanded="false">${triggerLabel}</button>
      <div class="nav-dropdown__panel">
        <div class="nav-dropdown__panel-inner">
        ${navMenuItems(items, base)}
        </div>
      </div>
    </div>`;
}

function slugFromHref(href) {
  return href ? href.replace(/\/$/, '') : null;
}

// Filtre un menu (1 ou 2 niveaux) selon le champ `hidden` des pages
// correspondantes. Un groupe sans enfant visible disparaît ; si seul le lien
// du déclencheur d'un groupe est masqué, le groupe devient un simple libellé
// (ses enfants visibles restent accessibles). Un lien vers une page externe
// ou non gérée ici est toujours conservé.
function filterMenu(menu, pages) {
  const hidden = new Set((pages || []).filter(p => p.hidden).map(p => p.slug));
  return (menu || [])
    .map(item => {
      if (item.children && item.children.length) {
        const children = item.children.filter(c => !hidden.has(slugFromHref(c.href)));
        if (!children.length) return null;
        if (item.href && hidden.has(slugFromHref(item.href))) {
          return { label: item.label, children };
        }
        return { ...item, children };
      }
      if (!item.href || hidden.has(slugFromHref(item.href))) return null;
      return { label: item.label, href: item.href };
    })
    .filter(Boolean);
}

export function header(pages, base = '../', navigation) {
  const h = { ...DEFAULT_NAVIGATION.header, ...(navigation?.header || {}) };
  const homeHref = base || './';
  return `<header class="site-header">
  <div class="container site-header__inner">
  <a class="brand brand--logo" href="${homeHref}"><img src="${base}images/logo-bpce-ft-header.png" alt="BPCE Finances &amp; Territoires" width="164" height="36"></a>
  <button type="button" class="nav-toggle" aria-label="Ouvrir le menu" aria-expanded="false"><span></span><span></span><span></span></button>
  <nav class="main-nav">${navDropdown(escapeHtml(h.expertisesLabel), filterMenu(h.expertisesMenu, pages), base)}
    <a href="${base}${h.reussitesHref}">${escapeHtml(h.reussitesLabel)}</a>${navDropdown(escapeHtml(h.aboutLabel), filterMenu(h.aboutMenu, pages), base)}
    <a class="btn-nav-cta btn-nav-cta--mobile" href="${base}${h.ctaHref}">${escapeHtml(h.ctaLabel)}</a>
  </nav>
  <a class="btn-nav-cta" href="${base}${h.ctaHref}">${escapeHtml(h.ctaLabel)}</a>
  </div>
</header>`;
}

export function footer(pages, base = '../', navigation) {
  const f = { ...DEFAULT_NAVIGATION.footer, ...(navigation?.footer || {}) };
  const hiddenSlugs = new Set((pages || []).filter(x => x.hidden).map(x => x.slug));
  const columns = (f.columns || []).map(col => ({
    ...col,
    links: (col.links || []).filter(l => !hiddenSlugs.has(slugFromHref(l.href))),
  }));
  const lastCol = columns.length - 1;
  const hasContact = f.phone || f.email || f.address;
  const telHref = String(f.phone || '').replace(/[^\d+]/g, '');
  const social = [
    f.linkedin ? `<a class="footer-social" href="${escapeHtml(f.linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4v11H3zm7 0h3.8v1.6h.05c.53-1 1.84-2.05 3.78-2.05 4.04 0 4.79 2.66 4.79 6.12v5.33h-4v-4.73c0-1.13-.02-2.58-1.57-2.58-1.58 0-1.82 1.23-1.82 2.5v4.81H10z"/></svg></a>` : '',
    f.youtube ? `<a class="footer-social" href="${escapeHtml(f.youtube)}" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg></a>` : '',
  ].filter(Boolean).join('');
  const contactCard = hasContact ? `<div class="footer-contact">
        ${f.phone ? `<a href="tel:${telHref}">${escapeHtml(f.phone)}</a>` : ''}
        ${f.email ? `<a href="mailto:${escapeHtml(f.email)}">${escapeHtml(f.email)}</a>` : ''}
        ${f.address ? `<p>${escapeHtml(f.address).replace(/\r?\n/g, '<br>')}</p>` : ''}
      </div>` : '';
  return `<footer class="site-footer">
  <div class="container footer-top">
    <div class="footer-about">
      <div class="footer-brand">${escapeHtml(f.brand)}</div>
      ${f.tagline ? `<div class="footer-tagline">${footerTagline(f.tagline)}</div>` : ''}
      <p>${richText(f.text, base)}</p>
      ${f.badgeLogo
        ? `<span class="footer-subsidiary footer-subsidiary--logo">${f.badgeLabel ? `<span class="footer-subsidiary__label">${escapeHtml(f.badgeLabel)}</span>` : ''}<img src="${base}${escapeHtml(f.badgeLogo)}" alt="${escapeHtml(f.badgeLogoAlt || f.badge || 'Groupe BPCE')}"></span>`
        : (f.badge ? `<span class="footer-subsidiary">${escapeHtml(f.badge)}</span>` : '')}
      ${social ? `<div class="footer-socials">${social}</div>` : ''}
    </div>
    ${columns.map((col, ci) => `<div class="footer-col">
      <h4>${escapeHtml(col.title)}</h4>
      <ul>
        ${col.links.map(l => `<li><a href="${base}${l.href}">${escapeHtml(l.label)}</a></li>`).join('\n        ')}
      </ul>
      ${ci === lastCol ? contactCard : ''}
    </div>`).join('\n    ')}
    ${columns.length ? '' : contactCard}
  </div>
  <div class="footer-bottom container">
    <div class="footer-copy">${escapeHtml(f.bottom)}</div>
    ${(f.legal || []).filter(l => l.label).length ? `<nav class="footer-legal" aria-label="Liens légaux">
      ${(f.legal || []).filter(l => l.label).map(l => /^https?:/.test(l.href || '') ? `<a href="${escapeHtml(l.href)}" target="_blank" rel="noopener">${escapeHtml(l.label)}</a>` : `<a href="${base}${escapeHtml(l.href || '')}">${escapeHtml(l.label)}</a>`).join('\n      ')}
    </nav>` : ''}
  </div>
</footer>`;
}

// Bandeau photo des pages internes (maquette « .ph ») : photo assombrie,
// dégradé violet à gauche, pastille, H1 et chapô. Précédé du fil d'Ariane.
export function photoHero(p, { eyebrow, title, lead, image, color } = {}) {
  const variant = HERO_COLORS.includes(color) ? ` ph--${color}` : '';
  return `<div class="ph${variant}">
  ${image ? `<div class="ph-img"><img src="../${escapeHtml(image)}" alt="" onerror="this.parentElement.remove()"></div>` : ''}
  <div class="ph-over"></div>
  <div class="ph-content container">
    ${eyebrow ? `<div class="ph-pill"><em>★</em> ${escapeHtml(eyebrow)}</div>` : ''}
    <h1>${escapeHtml(title)}</h1>
    ${lead ? `<p>${richText(lead)}</p>` : ''}
  </div>
</div>`;
}

export function breadcrumb(p) {
  const section = SECTIONS[p.section];
  const parts = [`<a href="../">Accueil</a>`];
  if (section.label && !p.isHub) {
    if (section.hub) parts.push(`<a href="${section.hub}">${section.label}</a>`);
    else parts.push(`<span>${section.label}</span>`);
  }
  parts.push(`<span class="current">${escapeHtml(p.title)}</span>`);
  return `<div class="bc-bar"><nav class="breadcrumb container" aria-label="Fil d'Ariane">${parts.join(' <span class="bc-sep">›</span> ')}</nav></div>`;
}

export function ctaBand(content, base = '../') {
  const c = { ...DEFAULT_CONTENT.cta, ...(content?.cta || {}) };
  return `
  <section>
    <div class="cta-band">
      <div>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${richText(c.text, base)}</p>
      </div>
      <a class="btn-cta-pill" href="${base}contact/">${escapeHtml(c.label)}</a>
    </div>
  </section>`;
}

export function featureList(features) {
  if (!features || !features.length) return '';
  return `
  <div class="feature-list">
    ${features.map((f, i) => `<div class="feature-list__item">
      <span class="feature-list__bullet">${i + 1}</span>
      <h3>${escapeHtml(f.title)}</h3>
      <p>${richText(f.text)}</p>
    </div>`).join('\n    ')}
  </div>`;
}

export function relatedGrid(p, pages, { excludeHub = false } = {}) {
  let siblings = pages.filter(x => x.section === p.section && x.slug !== p.slug && !x.hidden);
  if (excludeHub) siblings = siblings.filter(x => !x.isHub);
  if (!siblings.length) return '';
  return `
  <div class="container">
    <h2 class="section-title" style="text-align:left;">${SECTIONS[p.section].label}</h2>
    <div class="related-grid">
      ${siblings.map(x => `<a class="related-card" href="../${x.slug}/">${escapeHtml(x.title)}</a>`).join('\n      ')}
    </div>
  </div>`;
}

// --- Rendu par type de page ---

export function pageBanner(p) {
  if (!p.image) return '';
  return `
  <div class="page-banner"><img src="../${escapeHtml(p.image)}" alt="" loading="lazy" onerror="this.parentElement.remove()"></div>`;
}

// --- Blocs des pages internes (maquette validée) ---
// Une page porte `blocks` : une liste de blocs typés, rendus dans l'ordre, fonds
// blanc / clair en alternance. Les listes s'écrivent une ligne par élément.

export const HERO_COLORS = ['violet', 'magenta', 'turquoise', 'prune', 'indigo', 'rouge', 'bleu'];

// Fond du bandeau d'accueil (mosaïque) : teintes violettes de la charte.
// « fonce » est la teinte d'origine ; les autres sont proposées à la demande
// de Pierre-Antoine (« un autre violet de la charte »).
export const HOME_HERO_COLORS = {
  fonce: ['Violet foncé (actuel)', '63,19,86'],
  violet: ['Violet de la charte (#581D74)', '88,29,116'],
};
// (Prune et indigo écartés : le titre turquoise y devient illisible.)

export const BLOCK_COLORS = {
  violet: '#581D74', magenta: '#B34A8C', turquoise: '#01A193', prune: '#8A5599',
  indigo: '#55579E', bleu: '#00749D', rouge: '#DB4B4B', vert: '#8AB973', mauve: '#9176B4',
};

export const BLOCK_ICONS = {
  recherche: '<circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="22" y2="22"/>',
  crayon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  activite: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  valide: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  alerte: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  graphique: '<path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/>',
  maison: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  logement: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  equipe: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  personne: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  bouclier: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  batiment: '<rect x="3" y="10" width="18" height="12"/><rect x="8" y="4" width="8" height="6"/>',
  sante: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/><line x1="12" y1="10" x2="12" y2="16"/><line x1="9" y1="13" x2="15" y2="13"/>',
  tableau: '<rect x="3" y="6" width="18" height="15" rx="1"/><line x1="3" y1="11" x2="21" y2="11"/><line x1="10" y1="6" x2="10" y2="21"/>',
  secours: '<rect x="3" y="12" width="18" height="9" rx="2"/><rect x="3" y="8" width="12" height="4"/><circle cx="7" cy="21" r="2"/><circle cx="17" cy="21" r="2"/>',
  entreprise: '<rect x="7" y="3" width="10" height="18"/><rect x="2" y="8" width="5" height="13"/><rect x="17" y="8" width="5" height="13"/>',
  document: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  formation: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  coeur: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>',
  etoile: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
};

// Typographie française : espace insécable avant ? ! : ; » (évite un « ? » seul en fin de titre).
const frTitle = s => escapeHtml(s).replace(/ ([?!:;»])/g, '&nbsp;$1');
const isHidden = x => x && (x.hidden === true || x.hidden === 'oui');
const blockColor = name => BLOCK_COLORS[name] || BLOCK_COLORS.violet;
const colorVar = name => `--c:${blockColor(name)}`;
const lines = v => (Array.isArray(v) ? v : String(v ?? '').split('\n')).map(s => String(s).trim()).filter(Boolean);
const blockHref = h => (/^(https?:|mailto:|tel:|#|\/)/.test(h || '') ? h : `../${h || ''}`);
const iconSvg = name => (BLOCK_ICONS[name] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${BLOCK_ICONS[name]}</svg>` : '');

function paragraphs(text) {
  return String(text ?? '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean)
    .map(s => `<p class="mk-p">${richText(s)}</p>`).join('\n      ');
}

function blockHeader(b) {
  if (!b.eyebrow && !b.title && !b.subtitle) return '';
  return `<div class="mk-sh">
      ${b.eyebrow ? `<span class="section-eyebrow">${escapeHtml(b.eyebrow)}</span>` : ''}
      ${b.title ? `<h2 class="mk-sh-title">${frTitle(b.title)}</h2>` : ''}
      ${b.subtitle ? `<p class="mk-sh-sub">${richText(b.subtitle)}</p>` : ''}
    </div>`;
}

function arrowList(items, color) {
  const li = lines(items);
  return li.length ? `<ul class="mk-arrows"${color ? ` style="${colorVar(color)}"` : ''}>${li.map(i => `<li>${richText(i)}</li>`).join('')}</ul>` : '';
}

function renderPanel(pn) {
  if (pn.kind === 'liste') {
    return `<div class="mk-box">
        ${pn.title ? `<div class="mk-box__label">${escapeHtml(pn.title)}</div>` : ''}
        <ul class="mk-checks">${lines(pn.items).map(i => `<li>${richText(i)}</li>`).join('')}</ul>
      </div>`;
  }
  if (pn.kind === 'comparatif') {
    const col = (t, it) => `<div class="mk-compare__col"><h4>${escapeHtml(t || '')}</h4><ul>${lines(it).map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul></div>`;
    return `<div class="mk-compare">
        ${pn.title ? `<div class="mk-compare__title">${escapeHtml(pn.title)}</div>` : ''}
        <div class="mk-compare__cols">${col(pn.colA, pn.items)}${col(pn.colB, pn.items2)}</div>
      </div>`;
  }
  return `<div class="mk-offer" style="${colorVar(pn.color)}">
        <div class="mk-offer__head">
          ${pn.tag ? `<div class="mk-offer__tag">${escapeHtml(pn.tag)}</div>` : ''}
          ${pn.title ? `<div class="mk-offer__title">${escapeHtml(pn.title)}</div>` : ''}
          ${pn.statValue ? `<div class="mk-offer__stat"><div class="mk-offer__value">${escapeHtml(pn.statValue)}${pn.statSuffix ? `<small>${escapeHtml(pn.statSuffix)}</small>` : ''}</div>${pn.statLabel ? `<div class="mk-offer__label">${escapeHtml(pn.statLabel)}</div>` : ''}</div>` : ''}
        </div>
        ${lines(pn.items).length || pn.linkLabel ? `<div class="mk-offer__body">
          ${arrowList(pn.items, pn.color)}
          ${pn.linkLabel ? `<a class="mk-offer__link" href="${escapeHtml(blockHref(pn.linkHref || 'contact/'))}">${escapeHtml(pn.linkLabel)}</a>` : ''}
        </div>` : ''}
      </div>`;
}

const BLOCK_RENDERERS = {
  intro: b => `<div class="mk-cols">
    <div>
      ${lines(b.tags).length ? `<div class="mk-tags">${lines(b.tags).map(t => `<span class="mk-tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      ${b.eyebrow ? `<span class="section-eyebrow">${escapeHtml(b.eyebrow)}</span>` : ''}
      ${b.title ? `<h2 class="mk-h2">${frTitle(b.title)}</h2>` : ''}
      ${paragraphs(b.text)}
      ${b.buttonLabel ? `<a class="btn-ap" href="${escapeHtml(blockHref(b.buttonHref || 'contact/'))}">${escapeHtml(b.buttonLabel)}</a>` : ''}
      ${b.noteText || b.noteLabel ? `<div class="mk-note">
        ${b.noteLabel ? `<div class="mk-note__label">${escapeHtml(b.noteLabel)}</div>` : ''}
        ${b.noteText ? `<p>${richText(b.noteText)}</p>` : ''}
        ${b.noteLinkLabel ? `<a href="${escapeHtml(blockHref(b.noteLinkHref))}">${escapeHtml(b.noteLinkLabel)}</a>` : ''}
      </div>` : ''}
    </div>
    <div class="mk-stack">
      ${(b.panels || []).filter(pn => pn.title || pn.tag || lines(pn.items).length).map(renderPanel).join('\n      ')}
    </div>
  </div>`,

  steps: b => `${blockHeader(b)}
    <div class="mk-steps">
      ${(b.items || []).filter(s => s.title || s.text).map((s, i) => `<div class="mk-step">
        <div class="mk-step__n">${i + 1}</div>
        <div class="mk-step__b">
          ${s.tag ? `<span class="mk-step__tag">${escapeHtml(s.tag)}</span>` : ''}
          <h3 class="mk-step__title">${escapeHtml(s.title)}</h3>
          <p class="mk-step__text">${richText(s.text)}</p>
        </div>
      </div>`).join('\n      ')}
    </div>`,

  cards: b => {
    const items = (b.items || []).filter(it => it.title || it.text);
    const cols = ['2', '3', '4'].includes(String(b.columns)) ? String(b.columns) : (items.length % 3 === 0 && items.length > 2 ? '3' : '2');
    return `${blockHeader(b)}
    <div class="mk-grid mk-grid--${cols}">
      ${items.map((it, i) => {
        const color = it.color || b.color;
        const tag = it.href ? 'a' : 'div';
        const cls = b.style === 'secteur' ? 'mk-card mk-card--sector' : b.style === 'numero' ? 'mk-card mk-card--topline' : 'mk-card';
        return `<${tag} class="${cls}" style="${colorVar(color)}"${it.href ? ` href="${escapeHtml(blockHref(it.href))}"` : ''}>
        ${b.style === 'secteur' ? '<div class="mk-card__bar"></div>' : ''}
        ${b.style === 'numero' ? `<div class="mk-card__num">${String(i + 1).padStart(2, '0')}</div>` : (it.icon && BLOCK_ICONS[it.icon] ? `<div class="mk-card__ico">${iconSvg(it.icon)}</div>` : '')}
        <h3 class="mk-card__title">${escapeHtml(it.title)}</h3>
        ${it.text ? `<p class="mk-card__text">${richText(it.text)}</p>` : ''}
        ${arrowList(it.list, color)}
        ${it.href ? `<span class="mk-card__link">${escapeHtml(it.linkLabel || 'En savoir plus →')}</span>` : ''}
      </${tag}>`;
      }).join('\n      ')}
    </div>`;
  },

  stats: b => `${blockHeader(b)}
    <div class="mk-stats${(b.items || []).filter(x => x.value || x.label).length === 2 ? ' mk-stats--2' : ''}">
      ${(b.items || []).filter(s => s.value || s.label).map(s => `<div class="mk-stat" style="${colorVar(s.color)}">
        <div class="mk-stat__val">${escapeHtml(s.value)}${s.suffix ? `<small>${escapeHtml(s.suffix)}</small>` : ''}</div>
        ${s.label ? `<div class="mk-stat__lab">${escapeHtml(s.label)}</div>` : ''}
        ${s.text ? `<div class="mk-stat__desc">${escapeHtml(s.text)}</div>` : ''}
      </div>`).join('\n      ')}
    </div>
    ${b.footnote ? `<p class="mk-footnote">${richText(b.footnote)}</p>` : ''}`,

  testimonial: b => {
    const initials = String(b.name || '').split(/\s+/).filter(w => /^[A-Za-zÀ-ÿ]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('');
    return `${blockHeader(b)}
    <figure class="mk-testimonial">
      <blockquote>${richText(b.quote)}</blockquote>
      ${b.name || b.role ? `<figcaption class="mk-testimonial__who">
        ${initials ? `<div class="mk-testimonial__avatar">${escapeHtml(initials)}</div>` : ''}
        <div>${b.name ? `<div class="mk-testimonial__name">${escapeHtml(b.name)}</div>` : ''}${b.role ? `<div class="mk-testimonial__role">${escapeHtml(b.role)}</div>` : ''}</div>
      </figcaption>` : ''}
    </figure>`;
  },

  faq: b => `${blockHeader(b)}
    <div class="mk-faq">
      ${(b.items || []).filter(x => x.title || x.text).map(x => `<div><div class="mk-faq__q">${escapeHtml(x.title)}</div><p>${richText(x.text)}</p></div>`).join('\n      ')}
    </div>`,

  values: b => `${blockHeader(b)}
    <div class="mk-grid mk-grid--3">
      ${(b.items || []).filter(v => v.title || v.text).map(v => `<div class="mk-val" style="${colorVar(v.color)}">
        ${v.emoji ? `<div class="mk-val__ico" aria-hidden="true">${escapeHtml(v.emoji)}</div>` : ''}
        <div class="mk-val__title">${escapeHtml(v.title)}</div>
        ${v.subtitle ? `<div class="mk-val__sub">${escapeHtml(v.subtitle)}</div>` : ''}
        <p class="mk-val__text">${richText(v.text)}</p>
      </div>`).join('\n      ')}
    </div>`,

  team: b => `${blockHeader(b)}
    <div class="mk-grid mk-grid--4">
      ${(b.items || []).filter(t => t.title || t.text).map(t => `<div class="mk-eq" style="${colorVar(t.color)}">
        ${t.icon && BLOCK_ICONS[t.icon] ? `<div class="mk-eq__ico">${iconSvg(t.icon)}</div>` : ''}
        ${t.role ? `<div class="mk-eq__role">${escapeHtml(t.role)}</div>` : ''}
        <div class="mk-eq__title">${escapeHtml(t.title)}</div>
        <p class="mk-eq__text">${richText(t.text)}</p>
      </div>`).join('\n      ')}
    </div>`,

  secteur: b => `<div class="mk-cols" style="${colorVar(b.color)}">
    <div>
      <h2 class="mk-h2">${escapeHtml(b.enjeuxTitle || 'Vos enjeux')}</h2>
      <ul class="mk-enjeux">${lines(b.enjeux).map(e => `<li>${richText(e)}</li>`).join('')}</ul>
      ${(b.offers || []).length ? `<h3 class="mk-h3">${escapeHtml(b.offerTitle || 'Ce que nous proposons')}</h3>
      <ul class="mk-props">${(b.offers || []).filter(o => o.title || o.text).map(o => `<li><div>${o.title ? `<strong>${escapeHtml(o.title)}</strong>${o.text ? ' — ' : ''}` : ''}${richText(o.text)}</div></li>`).join('')}</ul>` : ''}
    </div>
    <div class="mk-stack">
      ${b.exampleText || b.exampleAmount ? `<div class="mk-exemple">
        ${b.exampleLabel ? `<div class="mk-exemple__label">${escapeHtml(b.exampleLabel)}</div>` : ''}
        ${b.exampleText ? `<p>${richText(b.exampleText)}</p>` : ''}
        ${b.exampleAmount ? `<div class="mk-exemple__num">${escapeHtml(b.exampleAmount)}</div>` : ''}
        ${b.exampleCaption ? `<div class="mk-exemple__desc">${escapeHtml(b.exampleCaption)}</div>` : ''}
      </div>` : ''}
      ${lines(b.gains).length ? `<div class="mk-card"><h3 class="mk-card__title">${escapeHtml(b.gainsTitle || 'Ce que vous y gagnez')}</h3><ul class="mk-gains">${lines(b.gains).map(g => `<li>${richText(g)}</li>`).join('')}</ul></div>` : ''}
    </div>
  </div>`,

  story: b => `<div class="mk-cols">
    <div>
      ${b.eyebrow ? `<span class="section-eyebrow">${escapeHtml(b.eyebrow)}</span>` : ''}
      ${b.title ? `<h2 class="mk-h2">${frTitle(b.title)}</h2>` : ''}
      ${paragraphs(b.text)}
      ${b.quote ? `<div class="mk-quote-aside"><p>${richText(b.quote)}</p></div>` : ''}
    </div>
    <div class="mk-stack">
      ${(b.figures || []).length ? `<div class="mk-figures">
        ${b.figuresLabel ? `<div class="mk-figures__label">${escapeHtml(b.figuresLabel)}</div>` : ''}
        <div class="mk-figures__grid">${(b.figures || []).filter(f => f.value || f.label).map(f => `<div><div class="mk-figures__val">${escapeHtml(f.value)}</div><div class="mk-figures__lab">${escapeHtml(f.label)}</div></div>`).join('')}</div>
      </div>` : ''}
      ${lines(b.convictions).length ? `<div class="mk-card"><h3 class="mk-card__title">${escapeHtml(b.convictionsTitle || '')}</h3><ul class="mk-enjeux">${lines(b.convictions).map(c => `<li>${richText(c)}</li>`).join('')}</ul></div>` : ''}
    </div>
  </div>`,

  courses: b => {
    const { shownYear, programsOf } = coursePrograms(b);
    const items = (b.items || []).filter(c => c.title && !isHidden(c));
    return `${blockHeader(b)}
    ${b.qualiopiBadge || b.qualiopiText ? `<div class="mk-quali-block">
      ${b.qualiopiBadge ? `<span class="mk-quali">✅ ${escapeHtml(b.qualiopiBadge)}</span>` : ''}
      ${b.qualiopiText ? `<p class="mk-p">${richText(b.qualiopiText)}</p>` : ''}
      ${b.qualiopiLink ? `<a class="mk-offer__link" href="${escapeHtml(blockHref(b.qualiopiLink))}">${escapeHtml(b.qualiopiLinkLabel || 'Voir le certificat →')}</a>` : ''}
    </div>` : ''}
    <div class="mk-courses-grid">
      ${items.map(c => {
        // Programmes affichés : ceux des années non masquées, le plus récent
        // en bouton principal (« En savoir + », exigé par Qualiopi).
        const progs = programsOf(c).filter(x => x.href && shownYear(x.year));
        const [main, ...older] = progs;
        const prog = main ? `<a class="mk-course__prog" href="${escapeHtml(blockHref(main.href))}" target="_blank" rel="noopener">${escapeHtml(main.label || c.programLabel || `En savoir + — programme${main.year ? ` ${main.year}` : ''}`)} →</a>` : '';
        const prev = older.map(x => `<a class="mk-course__prev" href="${escapeHtml(blockHref(x.href))}" target="_blank" rel="noopener">${escapeHtml(x.label || `Programme${x.year ? ` ${x.year}` : ''}`)}</a>`).join('');
        const contact = !prog && c.contactLabel ? `<a class="mk-course__prog" href="${escapeHtml(blockHref(c.contactHref || 'contact/'))}">${escapeHtml(c.contactLabel)} →</a>` : '';
        return `<div class="mk-course" style="${colorVar(c.color || b.color)}">
        <div class="mk-course__head">
          ${c.level || c.days ? `<div class="mk-course__meta">${c.level ? `<span class="mk-course__niv">${escapeHtml(c.level)}</span>` : '<span></span>'}${c.days ? `<span class="mk-course__dur">${escapeHtml(c.days)}</span>` : ''}</div>` : ''}
          <h3 class="mk-course__title">${escapeHtml(c.title)}</h3>
          ${c.teaser ? `<p class="mk-course__teaser">${richText(c.teaser)}</p>` : ''}
        </div>
        ${lines(c.list).length ? `<div class="mk-course__body">${arrowList(c.list, c.color || b.color)}</div>` : ''}
        <div class="mk-course__foot">
          ${c.mode ? `<span class="mk-course__mode">📍 ${escapeHtml(c.mode)}</span>` : ''}
          ${prog || contact || prev ? `<div class="mk-course__links">${prog}${contact}${prev}</div>` : ''}
        </div>
      </div>`;
      }).join('\n      ')}
    </div>
    ${b.footnote ? `<p class="mk-footnote">${richText(b.footnote)}</p>` : ''}`;
  },

  // Introduction d'une page certifiée : texte à gauche, encart logo +
  // mention de certification à droite (affiché en premier sur mobile).
  certif: b => `<div class="mk-cols mk-certif">
    <div class="mk-certif__text">
      ${b.eyebrow ? `<span class="section-eyebrow">${escapeHtml(b.eyebrow)}</span>` : ''}
      ${b.title ? `<h2 class="mk-h2">${frTitle(b.title)}</h2>` : ''}
      ${b.subtitle ? `<p class="mk-certif__sub">${richText(b.subtitle)}</p>` : ''}
      ${paragraphs(b.text)}
      ${b.certText ? `<p class="mk-certif__cert">${richText(b.certText)}</p>` : ''}
    </div>
    <div class="mk-certif__card">
      ${b.logo ? `<img class="mk-certif__logo" src="../${escapeHtml(b.logo)}" alt="${escapeHtml(b.logoAlt || 'Qualiopi — processus certifié — République française')}">` : ''}
      ${b.logoText ? `<p class="mk-certif__mention">${richText(b.logoText)}</p>` : ''}
    </div>
  </div>`,

  // Verbatims courts (ex. « Nos clients ont particulièrement apprécié »).
  quotes: b => `${blockHeader(b)}
    <div class="mk-quotes">
      ${lines(b.items).map(q => `<figure class="mk-quote"><blockquote>${richText(q)}</blockquote></figure>`).join('\n      ')}
    </div>`,

  // Comparatif de deux offres côte à côte ; la colonne mise en avant est en couleur.
  compare: b => {
    const col = (key) => {
      const on = b.highlight === key;
      const title = b[`title${key.toUpperCase()}`], items = b[`items${key.toUpperCase()}`];
      const label = b[`button${key.toUpperCase()}Label`], href = b[`button${key.toUpperCase()}Href`];
      return `<div class="mk-vs__col${on ? ' mk-vs__col--on' : ''}" style="${colorVar(b.color)}">
        ${on && b.highlightLabel ? `<span class="mk-vs__flag">${escapeHtml(b.highlightLabel)}</span>` : ''}
        <h3 class="mk-vs__title">${escapeHtml(title || '')}</h3>
        <ul class="mk-vs__list">${lines(items).map(i => `<li>${richText(i)}</li>`).join('')}</ul>
        ${label ? `<a class="${on ? 'btn-cta-pill' : 'btn-ap'} mk-vs__btn" href="${escapeHtml(blockHref(href || 'contact/'))}">${escapeHtml(label)}</a>` : ''}
      </div>`;
    };
    return `${blockHeader(b)}
    <div class="mk-vs">${col('a')}<div class="mk-vs__sep" aria-hidden="true">VS</div>${col('b')}</div>`;
  },

  // Photo seule, avec légende facultative.
  image: b => b.image ? `${blockHeader(b)}
    <figure class="mk-figure${b.size === 'moyenne' ? ' mk-figure--medium' : ''}">
      <img src="../${escapeHtml(b.image)}" alt="${escapeHtml(b.alt || '')}" loading="lazy">
      ${b.caption ? `<figcaption>${richText(b.caption)}</figcaption>` : ''}
    </figure>` : '',

  text: b => `${blockHeader(b)}
    <div style="max-width:760px;margin:0 auto;">${paragraphs(b.text)}</div>`,
};

function renderCtaBlock(b) {
  return `<section class="project-cta project-cta--page">
  <div class="project-cta__inner">
    ${b.title ? `<h2 class="project-cta__title">${frTitle(b.title)}</h2>` : ''}
    ${b.text ? `<p class="project-cta__text">${richText(b.text)}</p>` : ''}
    <div class="project-cta__actions">
      ${b.primaryLabel ? `<a class="btn-cta-pill" href="${escapeHtml(blockHref(b.primaryHref || 'contact/'))}">${escapeHtml(b.primaryLabel)}</a>` : ''}
      ${b.secondaryLabel ? `<a class="btn-cta-pill btn-cta-pill--ghost" href="${escapeHtml(blockHref(b.secondaryHref))}">${escapeHtml(b.secondaryLabel)}</a>` : ''}
    </div>
  </div>
</section>`;
}

export function renderBlocks(blocks) {
  let i = 0;
  return (blocks || []).map(b => {
    if (!b || !b.type || isHidden(b)) return '';
    if (b.type === 'cta') return renderCtaBlock(b);
    const render = BLOCK_RENDERERS[b.type];
    if (!render) return '';
    const light = i++ % 2 === 1;
    return `<section class="mk-section${light ? ' mk-section--light' : ''}">
  <div class="container">
    ${render(b)}
  </div>
</section>`;
  }).join('\n');
}

export function renderBlockPage(p, c = p, content) {
  // Sans bloc « Bandeau d'appel » saisi, on garde le bandeau de contact commun.
  const hasCta = (c.blocks || []).some(b => b && b.type === 'cta' && !isHidden(b));
  return `${photoHero(p, { eyebrow: c.heroEyebrow, title: c.headline || c.title, lead: c.lead, image: c.image ?? c.bannerImage, color: c.heroColor })}
<main>
${renderBlocks(c.blocks)}
</main>${hasCta ? '' : ctaBand(content)}`;
}

// « Notre méthode »/« Notre processus » : étapes numérotées, utilisées sur
// les pages Expertises qui détaillent un déroulé (optionnel, p.steps).
function renderSteps(steps, title) {
  steps = (steps || []).filter(s => s.title || s.text);
  if (!steps.length) return '';
  return `
  <h2 class="section-title" style="text-align:left;">${escapeHtml(title || 'Notre méthode')}</h2>
  <div class="steps">
    ${steps.map((s, i) => `<div class="step">
      <div class="step-n">${i + 1}</div>
      <div class="step-b">
        <h3 class="step-title">${escapeHtml(s.title)}</h3>
        <p class="step-text">${richText(s.text)}</p>
      </div>
    </div>`).join('\n    ')}
  </div>`;
}

// FAQ courte, même composant visuel que le bloc coordonnées de la page
// Contact (.ci-faq) — réutilisé tel quel (optionnel, p.faq).
function renderExpertiseFaq(faq) {
  faq = (faq || []).filter(x => x.title || x.text);
  if (!faq.length) return '';
  return `
  <h2 class="section-title" style="text-align:left;">Questions fréquentes</h2>
  <div class="ci-faq ci-faq--standalone">
    ${faq.map(x => `<div class="ci-faq__item"><div class="ci-faq__q">${escapeHtml(x.title)}</div><p>${richText(x.text)}</p></div>`).join('\n    ')}
  </div>`;
}

// Témoignage client, même composant que l'ancien bandeau d'accueil
// (.testimonial-band, remis en service ici) — optionnel, p.testimonial.
function renderExpertiseTestimonial(t) {
  if (!t || !t.quote) return '';
  return `
  <section class="testimonial-band testimonial-band--inline">
    <div class="testimonial-inner">
      <div class="testimonial-quote-mark">“</div>
      <div class="testimonial-card">
        ${t.meta ? `<span class="meta">${escapeHtml(t.meta)}</span>` : ''}
        <blockquote>${richText(t.quote)}</blockquote>
        ${t.cite ? `<cite>${escapeHtml(t.cite)}</cite>` : ''}
      </div>
    </div>
  </section>`;
}

// Grille des formations disponibles (optionnel, p.courses) — chaque carte
// n'affiche une ligne (niveau/durée/format) que pour les champs renseignés,
// pour ne pas afficher de tirets vides sur les formations encore à compléter.
function renderCourses(courses, title) {
  courses = (courses || []).filter(c => c.title);
  if (!courses.length) return '';
  return `
  <h2 class="section-title" style="text-align:left;">${escapeHtml(title || 'Formations disponibles')}</h2>
  <div class="courses-grid">
    ${courses.map(c => `<div class="forma-card">
      <div class="forma-head">
        ${c.level || c.days ? `<div class="forma-meta">
          ${c.level ? `<span class="forma-niv">${escapeHtml(c.level)}</span>` : ''}
          ${c.days ? `<span class="forma-dur">${escapeHtml(c.days)}</span>` : ''}
        </div>` : ''}
        <h3 class="forma-title">${escapeHtml(c.title)}</h3>
        ${c.teaser ? `<p class="forma-teaser">${richText(c.teaser)}</p>` : ''}
      </div>
      ${c.modes || c.programHref ? `<div class="forma-foot">
        ${c.modes ? `<span class="forma-mode">${escapeHtml(c.modes)}</span>` : '<span></span>'}
        ${c.programHref ? `<a class="forma-link" href="${escapeHtml(c.programHref)}">Voir le programme →</a>` : ''}
      </div>` : ''}
    </div>`).join('\n    ')}
  </div>`;
}

// Bloc Qualiopi (certification/chiffres/témoignage/infos complémentaires),
// optionnel (p.qualiopi) — chaque sous-partie ne s'affiche que si remplie,
// pour laisser les champs encore « à compléter » invisibles tant qu'ils ne
// sont pas de vrais placeholders texte (ceux-ci s'affichent tels quels : ils
// servent justement à signaler à l'éditeur ce qu'il reste à saisir).
function renderQualiopi(q) {
  if (!q) return '';
  const chiffres = (q.chiffres || []).filter(s => s.value || s.label);
  if (!q.badgeText && !chiffres.length && !q.appreciation && !q.moreInfoText && !q.outremerText && !q.pshText) return '';
  return `
  <div class="qualiopi-block">
    ${q.badgeText ? `<div class="quali-badge">${richText(q.badgeText)}${q.certLink ? ` <a href="${escapeHtml(q.certLink)}">Voir le certificat →</a>` : ''}</div>` : ''}
    ${chiffres.length ? `${q.chiffresTitle ? `<h3 class="forma-sub-title">${escapeHtml(q.chiffresTitle)}</h3>` : ''}
    <div class="stats-row">
      ${chiffres.map(s => `<div><div class="stat-value">${escapeHtml(s.value)}</div><div class="stat-label">${escapeHtml(s.label)}</div></div>`).join('')}
    </div>` : ''}
    ${q.appreciation ? `<p class="qualiopi-note">${richText(q.appreciation)}</p>` : ''}
    ${q.moreInfoText ? `<p class="qualiopi-note">${q.moreInfoTitle ? `<strong>${escapeHtml(q.moreInfoTitle)}</strong> ` : ''}${richText(q.moreInfoText)}</p>` : ''}
    ${q.outremerText ? `<p class="qualiopi-note">${q.outremerTitle ? `<strong>${escapeHtml(q.outremerTitle)}</strong> ` : ''}${richText(q.outremerText)}</p>` : ''}
    ${q.pshText ? `<p class="qualiopi-note">${q.pshTitle ? `<strong>${escapeHtml(q.pshTitle)}</strong> ` : ''}${richText(q.pshText)}</p>` : ''}
  </div>`;
}

export function renderExpertiseOrSecteur(p, pages, content) {
  if (p.blocks?.length) return renderBlockPage(p, p, content);
  return `<main class="container">
  <div class="page-hero">
    <h1>${escapeHtml(p.headline || p.title)}</h1>
    <p class="lead">${richText(p.lead)}</p>
    ${p.switchOffer ? `<p class="switch-offer">${richText(p.switchOffer)}</p>` : ''}
    <a class="btn btn--site btn-primary" href="../contact/">Contactez-nous →</a>
  </div>${pageBanner(p)}
  ${featureList(p.features)}
  ${renderSteps(p.steps, p.stepsTitle)}
  ${renderQualiopi(p.qualiopi)}
  ${renderCourses(p.courses, p.coursesTitle)}
  ${renderExpertiseTestimonial(p.testimonial)}
  ${renderExpertiseFaq(p.faq)}
</main>
${p.section === 'expertise' ? relatedGrid(p, pages, { excludeHub: true }) : ''}
${ctaBand(content)}`;
}

export function renderArticle(p, content) {
  return `<main class="container">
  <div class="page-hero">
    <span class="article-meta">Guide</span>
    <h1>${escapeHtml(p.title)}</h1>
    <p class="lead">${richText(p.intro)}</p>
  </div>
  <div class="article-body">
    ${p.body.map(([h, text]) => `<h2>${escapeHtml(h)}</h2>\n    <p>${richText(text)}</p>`).join('\n    ')}
  </div>
</main>
${ctaBand(content)}`;
}

export function renderGuideHub(articles, c = {}) {
  return `<main class="container">
  <div class="page-hero">
    <h1>${escapeHtml(c.title ?? 'Guide')}</h1>
    <p class="lead">${richText(c.lead ?? '')}</p>
  </div>${pageBanner(c)}
  <div class="cards-grid" style="grid-template-columns:repeat(3,1fr); margin-bottom:64px;">
    ${articles.map((a, i) => `<article class="feature-card feature-card--guide">
      <div class="feature-card__banner"><img src="../${a.image || 'images/paris-eiffel.jpg'}" alt="" loading="lazy" onerror="this.remove()"></div>
      <div class="feature-card__body">
        <h3><a href="../${a.slug}/" style="color:inherit;text-decoration:none;">${escapeHtml(a.title)}</a></h3>
        <p>${richText(a.intro)}</p>
      </div>
    </article>`).join('\n    ')}
  </div>
</main>`;
}

function formatEventDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function renderEvenements(events, c = {}) {
  const list = events || [];
  const body = list.length
    ? `<div class="events-list">
    ${list.map(e => `<div class="event-item${e.image ? ' event-item--photo' : ''}">
      ${e.image ? `<img class="event-item__photo" src="../${escapeHtml(e.image)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
      <div class="event-item__date">${escapeHtml(formatEventDate(e.date))}</div>
      <h3>${escapeHtml(e.title)}</h3>
      <p>${richText(e.description || '')}</p>
    </div>`).join('\n    ')}
  </div>`
    : `<div class="empty-state">
    <strong>${escapeHtml(c.emptyTitle ?? '')}</strong>
    ${richText(c.emptyText ?? '')}
  </div>`;
  return `<main class="container">
  <div class="page-hero">
    <h1>${escapeHtml(c.title ?? 'Événements')}</h1>
    <p class="lead">${richText(c.lead ?? '')}</p>
  </div>${pageBanner(c)}
  ${body}
</main>`;
}

// Sections libres des pages de base « riches » (type liste à puces ou blocs
// titre + texte), éditables depuis l'admin.
export function renderPageSections(sections) {
  return (sections || []).map(s => {
    if (s.type === 'list') {
      return `<h2>${escapeHtml(s.title)}</h2>
    <ul class="content-list">
      ${(s.items || []).map(i => `<li>${richText(i)}</li>`).join('\n      ')}
    </ul>`;
    }
    return `<h2>${escapeHtml(s.title)}</h2>
    ${(s.blocks || []).map(b => `<div class="content-block">
      <h3>${escapeHtml(b.title)}</h3>
      <p>${richText(b.text)}</p>
    </div>`).join('\n    ')}`;
  }).join('\n\n    ');
}

export function renderCustom(p, pages, events, content, navigation) {
  const c = pageContent(p.slug, content);
  if (c.blocks?.length) return renderBlockPage(p, { ...p, ...c }, content);
  switch (p.slug) {
    case 'entreprise': {
      const cta = { ...(DEFAULT_CONTENT.pages.entreprise.cta), ...(c.cta || {}) };
      return `<main class="container">
  <div class="page-hero">
    <span class="page-hero__eyebrow">${escapeHtml(c.eyebrow)}</span>
    <h1>${escapeHtml(c.headline || c.title)}</h1>
    <p class="lead">${richText(c.lead)}</p>
    <a class="btn btn--site btn-primary" href="../contact/">${escapeHtml(c.ctaLabel)}</a>
  </div>${pageBanner({ ...p, image: c.image || p.image })}

  <div class="article-body" style="max-width:none;">
    ${renderPageSections(c.sections)}
  </div>
</main>
<section>
  <div class="cta-band">
    <div>
      <h3>${escapeHtml(cta.title)}</h3>
      <p>${richText(cta.text)}</p>
    </div>
    <a class="btn-cta-pill" href="../contact/">${escapeHtml(cta.label)}</a>
  </div>
</section>`;
    }

    case 'finances-et-territoires':
      return `<main class="container">
  <div class="page-hero">
    <h1>${escapeHtml(c.headline || c.title)}</h1>
    <p class="lead">${richText(c.lead)}</p>
  </div>${pageBanner(c)}

  <div class="stats-row" style="margin-top:40px; margin-bottom:56px;">
    ${(c.stats || []).map(s => `<div><div class="stat-value">${escapeHtml(s.value)}</div><div class="stat-label">${escapeHtml(s.label)}</div></div>`).join('\n    ')}
  </div>

  <div class="feature-list">
    ${(c.features || []).map((f, i) => `<div class="feature-list__item">
      <span class="feature-list__bullet">${i + 1}</span>
      <h3>${escapeHtml(f.title)}</h3>
      <p>${richText(f.text)}</p>
    </div>`).join('\n    ')}
  </div>
</main>
${ctaBand(content)}`;

    case 'les-reussites-de-nos-clients': {
      const d = DEFAULT_CONTENT.pages['les-reussites-de-nos-clients'];
      const cases = (c.cases || d.cases).filter(x => (x.title || x.text) && !isHidden(x));
      const cta = { ...d.cta, ...(c.cta || {}) };
      const counterValue = c.counterValue ?? d.counterValue;
      // Témoignages en carrousel : liste « testimonials » ; l'ancien champ
      // unique « testimonial » reste lu tant que la liste n'existe pas.
      const testimonials = (Array.isArray(c.testimonials) ? c.testimonials : [c.testimonial]).filter(t => t && String(t.quote || '').trim() && !isHidden(t));
      const testiEyebrow = c.testimonialsEyebrow ?? (testimonials[0] && testimonials[0].meta) ?? 'Témoignages';
      // Le badge de chaque cas suit le format « Type — Région » (ex. « Collectivité — Rhône ») :
      // on le ré-utilise pour les filtres plutôt que d'ajouter un champ dédié à saisir en double.
      const splitBadge = (badge) => {
        const parts = String(badge || '').split(' — ');
        return { type: (parts[0] || '').trim(), region: (parts[1] || '').trim() };
      };
      const types = [...new Set(cases.map(x => splitBadge(x.badge).type).filter(Boolean))];
      const regions = [...new Set(cases.map(x => splitBadge(x.badge).region).filter(Boolean))];
      const filters = (types.length > 1 || regions.length > 1) ? `
      <div class="rs-filters" data-rs-filters>
        ${types.length > 1 ? `<div class="rs-filter-group">
          <span class="rs-filter-group__label">Type de porteur</span>
          <div class="rs-filter-group__chips">
            <button type="button" class="rs-chip is-active" data-rs-filter="type" data-rs-value="">Tous</button>
            ${types.map(t => `<button type="button" class="rs-chip" data-rs-filter="type" data-rs-value="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
          </div>
        </div>` : ''}
        ${regions.length > 1 ? `<div class="rs-filter-group">
          <span class="rs-filter-group__label">Région</span>
          <div class="rs-filter-group__chips">
            <button type="button" class="rs-chip is-active" data-rs-filter="region" data-rs-value="">Toutes</button>
            ${regions.map(r => `<button type="button" class="rs-chip" data-rs-filter="region" data-rs-value="${escapeHtml(r)}">${escapeHtml(r)}</button>`).join('')}
          </div>
        </div>` : ''}
      </div>` : '';
      return `${photoHero(p, { eyebrow: c.eyebrow ?? d.eyebrow, title: c.headline || c.title, lead: c.lead, image: c.bannerImage })}
<main>
  <section class="rs-section">
    <div class="container">
      <div class="section-intro">
        ${c.sectionEyebrow ?? d.sectionEyebrow ? `<span class="section-eyebrow">${escapeHtml(c.sectionEyebrow ?? d.sectionEyebrow)}</span>` : ''}
        <h2 class="section-title">${escapeHtml(c.sectionTitle ?? d.sectionTitle)}</h2>
      </div>
      ${counterValue ? `<div class="rs-counter">
        <div class="rs-counter__value">${escapeHtml(counterValue)}</div>
        <div class="rs-counter__label">${escapeHtml(c.counterLabel ?? d.counterLabel)}</div>
      </div>` : ''}
      ${filters}
      <div class="rs-grid" data-rs-grid>
        ${cases.map(x => {
          const bg = REUSSITE_COLORS[x.color] || REUSSITE_COLORS.violet;
          const { type, region } = splitBadge(x.badge);
          const inner = `<span class="rs-bar" style="background:${bg}"></span>
          ${x.badge ? `<span class="rs-badge">${escapeHtml(x.badge)}</span>` : ''}
          <h3 class="rs-title">${escapeHtml(x.title)}</h3>
          <p class="rs-text">${richText(x.text)}</p>
          ${x.amount ? `<div class="rs-amount">${escapeHtml(x.amount)}</div>` : ''}
          ${x.caption ? `<div class="rs-caption">${escapeHtml(x.caption)}</div>` : ''}`;
          const attrs = ` data-rs-type="${escapeHtml(type)}" data-rs-region="${escapeHtml(region)}"`;
          return x.href ? `<a class="rs-card" href="../${escapeHtml(x.href)}"${attrs}>${inner}</a>` : `<div class="rs-card"${attrs}>${inner}</div>`;
        }).join('\n        ')}
      </div>
      <p class="rs-empty" data-rs-empty hidden>Aucune réussite ne correspond à ces filtres pour le moment.</p>
    </div>
  </section>
  ${testimonials.length ? `<section class="rs-testi" aria-roledescription="carrousel" aria-label="Témoignages">
    <div class="container">
      ${testiEyebrow ? `<div class="section-intro"><span class="section-eyebrow">${escapeHtml(testiEyebrow)}</span></div>` : ''}
      <div class="rs-carousel" data-rs-carousel>
        <div class="rs-carousel__track" data-rs-track tabindex="0">
          ${testimonials.map((t, i) => `<figure class="rs-quote" role="group" aria-roledescription="diapositive" aria-label="${i + 1} sur ${testimonials.length}">
            <blockquote>${richText(t.quote)}</blockquote>
            ${t.cite || t.footnote ? `<figcaption>${t.cite ? `<strong>${escapeHtml(t.cite)}</strong>` : ''}${t.footnote ? `<span>${escapeHtml(t.footnote)}</span>` : ''}</figcaption>` : ''}
          </figure>`).join('\n          ')}
        </div>
        ${testimonials.length > 1 ? `<div class="rs-carousel__nav">
          <button type="button" class="rs-carousel__btn" data-rs-prev aria-label="Témoignage précédent">‹</button>
          <div class="rs-carousel__dots">${testimonials.map((_, i) => `<button type="button" class="rs-carousel__dot${i ? '' : ' is-active'}" data-rs-dot="${i}" aria-label="Témoignage ${i + 1}"></button>`).join('')}</div>
          <button type="button" class="rs-carousel__btn" data-rs-next aria-label="Témoignage suivant">›</button>
        </div>` : ''}
      </div>
    </div>
  </section>` : ''}
</main>
${filters ? '<script src="../reussites-filtres.js" defer></script>' : ''}
${testimonials.length > 1 ? '<script src="../temoignages-carrousel.js" defer></script>' : ''}
${cta.title ? `<section class="project-cta project-cta--page">
  <div class="project-cta__inner">
    <h2 class="project-cta__title">${escapeHtml(cta.title)}</h2>
    ${cta.text ? `<p class="project-cta__text">${richText(cta.text)}</p>` : ''}
    <div class="project-cta__actions"><a class="btn-cta-pill" href="../contact/">${escapeHtml(cta.label || 'Nous contacter →')}</a></div>
  </div>
</section>` : ''}`;
    }

    case 'contact': {
      const d = DEFAULT_CONTENT.pages.contact;
      // Adresse interpolée dans un littéral JS : on la restreint aux caractères
      // valides d'un e-mail pour qu'aucune saisie admin ne casse le script.
      const f = { ...DEFAULT_NAVIGATION.footer, ...(navigation?.footer || {}) };
      // Tant qu'aucune adresse réelle n'est saisie pour le formulaire (champ
      // vide ou encore « A-REMPLACER@exemple.fr »), les demandes partent vers
      // l'adresse de contact du pied de page plutôt que vers une adresse fictive.
      const formEmail = /A-REMPLACER|@exemple\./i.test(c.email || '') ? '' : (c.email || '');
      const email = String(formEmail || f.email || DEFAULT_NAVIGATION.footer.email || '').replace(/[^\w.@+-]/g, '');
      const telHref = String(f.phone || '').replace(/[^\d+]/g, '');
      const profiles = (c.profiles || d.profiles).filter(Boolean);
      const subjects = (c.subjects || d.subjects).filter(Boolean);
      const faq = (c.faq || d.faq).filter(x => x.title || x.text);
      const field = (id, label, type, placeholder, required) => `<div class="f-grp">
          <label class="f-label" for="${id}">${label}${required ? '<span class="req">*</span>' : ''}</label>
          <input class="f-inp" id="${id}" name="${id}" type="${type}" placeholder="${escapeHtml(placeholder)}"${required ? ' required' : ''}>
        </div>`;
      return `${photoHero(p, { eyebrow: c.eyebrow ?? d.eyebrow, title: c.headline || c.title, lead: c.lead, image: c.image })}
<main>
  <section class="contact-section">
    <div class="container contact-grid">
      <div>
        <h2 class="contact-title">${escapeHtml(c.formTitle ?? d.formTitle)}</h2>
        ${(c.formText ?? d.formText) ? `<p class="contact-text">${richText(c.formText ?? d.formText)}</p>` : ''}
        <form class="f-grid" id="contact-form" novalidate>
          ${field('prenom', 'Prénom', 'text', 'Jean', true)}
          ${field('nom', 'Nom', 'text', 'Dupont', true)}
          ${field('fonction', 'Fonction', 'text', 'Directeur général', true)}
          ${field('structure', 'Structure', 'text', 'Commune de...', true)}
          ${field('email', 'E-mail', 'email', 'jean.dupont@mairie.fr', true)}
          ${field('telephone', 'Téléphone', 'tel', '+33 6 00 00 00 00', false)}
          <div class="f-grp full">
            <label class="f-label" for="profil">Profil de structure<span class="req">*</span></label>
            <select class="f-sel" id="profil" name="profil" required><option value="">Sélectionnez votre profil</option>${profiles.map(x => `<option>${escapeHtml(x)}</option>`).join('')}</select>
          </div>
          <div class="f-grp full">
            <label class="f-label" for="sujet">Sujet de votre demande<span class="req">*</span></label>
            <select class="f-sel" id="sujet" name="sujet" required><option value="">Sélectionnez</option>${subjects.map(x => `<option>${escapeHtml(x)}</option>`).join('')}</select>
          </div>
          <div class="f-grp full">
            <label class="f-label" for="message">Votre message<span class="req">*</span></label>
            <textarea class="f-ta" id="message" name="message" placeholder="Décrivez brièvement votre projet, vos besoins et votre calendrier…" required></textarea>
          </div>
          ${(c.privacy ?? d.privacy) ? `<div class="f-grp full"><div class="f-privacy"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>${richText(c.privacy ?? d.privacy)}</span></div></div>` : ''}
          <div class="f-grp full"><button class="f-submit" type="submit">${escapeHtml(c.submitLabel ?? d.submitLabel)}</button></div>
        </form>
        <script>
          document.getElementById('contact-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var form = e.target;
            if (!form.checkValidity()) { form.reportValidity(); return; }
            var v = function (id) { return form.querySelector('#' + id).value; };
            var name = v('prenom') + ' ' + v('nom');
            var subject = 'Demande de contact — ' + name + (v('structure') ? ' (' + v('structure') + ')' : '');
            var body = 'Nom : ' + name + '\\n' +
              'Fonction : ' + v('fonction') + '\\n' +
              'Structure : ' + v('structure') + '\\n' +
              'E-mail : ' + v('email') + '\\n' +
              'Téléphone : ' + v('telephone') + '\\n' +
              'Profil : ' + v('profil') + '\\n' +
              'Sujet : ' + v('sujet') + '\\n\\n' +
              v('message');
            window.location.href = 'mailto:${email}?subject=' +
              encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
          });
        </script>
      </div>
      <aside>
        <div class="ci-box">
          <div class="ci-title">${escapeHtml(c.coordsTitle ?? d.coordsTitle)}</div>
          ${f.address ? `<div class="ci-item"><div class="ci-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div><div><div class="ci-val">${escapeHtml(f.address).replace(/\r?\n/g, '<br>')}</div></div></div>` : ''}
          ${f.phone ? `<div class="ci-item"><div class="ci-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.9 2z"/></svg></div><div><div class="ci-val"><a href="tel:${telHref}">${escapeHtml(f.phone)}</a></div></div></div>` : ''}
          ${f.email ? `<div class="ci-item"><div class="ci-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg></div><div><div class="ci-val"><a href="mailto:${escapeHtml(f.email)}">${escapeHtml(f.email)}</a></div></div></div>` : ''}
        </div>
        ${faq.length ? `<div class="ci-faq">
          <div class="ci-faq__title">${escapeHtml(c.faqTitle ?? d.faqTitle)}</div>
          ${faq.map(x => `<div class="ci-faq__item"><div class="ci-faq__q">${escapeHtml(x.title)}</div><p>${richText(x.text)}</p></div>`).join('\n          ')}
        </div>` : ''}
      </aside>
    </div>
  </section>
</main>`;
    }

    case 'guide':
      return renderGuideHub(pages.filter(x => x.section === 'guide'), c);

    case 'evenements':
      return renderEvenements(events, c);

    case 'mentions-legales':
    case 'donnees-personnelles':
    case 'cookies':
    case 'vigilance-fraude':
    case 'accessibilite':
      return `${photoHero(p, { eyebrow: c.eyebrow, title: c.headline || c.title, lead: c.lead, image: c.image })}
<main class="container">
  <div class="article-body legal-body">
    ${c.bodyImage ? `<figure class="mk-figure"><img src="../${escapeHtml(c.bodyImage)}" alt="${escapeHtml(c.bodyImageAlt || '')}" loading="lazy">${c.bodyImageCaption ? `<figcaption>${richText(c.bodyImageCaption)}</figcaption>` : ''}</figure>` : ''}
    ${legalBody(c.body)}
  </div>
</main>`;

    default:
      return `<main class="container"><div class="page-placeholder">Contenu de la page « ${escapeHtml(p.title)} » à intégrer.</div></main>`;
  }
}

export function render(p, pages, events, site = {}) {
  if (p.type === 'expertise' || p.type === 'secteur') return renderExpertiseOrSecteur(p, pages, site.content);
  if (p.type === 'article') return renderArticle(p, site.content);
  return renderCustom(p, pages, events, site.content, site.navigation);
}

// Balises SEO : les champs saisis dans l'admin priment, sinon on retombe sur
// le titre de la page et son chapô/introduction.
export function seoTags(p, content) {
  const c = pageContent(p.slug, content);
  const title = p.seoTitle || c.seoTitle || `${p.title} — Finances & Territoires`;
  const description = p.seoDescription || c.seoDescription || p.lead || p.intro || c.lead || '';
  return metaTags(title, description);
}

function metaTags(title, description) {
  return `<title>${escapeHtml(title)}</title>${description ? `
<meta name="description" content="${escapeHtml(description)}">` : ''}
<meta property="og:title" content="${escapeHtml(title)}">${description ? `
<meta property="og:description" content="${escapeHtml(description)}">` : ''}`;
}

export function page(p, pages, events, site = {}) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="viewport" content="width=device-width, initial-scale=1">
${seoTags(p, site.content)}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Ubuntu:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../styles/site.css?v=20261230b">
</head>
<body>

${header(pages, '../', site.navigation)}

${breadcrumb(p)}

${render(p, pages, events, site)}

${footer(pages, '../', site.navigation)}

<script src="../nav.js" defer></script>
</body>
</html>
`;
}

// --- Page d'accueil ---
// Entièrement pilotée par data/homepage.json — texte, chiffres et photos.
// Seules les icônes SVG dessinées à la main (types de clients, cartes
// « Expertise/Adaptation/Sécurisation », valeurs) restent fixes dans le
// gabarit : remplacer une icône vectorielle par une photo n'aurait pas de
// sens visuel. Le libellé de chaque type de client est lu directement sur
// la page secteur/entreprise correspondante (une seule source de vérité
// pour ce nom, au lieu de le dupliquer ici) ; une entrée dont la page est
// masquée ou supprimée disparaît simplement de la rangée.

const CLIENT_TYPE_ICONS = {
  'collectivites-epci': '<svg viewBox="0 0 56 56"><rect x="8" y="22" width="40" height="28"/><rect x="20" y="10" width="16" height="12"/><line x1="28" y1="10" x2="28" y2="4"/><rect x="16" y="32" width="8" height="10"/><rect x="32" y="32" width="8" height="10"/><rect x="22" y="36" width="12" height="14"/></svg>',
  'etablissements-de-sante-publics-non-lucratifs': '<svg viewBox="0 0 56 56"><path d="M28 44C28 44 8 32 8 20c0-6 5-10 12-8 4 1 7 4 8 6 1-2 4-5 8-6 7-2 12 2 12 8 0 12-20 24-20 24Z"/><line x1="28" y1="18" x2="28" y2="30"/><line x1="22" y1="24" x2="34" y2="24"/></svg>',
  'structures-medico-sociales': '<svg viewBox="0 0 56 56"><circle cx="28" cy="18" r="8"/><path d="M12 46c0-10 8-16 16-16s16 6 16 16"/><path d="M36 24c4-4 10-2 10 4"/><path d="M20 24c-4-4-10-2-10 4"/></svg>',
  'entreprises-publiques-locales-epl': '<svg viewBox="0 0 56 56"><rect x="8" y="14" width="40" height="32" rx="2"/><line x1="8" y1="24" x2="48" y2="24"/><line x1="24" y1="14" x2="24" y2="46"/></svg>',
  'logement-social': '<svg viewBox="0 0 56 56"><path d="M10 28L28 12l18 16"/><rect x="16" y="28" width="24" height="18"/><rect x="24" y="36" width="8" height="10"/></svg>',
  'sdis-service-de-secours': '<svg viewBox="0 0 56 56"><rect x="8" y="26" width="40" height="20" rx="3"/><rect x="8" y="20" width="28" height="8"/><circle cx="16" cy="46" r="5"/><circle cx="40" cy="46" r="5"/><line x1="32" y1="26" x2="32" y2="20"/></svg>',
  'entreprise': '<svg viewBox="0 0 56 56"><rect x="16" y="8" width="24" height="40"/><rect x="6" y="20" width="10" height="28"/><rect x="40" y="20" width="10" height="28"/><rect x="22" y="16" width="12" height="10"/></svg>',
};

// Le libellé (court, choisi pour ce rang étroit) et l'ordre viennent de
// homepage.clientTypes ; l'icône reste fixe par slug ; une entrée dont la
// page cible est masquée ou supprimée disparaît de la rangée.
function renderClientTypes(homepage, pages) {
  return (homepage?.clientTypes || [])
    .filter(ct => {
      const page = (pages || []).find(p => p.slug === ct.slug);
      return page && !page.hidden;
    })
    .map(ct => `<a class="sect-item" href="${ct.slug}/"><span class="sect-ico">${CLIENT_TYPE_ICONS[ct.slug] || ''}</span><span class="sect-lbl">${escapeHtml(ct.label).replace(/\r?\n/g, '<br>')}</span></a>`)
    .join('\n    ');
}

const INTRO_CARD_ICONS = [
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z"/><path d="M9 12.5l2 2 4-4.5"/></svg>',
];

const ACC_ICONS = [
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M11 8.5v5M8.5 11h5"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-6 5 12 2.5-6h4"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg>',
];

function renderAccompagnement(data) {
  const a = { ...DEFAULT_ACCOMPAGNEMENT, ...(data || {}) };
  const cards = (a.cards || []).filter(c => c.title || c.text);
  return `<section id="expertises">
    <div class="section-intro">
      ${a.eyebrow ? `<span class="section-eyebrow">${escapeHtml(a.eyebrow)}</span>` : ''}
      <h2 class="section-title">${escapeHtml(a.title)}</h2>
      ${a.text ? `<p class="section-intro__text">${richText(a.text, '')}</p>` : ''}
    </div>
    <div class="cards-grid cards-grid--${Math.min(cards.length, 4) || 1}">
      ${cards.map((c, i) => `<article class="icon-card">
        <span class="icon-card__badge">${ACC_ICONS[i % ACC_ICONS.length]}</span>
        ${c.tag ? `<span class="icon-card__tag">${escapeHtml(c.tag)}</span>` : ''}
        <h3>${c.linkHref ? `<a href="${escapeHtml(c.linkHref)}">${escapeHtml(c.title)}</a>` : escapeHtml(c.title)}</h3>
        <p>${richText(c.text, '')}</p>
        ${(c.items || []).length ? `<ul class="icon-card__list">${c.items.map(it => `<li>${richText(it, '')}</li>`).join('')}</ul>` : ''}
        ${c.linkLabel && c.linkHref ? `<a class="icon-card__link" href="${escapeHtml(c.linkHref)}">${escapeHtml(c.linkLabel)} →</a>` : ''}
      </article>`).join('\n      ')}
    </div>
  </section>`;
}

const VALUE_ICONS = [
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><circle cx="16" cy="9" r="2.6"/><path d="M3 20c0-3 2.7-5 6-5s6 2 6 5"/><path d="M14 20c.3-2.3 2-4 4.5-4"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z"/><path d="M9 12.5l2 2 4-4.5"/></svg>',
];

const FB_ICON = {
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
  pulse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
  features: [
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
  ],
};

const multiline = str => escapeHtml(str).replace(/\r?\n/g, '<br>');

function renderFinboost(data) {
  const f = { ...DEFAULT_FINBOOST, ...(data || {}) };
  const bars = [38, 52, 34, 70, 60, 46, 78];
  return `<section class="finboost" id="finboost">
    <div class="container finboost__grid">
      <div class="finboost__main">
        <h2 class="finboost__title">${escapeHtml(f.title)} <span class="finboost__brand">Fin<em>Boost</em></span></h2>
        <div class="fb-card">
          <div class="fb-card__head"><span class="fb-card__icon">${FB_ICON.user}</span><span class="fb-card__label">${escapeHtml(f.consultantLabel)}</span></div>
          <p>${richText(f.consultantText, '')}</p>
          <ul class="fb-checks">${(f.consultantBullets || []).map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        </div>
        <div class="fb-card fb-card--tool">
          <div class="fb-card__head"><span class="fb-card__icon fb-card__icon--gold">${FB_ICON.pulse}</span><span class="fb-card__label fb-card__label--gold">${escapeHtml(f.toolLabel)}</span></div>
          <p>${richText(f.toolText, '')}</p>
          <div class="fb-features">${(f.features || []).map((x, i) => `<div class="fb-feature">
            <span class="fb-feature__icon">${FB_ICON.features[i % FB_ICON.features.length]}</span>
            <strong>${escapeHtml(x.title)}</strong>
            <span>${escapeHtml(x.text)}</span>
          </div>`).join('')}</div>
        </div>
        <div class="finboost__ctas">
          ${f.primaryLabel ? `<a class="fb-btn fb-btn--gold" href="${escapeHtml(f.primaryHref)}">${escapeHtml(f.primaryLabel)}</a>` : ''}
          ${f.secondaryLabel ? `<a class="fb-btn fb-btn--ghost" href="${escapeHtml(f.secondaryHref)}">${escapeHtml(f.secondaryLabel)}</a>` : ''}
        </div>
      </div>
      <div class="finboost__aside" aria-hidden="true">
        <div class="fb-panel">
          <span class="fb-panel__badge">● ${escapeHtml(f.panelBadge)}</span>
          <div class="fb-panel__brand">Fin<em>Boost</em></div>
          <div class="fb-panel__caption">${escapeHtml(f.panelCaption)}</div>
          <div class="fb-bars">${bars.map((h, i) => `<span style="height:${h}%"${i === 3 || i === 6 ? ' class="is-gold"' : ''}></span>`).join('')}</div>
          <div class="fb-panel__stat"><strong>${escapeHtml(f.panelValue)}</strong> <span>${escapeHtml(f.panelValueLabel)}</span></div>
        </div>
      </div>
    </div>
  </section>`;
}

function renderReussites(data) {
  const r = { ...DEFAULT_REUSSITES, ...(data || {}) };
  const items = (r.items || []).filter(x => x.title || x.text);
  if (!items.length) return '';
  return `<section class="reussites section--muted" id="reussites">
    <div class="container">
      <div class="section-intro">
        ${r.eyebrow ? `<span class="section-eyebrow">${escapeHtml(r.eyebrow)}</span>` : ''}
        <h2 class="section-title">${escapeHtml(r.title)}</h2>
        ${r.text ? `<p class="section-intro__text">${richText(r.text, '')}</p>` : ''}
      </div>
      <div class="ru-carousel" id="ru-carousel">
        <div class="ru-outer">
          <div class="ru-track">
            ${items.map(it => {
              const bg = REUSSITE_COLORS[it.color] || REUSSITE_COLORS.violet;
              const ico = REUSSITE_ICONS[it.icon] || REUSSITE_ICONS.building;
              const inner = `<div class="ru-visual" style="background:${bg}"><svg viewBox="0 0 100 100" aria-hidden="true">${ico}</svg>${it.badge ? `<span class="ru-badge">${escapeHtml(it.badge)}</span>` : ''}</div>
              <div class="ru-body"><h3 class="ru-title">${escapeHtml(it.title)}</h3><p class="ru-desc">${richText(it.text, '')}</p>${it.href && r.linkLabel ? `<span class="ru-lnk">${escapeHtml(r.linkLabel)}</span>` : ''}</div>`;
              return it.href ? `<a class="ru-card" href="${escapeHtml(it.href)}">${inner}</a>` : `<div class="ru-card">${inner}</div>`;
            }).join('\n            ')}
          </div>
        </div>
        <div class="ru-nav">
          <button type="button" class="ru-btn ru-prev" aria-label="Précédent"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <div class="ru-dots"></div>
          <button type="button" class="ru-btn ru-next" aria-label="Suivant"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg></button>
        </div>
      </div>
      ${r.buttonLabel ? `<div class="ru-more"><a class="btn-ap" href="${escapeHtml(r.buttonHref || 'les-reussites-de-nos-clients/')}">${escapeHtml(r.buttonLabel)}</a></div>` : ''}
    </div>
  </section>`;
}

function renderProjectCta(data) {
  const c = { ...DEFAULT_PROJECT_CTA, ...(data || {}) };
  if (!c.title) return '';
  return `<section class="project-cta">
    <div class="project-cta__inner">
      <h2 class="project-cta__title">${escapeHtml(c.title)}</h2>
      ${c.text ? `<p class="project-cta__text">${richText(c.text, '')}</p>` : ''}
      <div class="project-cta__actions">
        ${c.primaryLabel ? `<a class="btn-cta-pill" href="${escapeHtml(c.primaryHref || 'contact/')}">${escapeHtml(c.primaryLabel)}</a>` : ''}
        ${c.secondaryLabel ? `<a class="btn-cta-pill btn-cta-pill--ghost" href="${escapeHtml(c.secondaryHref || '')}">${escapeHtml(c.secondaryLabel)}</a>` : ''}
      </div>
    </div>
  </section>`;
}

function renderAbout(data) {
  const a = { ...DEFAULT_ABOUT, ...(data || {}) };
  const paras = String(a.text || '').split(/\n\s*\n/).filter(x => x.trim());
  return `<section class="about-home" id="qui-sommes-nous">
    <div class="container about-home__grid">
      <div class="about-home__content">
        ${a.eyebrow ? `<span class="about-home__eyebrow">${escapeHtml(a.eyebrow)}</span>` : ''}
        <h2 class="about-home__title">${escapeHtml(a.title)}</h2>
        ${paras.map(x => `<p class="about-home__text">${richText(x.trim(), '')}</p>`).join('\n        ')}
        <ul class="about-values">
          ${(a.values || []).filter(v => v.title || v.text).map(v => `<li><strong>${escapeHtml(v.title)}</strong>${v.text ? ` : ${escapeHtml(v.text)}` : ''}</li>`).join('\n          ')}
        </ul>
        ${a.buttonLabel ? `<a class="btn-nav-cta about-home__btn" href="${escapeHtml(a.buttonHref || '')}">${escapeHtml(a.buttonLabel)}</a>` : ''}
      </div>
      <div class="about-card">
        ${a.cardTitle ? `<h3 class="about-card__title">${escapeHtml(a.cardTitle)}</h3>` : ''}
        ${a.cardText ? `<p class="about-card__text">${richText(a.cardText, '')}</p>` : ''}
        ${a.badge ? `<span class="about-card__badge"><i></i>${escapeHtml(a.badge)}</span>` : ''}
        ${a.showStats === 'oui' && (a.stats || []).some(x => x.value) ? `<div class="about-card__stats">
          ${(a.stats || []).filter(x => x.value).map(x => `<div class="about-stat">
            <div class="about-stat__value">${escapeHtml(x.value)}${x.suffix ? `<small>${escapeHtml(x.suffix)}</small>` : ''}</div>
            <div class="about-stat__label">${escapeHtml(x.label)}</div>
          </div>`).join('\n          ')}
        </div>` : ''}
      </div>
    </div>
  </section>`;
}

function renderCoverage(data) {
  const c = { ...DEFAULT_COVERAGE, ...(data || {}) };
  const regions = JSON.stringify({ regions: c.regions || [], hq: c.hqRegion || '' }).replace(/</g, '\\u003c');
  return `<section class="coverage" id="couverture">
    <div class="container">
      <div class="coverage__intro">
        <span class="coverage__eyebrow">${escapeHtml(c.eyebrow)}</span>
        <h2 class="coverage__title">${escapeHtml(c.title)}</h2>
        <p>${richText(c.text, '')}</p>
      </div>
      <div class="coverage__grid">
        <div class="coverage-map" id="coverage-map">
          <script type="application/json" class="coverage-map__data">${regions}</script>
          <div class="coverage-map__svg"></div>
          <div class="coverage-map__tooltip" hidden></div>
          <div class="coverage-map__legend"><span>Moins</span><i></i><i></i><i></i><i></i><i></i><span>Plus</span>${c.hqRegion ? '<b></b><span class="coverage-map__legend-hq">Siège</span>' : ''}</div>
        </div>
        <div class="coverage-cards">
          ${(c.cards || []).map((k, i) => `<div class="coverage-card${i === 0 ? ' coverage-card--dark' : ''}">
            <div class="coverage-card__value">${escapeHtml(k.value)}${k.suffix ? `<sup>${escapeHtml(k.suffix)}</sup>` : ''}</div>
            <div class="coverage-card__text">${multiline(k.text)}</div>
          </div>`).join('')}
          ${c.hqValue ? `<div class="coverage-card coverage-card--hq">
            ${c.hqLabel ? `<div class="coverage-card__label">${c.hqRegion ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg> ' : ''}${escapeHtml(c.hqLabel)}</div>` : ''}
            <div class="coverage-card__value">${escapeHtml(c.hqValue)}</div>
            <div class="coverage-card__text">${multiline(c.hqText)}</div>
          </div>` : ''}
        </div>
      </div>
    </div>
  </section>`;
}

export function renderHomepage(homepage, pages, content) {
  const h = homepage || {};
  const cta = { ...DEFAULT_CONTENT.cta, ...(content?.cta || {}) };
  const hero = { ...DEFAULT_HERO, ...(h.hero || {}), photos: { ...DEFAULT_HERO.photos, ...(h.hero?.photos || {}) } };
  return `<main>

  <section class="hero"${HOME_HERO_COLORS[hero.color] && hero.color !== 'fonce' ? ` style="--hero-rgb:${HOME_HERO_COLORS[hero.color][1]}"` : ''}>
    <div class="hero-bg hero-mosaic" aria-hidden="true">
      ${['big', 'top', 'right', 'bottom', 'fifth'].filter(k => hero.photos[k]).map(k => `<div class="hero-tile hero-tile--${k}"><img src="${escapeHtml(hero.photos[k])}" alt="" onerror="this.remove()"></div>`).join('\n      ')}
    </div>
    <div class="container hero-wrap">
      <div class="hero-content">
        ${hero.badge ? `<div class="hero-pill"><span class="star">★</span> ${escapeHtml(hero.badge)}</div>` : ''}
        <h1>${escapeHtml(hero.title).replace(/\*\*([^*\n]+)\*\*/g, '<em>$1</em>')}</h1>
        ${hero.text ? `<p class="hero-sub">${richText(hero.text, '')}</p>` : ''}
        <div class="hero-ctas">
          ${hero.primaryLabel ? `<a class="btn-hero-p" href="${escapeHtml(hero.primaryHref || '#')}">${escapeHtml(hero.primaryLabel)}</a>` : ''}
          ${hero.secondaryLabel ? `<a class="btn-hero-s" href="${escapeHtml(hero.secondaryHref || '#')}">${escapeHtml(hero.secondaryLabel)}</a>` : ''}
        </div>
      </div>
    </div>
  </section>

  <div class="sect-bar">
    <nav class="sect-grid" aria-label="Profils de clients">
    ${renderClientTypes(h, pages)}
    </nav>
  </div>

  <div class="container">
  ${renderAccompagnement(h.accompagnement)}
  </div>

  ${renderFinboost(h.finboost)}

  ${renderCoverage(h.coverage)}

  ${renderReussites(h.reussites)}

  ${renderProjectCta(h.projectCta)}

  ${renderAbout(h.about)}

</main>`;
}

export function homepagePage(homepage, pages, site = {}) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="viewport" content="width=device-width, initial-scale=1">
${metaTags(homepage?.seoTitle || `BPCE Finances & Territoires — ${String(homepage?.hero?.title || DEFAULT_HERO.title).replace(/\*\*/g, '')}`, homepage?.seoDescription || homepage?.hero?.text || DEFAULT_HERO.text)}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Ubuntu:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles/site.css?v=20261230b">
</head>
<body>

${header(pages, '', site.navigation)}

${renderHomepage(homepage, pages, site.content)}

${footer(pages, '', site.navigation)}
<script src="nav.js" defer></script>
<script src="reussites-carousel.js" defer></script>
<script src="france-map.js?v=20261001b" defer></script>
</body>
</html>
`;
}

// Assemble la liste complète des pages à partir du socle statique protégé +
// des trois contenus éditables depuis l'admin (Expertises, Secteurs, Guide).
export function buildPages({ guideArticles, expertises, secteurs, content } = {}) {
  const basePages = BASE_PAGES.map(p => {
    const c = pageContent(p.slug, content);
    const extra = {};
    for (const k of ['blocks', 'heroEyebrow', 'heroColor', 'headline']) if (c[k] !== undefined) extra[k] = c[k];
    return { ...p, ...(c.title ? { title: c.title } : {}), ...(c.lead ? { lead: c.lead } : {}), ...(c.image !== undefined ? { image: c.image } : {}), ...extra };
  });
  return [...basePages, ...(expertises || []), ...(secteurs || []), ...(guideArticles || [])];
}
