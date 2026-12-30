import { config } from './config.js';
import { buildPages, page, homepagePage, BASE_PAGES, LEGAL_SLUGS, HERO_COLORS, BLOCK_COLORS, BLOCK_ICONS, DEFAULT_NAVIGATION, DEFAULT_CONTENT, DEFAULT_FINBOOST, DEFAULT_COVERAGE, DEFAULT_PROJECT_CTA, DEFAULT_ABOUT, DEFAULT_ACCOMPAGNEMENT, DEFAULT_HERO, DEFAULT_REUSSITES, REUSSITE_COLORS, HOME_HERO_COLORS } from '../scripts/templates.mjs';
import { migrate, migrateList } from '../scripts/migrations.mjs';

let state = null;

const RESOURCE_KINDS = {
  expertises: { key: 'expertises', section: 'expertise', type: 'expertise', itemNoun: 'cette page' },
  secteurs: { key: 'secteurs', section: 'secteur', type: 'secteur', itemNoun: 'cette page' },
};

function slugify(str) {
  return String(str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- Icônes (SVG inline, aucune dépendance externe) ----------

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9a1 1 0 0 0 1 1H9.5a1 1 0 0 0 1-1v-4a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v4a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-9"/></svg>',
  briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="11" rx="2"/><path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/></svg>',
  building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="10" height="18"/><rect x="14" y="9" width="6" height="12"/><path d="M7 7h1M7 11h1M7 15h1M11 7h1M11 11h1M11 15h1M17 12h1M17 16h1"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16h5.5a2.5 2.5 0 0 1 2.5 2.5z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5.5 4 4L8 20H4v-4z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m5 17 4.5-5 3.5 4 2.5-3 4.5 5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5L16 9.5"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
};

function setStatus(el, text, kind) {
  el.className = 'admin-status' + (kind ? ` admin-status--${kind}` : '');
  const icon = kind === 'ok' ? ICONS.check : kind === 'error' ? ICONS.alert : kind === 'progress' ? ICONS.info : '';
  el.innerHTML = text ? `${icon}<span>${escapeHtml(text)}</span>` : '';
}

function thumbHtml(image) {
  if (!image) return `<div class="admin-card__thumb-wrap"><div class="admin-card__thumb admin-card__thumb--placeholder">${ICONS.image}</div></div>`;
  return `<div class="admin-card__thumb-wrap">
    <div class="admin-card__thumb admin-card__thumb--placeholder">${ICONS.image}</div>
    <img class="admin-card__thumb" src="${escapeHtml(previewUrlFor(image))}" alt="" onerror="this.remove()">
  </div>`;
}

async function fetchJSON(path) {
  const res = await fetch(`${config.siteUrl}/${path}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Impossible de charger ${path} (${res.status})`);
  return res.json();
}

// navigation.json / pages.json peuvent ne pas encore exister en ligne (première
// publication après cette mise à jour) : on repart alors des valeurs par défaut
// des gabarits, identiques au site actuel.
// --- Plusieurs éditeurs, plusieurs onglets : ne jamais écraser une publication ---
// L'admin retient la version publiée de chaque fichier de données au moment
// où elle l'a chargée (contenu + ETag S3). À la publication, si quelqu'un
// d'autre a publié entre-temps, les deux séries de modifications sont
// fusionnées au lieu que l'une écrase l'autre ; l'écriture elle-même est
// conditionnelle (If-Match) pour fermer la fenêtre restante.
const DATA_FILES = {
  'data/guide-articles.json': 'guideArticles',
  'data/evenements.json': 'events',
  'data/expertises.json': 'expertises',
  'data/secteurs.json': 'secteurs',
  'data/homepage.json': 'homepage',
  'data/navigation.json': 'navigation',
  'data/pages.json': 'content',
};
const MIGRATION_OF = { 'data/homepage.json': 'homepage', 'data/navigation.json': 'navigation', 'data/pages.json': 'pages' };
const LIST_MIGRATION_OF = { 'data/expertises.json': 'expertises', 'data/secteurs.json': 'secteurs' };

const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const canonical = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(key => [key, x[key]])) : x));
const same = (a, b) => canonical(a) === canonical(b);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const keyedBySlug = arr => Array.isArray(arr) && arr.length > 0 && arr.every(x => isObj(x) && typeof x.slug === 'string');

// base : version publiée de départ ; mine : version de l'éditeur ;
// theirs : version publiée entre-temps. Ce qui n'a changé que d'un côté est
// repris tel quel ; si le même élément a changé des deux côtés, la version
// de l'éditeur est gardée et le conflit est signalé.
function merge3(base, mine, theirs, path, conflicts) {
  if (same(mine, base)) return clone(theirs);
  if (same(theirs, base) || same(mine, theirs)) return clone(mine);
  if (isObj(mine) && isObj(theirs)) {
    const out = {};
    const b = isObj(base) ? base : {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const v = merge3(b[k], mine[k], theirs[k], path ? `${path}.${k}` : k, conflicts);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if ((keyedBySlug(mine) || keyedBySlug(theirs)) && Array.isArray(mine) && Array.isArray(theirs)) {
    const bySlug = a => new Map((Array.isArray(a) ? a : []).map(x => [x.slug, x]));
    const B = bySlug(base), M = bySlug(mine), T = bySlug(theirs);
    const out = [];
    for (const x of mine) {
      if (!T.has(x.slug) && B.has(x.slug) && same(x, B.get(x.slug))) continue; // supprimé par l'autre, inchangé ici
      const v = T.has(x.slug) ? merge3(B.get(x.slug), x, T.get(x.slug), `${path}[${x.slug}]`, conflicts) : x;
      out.push(clone(v));
    }
    for (const x of theirs) {
      if (M.has(x.slug)) continue;
      if (B.has(x.slug) && same(x, B.get(x.slug))) continue; // supprimé ici, inchangé chez l'autre
      out.push(clone(x)); // ajouté (ou modifié) par l'autre
    }
    return out;
  }
  conflicts.push(path || '(racine)');
  return clone(mine);
}

function migratedCopy(file, data) {
  const copy = clone(data);
  if (MIGRATION_OF[file]) migrate(MIGRATION_OF[file], copy);
  if (LIST_MIGRATION_OF[file]) migrateList(LIST_MIGRATION_OF[file], copy);
  return copy;
}

const normEtag = e => (e ? e.replace(/^W\//, '') : e);

async function fetchJSONMeta(path) {
  const res = await fetch(`${config.siteUrl}/${path}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return { data: null, etag: null, missing: res.status === 403 || res.status === 404 };
  // CloudFront marque l'ETag comme « faible » (W/"…") quand il compresse la
  // réponse ; S3 attend l'ETag fort pour l'écriture conditionnelle.
  return { data: await res.json(), etag: normEtag(res.headers.get('ETag')) };
}

// Avant de publier : intègre ce qui a été publié depuis le chargement de l'admin.
async function mergeRemoteChanges() {
  const merged = [], conflicts = [];
  for (const [file, key] of Object.entries(DATA_FILES)) {
    const remote = await fetchJSONMeta(file);
    if (!remote.data || !remote.etag || remote.etag === state.etags[file]) continue;
    const theirs = migratedCopy(file, remote.data);
    const before = conflicts.length;
    state[key] = merge3(state.base[file], state[key], theirs, file.replace(/^data\/|\.json$/g, ''), conflicts);
    state.base[file] = theirs;
    state.etags[file] = remote.etag;
    merged.push(file);
    if (conflicts.length > before) console.warn('Conflits', file, conflicts.slice(before));
  }
  return { merged, conflicts };
}

async function fetchJSONOrDefault(path, fallback) {
  try {
    return await fetchJSON(path);
  } catch {
    return JSON.parse(JSON.stringify(fallback));
  }
}

// ---------- Brouillon courant ----------

function site() {
  return { navigation: state.navigation, content: state.content };
}

function currentPages() {
  return buildPages({
    guideArticles: state.guideArticles,
    expertises: state.expertises,
    secteurs: state.secteurs,
    content: state.content,
  });
}

// Aperçu : le HTML est généré avec les mêmes gabarits que la publication, puis
// ouvert dans un onglet. Une balise <base> fait pointer CSS, images et liens
// vers le site en ligne ; les photos choisies mais pas encore publiées sont
// remplacées par leur aperçu local.
const PREVIEW_BANNER = `<div style="position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;padding:10px 18px;border-radius:999px;background:#2B1640;color:#fff;font:600 13px/1.3 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);pointer-events:none;">Aperçu du brouillon — non publié. Cliquez sur « Publier » dans l’admin pour mettre le site à jour.</div>`;

function previewHtml(slug) {
  const pages = currentPages();
  let html = slug
    ? page(pages.find(p => p.slug === slug) || pages[0], pages, state.events, site())
    : homepagePage(state.homepage, pages, site());
  const baseHref = `${config.siteUrl}/${slug ? `${slug}/` : ''}`;
  html = html.replace('<head>', `<head>\n<base href="${baseHref}">`).replace('</body>', `${PREVIEW_BANNER}</body>`);
  // Les pages internes référencent les images en « ../images/… » : on remplace
  // le chemin complet, préfixe compris, sinon l'aperçu obtient « ../blob:… »
  // (URL invalide) et la photo nouvellement choisie disparaît.
  for (const [key, file] of pendingUploads) {
    const url = URL.createObjectURL(file);
    html = html.split(`../${key}`).join(url).split(key).join(url);
  }
  return html;
}

// Les liens internes de l'aperçu ouvrent la version brouillon de la page
// visée (et non le site en ligne, qui n'a pas encore les modifications).
function writePreview(win, slug) {
  win.document.open();
  win.document.write(previewHtml(slug));
  win.document.close();
  const siteOrigin = new URL(config.siteUrl).origin;
  win.document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank') return;
    let url;
    try { url = new URL(a.href); } catch { return; }
    if (url.origin !== siteOrigin || url.hash && url.pathname === win.location.pathname) return;
    const target = url.pathname.replace(/^\/+|\/+$/g, '');
    if (target === '') { e.preventDefault(); writePreview(win, null); return; }
    if (currentPages().some(p => p.slug === target)) { e.preventDefault(); writePreview(win, target); win.scrollTo(0, 0); }
  });
}

function openPreview(slug) {
  const win = window.open('', '_blank');
  if (!win) { alert('Le navigateur a bloqué l’ouverture de l’aperçu. Autorisez les fenêtres pop-up pour ce site.'); return; }
  writePreview(win, slug);
}

function previewButton(slug, label = 'Aperçu') {
  return `<button type="button" class="btn" data-preview="${escapeHtml(slug || '')}">${escapeHtml(label)}</button>`;
}

function wirePreviewButtons(container, beforePreview) {
  container.querySelectorAll('[data-preview]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (beforePreview) beforePreview();
      openPreview(btn.dataset.preview || null);
    });
  });
}


// Chaque fichier téléversé reçoit un nom unique : remplacer une photo par une
// autre ne réutilise jamais l'ancien nom, que navigateurs et CDN gardent en cache.
function withStamp(key) {
  return key.replace(/(\.[a-z0-9]+)$/i, `-${Date.now().toString(36)}$1`);
}

// Liens internes vers une page (« slug/ », y compris dans un texte [lien](slug/)).
const slugRef = slug => new RegExp(`(^|[^a-z0-9-])${slug.replace(/[-]/g, '\\-')}/`, 'g');

function countSlugReferences(slug, except) {
  const re = slugRef(slug);
  let n = 0;
  const walk = v => {
    if (v === except) return;
    if (typeof v === 'string') n += (v.match(re) || []).length;
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  [state.navigation, state.homepage, state.content, state.expertises, state.secteurs, state.guideArticles, state.events].forEach(walk);
  return n;
}

// Changement d'adresse d'une page : menus, pied de page, cartes, boutons et
// liens dans les textes suivent automatiquement.
function renameSlugReferences(oldSlug, newSlug) {
  if (!oldSlug || !newSlug || oldSlug === newSlug) return 0;
  const re = slugRef(oldSlug);
  let n = 0;
  const walk = v => {
    if (Array.isArray(v)) { v.forEach((x, i) => { if (typeof x === 'string') { const r = x.replace(re, (m, pre) => { n++; return `${pre}${newSlug}/`; }); v[i] = r; } else walk(x); }); }
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (k === 'slug') continue;
        if (typeof x === 'string') v[k] = x.replace(re, (m, pre) => { n++; return `${pre}${newSlug}/`; });
        else walk(x);
      }
    }
  };
  [state.navigation, state.homepage, state.content, state.expertises, state.secteurs, state.guideArticles, state.events].forEach(walk);
  return n;
}

// Liens internes vers des pages qui n'existent pas, dans le site généré.
function findBrokenLinks(pages) {
  const valid = new Set(pages.map(p => p.slug));
  const statics = new Set(['styles', 'images', 'docs', 'documents', 'admin', 'scripts', 'data']);
  const broken = new Map();
  const scan = (html, from) => {
    for (const m of html.matchAll(/href="(?:\.\.\/)?([a-z0-9][a-z0-9-]*)\/(?:#[^"]*)?"/g)) {
      const slug = m[1];
      if (!valid.has(slug) && !statics.has(slug)) broken.set(slug, (broken.get(slug) || new Set()).add(from || 'accueil'));
    }
  };
  for (const p of pages) scan(page(p, pages, state.events, site()), p.slug);
  scan(homepagePage(state.homepage, pages, site()), '');
  return broken;
}

// ---------- Champs pilotés par chemin (data-path) ----------
// Chaque champ porte le chemin de la valeur qu'il édite dans le brouillon
// (ex. "footer.columns.0.links.2.label"), ce qui évite d'écrire un
// synchroniseur spécifique par formulaire.

function getByPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function setByPath(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur[parts[i]] == null) cur[parts[i]] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function syncPaths(container, draft) {
  container.querySelectorAll('[data-path]').forEach(el => setByPath(draft, el.dataset.path, el.value));
}

function pathField(label, path, value, { rows, hint } = {}) {
  const input = rows
    ? `<textarea rows="${rows}" data-path="${escapeHtml(path)}">${escapeHtml(value ?? '')}</textarea>`
    : `<input type="text" data-path="${escapeHtml(path)}" value="${escapeHtml(value ?? '')}">`;
  return `<label>${escapeHtml(label)}
    ${input}
  </label>${hint ? `<p class="admin-hint">${escapeHtml(hint)}</p>` : ''}`;
}

function itemToolbar(path, index, length) {
  return `<div class="admin-item-toolbar">
    <button type="button" class="btn" data-move="${escapeHtml(path)}.${index}" data-dir="-1" ${index === 0 ? 'disabled' : ''} title="Monter">↑</button>
    <button type="button" class="btn" data-move="${escapeHtml(path)}.${index}" data-dir="1" ${index === length - 1 ? 'disabled' : ''} title="Descendre">↓</button>
    <button type="button" class="btn btn--danger" data-remove="${escapeHtml(path)}.${index}">Retirer</button>
  </div>`;
}

// Boutons génériques d'édition de listes : ajout (data-add + data-template),
// suppression (data-remove) et réordonnancement (data-move + data-dir).
function wireArrayButtons(container, draft, paint, templates) {
  container.querySelectorAll('[data-add]').forEach(btn => {
    btn.addEventListener('click', () => {
      syncPaths(container, draft);
      const arr = getByPath(draft, btn.dataset.add) || [];
      arr.push(JSON.parse(JSON.stringify(templates[btn.dataset.template])));
      setByPath(draft, btn.dataset.add, arr);
      paint();
    });
  });
  container.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      syncPaths(container, draft);
      const parts = btn.dataset.remove.split('.');
      const index = Number(parts.pop());
      getByPath(draft, parts.join('.')).splice(index, 1);
      paint();
    });
  });
  container.querySelectorAll('[data-move]').forEach(btn => {
    btn.addEventListener('click', () => {
      syncPaths(container, draft);
      const parts = btn.dataset.move.split('.');
      const index = Number(parts.pop());
      const arr = getByPath(draft, parts.join('.'));
      const target = index + Number(btn.dataset.dir);
      if (target < 0 || target >= arr.length) return;
      [arr[index], arr[target]] = [arr[target], arr[index]];
      paint();
    });
  });
}

function seoFieldsHtml(draft, prefix = '') {
  const p = prefix ? `${prefix}.` : '';
  return `<p class="admin-hint">Laissés vides, ces champs reprennent le titre et le chapô de la page.</p>
    ${pathField('Titre SEO (balise <title>)', `${p}seoTitle`, getByPath(draft, `${p}seoTitle`))}
    ${pathField('Méta description', `${p}seoDescription`, getByPath(draft, `${p}seoDescription`), { rows: 2 })}`;
}

// ---------- Upload de photos ----------
// Les fichiers choisis ne sont envoyés à S3 qu'au moment de « Publier » —
// on les garde ici en mémoire, prêts à être uploadés.
const pendingUploads = new Map(); // clé S3 -> File

function extOf(file) {
  const m = /\.([a-zA-Z0-9]+)$/.exec(file.name);
  return m ? m[1].toLowerCase() : 'jpg';
}

function previewUrlFor(key) {
  if (!key) return '';
  if (pendingUploads.has(key)) return URL.createObjectURL(pendingUploads.get(key));
  return `${config.siteUrl}/${key}`;
}

// id : préfixe unique pour les éléments DOM de ce champ.
// label : texte affiché à côté de l'aperçu.
// key : clé S3 actuelle de la photo (peut être vide/absente).
function photoFieldHtml(id, label, key) {
  return `<div class="admin-photo-field">
    <img id="${id}-preview" src="${escapeHtml(previewUrlFor(key))}" alt="" ${key ? '' : 'style="visibility:hidden"'} onerror="this.style.visibility='hidden'">
    <div class="admin-photo-field__info">
      <span>${escapeHtml(label)}</span>
      <div class="admin-photo-field__actions">
        <label class="btn btn--small">${ICONS.upload}<span>Téléverser</span><input type="file" id="${id}-input" accept="image/*" hidden></label>
        <button type="button" class="btn btn--small" id="${id}-pick">${ICONS.image}<span>Médiathèque</span></button>
        <button type="button" class="btn btn--small btn--danger" id="${id}-clear">Retirer</button>
      </div>
    </div>
  </div>`;
}

// computeKey(ext) : calcule la clé S3 définitive pour le fichier choisi.
// onSelected(key) : appelé après sélection (téléversement, choix dans la
// médiathèque ou retrait — clé vide), pour que l'appelant mette à jour son
// brouillon.
function wirePhotoField(id, computeKey, onSelected) {
  const input = document.getElementById(`${id}-input`);
  if (!input) return;
  const preview = document.getElementById(`${id}-preview`);
  const show = key => {
    preview.src = previewUrlFor(key);
    preview.style.visibility = key ? '' : 'hidden';
    onSelected(key);
  };
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    const key = withStamp(computeKey(extOf(file)));
    pendingUploads.set(key, file);
    pendingDeletes.delete(key);
    show(key);
  });
  document.getElementById(`${id}-pick`).addEventListener('click', () => openMediaPicker(show));
  document.getElementById(`${id}-clear`).addEventListener('click', () => {
    input.value = '';
    show('');
  });
}

// ---------- Éditeur de texte (mise en forme légère) ----------
// Les zones de texte longues reçoivent une barre d'outils qui insère la
// syntaxe comprise par richText() dans les gabarits : **gras**, *italique*,
// [lien](url). Les retours à la ligne sont conservés à l'affichage.

const PLAIN_TEXTAREA = el => /seo/i.test(el.id) || /seoDescription$/.test(el.dataset.path || '');

function wrapSelection(ta, before, after, placeholder) {
  const { selectionStart: start, selectionEnd: end, value } = ta;
  const selected = value.slice(start, end) || placeholder;
  ta.value = value.slice(0, start) + before + selected + after + value.slice(end);
  ta.focus();
  ta.setSelectionRange(start + before.length, start + before.length + selected.length);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}

function enhanceTextarea(ta) {
  if (ta.dataset.rte || PLAIN_TEXTAREA(ta)) return;
  ta.dataset.rte = '1';
  const bar = document.createElement('div');
  bar.className = 'admin-rte-toolbar';
  bar.innerHTML = `
    <button type="button" data-rte="bold" title="Gras (Ctrl+B)"><strong>G</strong></button>
    <button type="button" data-rte="italic" title="Italique (Ctrl+I)"><em>I</em></button>
    <button type="button" data-rte="link" title="Lien (Ctrl+K)">Lien</button>
    <span class="admin-rte-toolbar__hint">Entrée = retour à la ligne</span>`;
  const actions = {
    bold: () => wrapSelection(ta, '**', '**', 'texte en gras'),
    italic: () => wrapSelection(ta, '*', '*', 'texte en italique'),
    link: () => {
      const url = prompt('Adresse du lien (ex. contact/ ou https://…)');
      if (url) wrapSelection(ta, '[', `](${url.trim()})`, 'libellé du lien');
    },
  };
  bar.querySelectorAll('[data-rte]').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', e => { e.preventDefault(); actions[btn.dataset.rte](); });
  });
  ta.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = { b: 'bold', i: 'italic', k: 'link' }[e.key.toLowerCase()];
    if (k) { e.preventDefault(); actions[k](); }
  });
  ta.classList.add('admin-rte-textarea');
  ta.parentNode.insertBefore(bar, ta);
}

// Les listes de pages reçoivent un champ de recherche instantanée.
function enhanceList(list) {
  if (list.dataset.search || list.querySelectorAll('.admin-card').length < 4) return;
  list.dataset.search = '1';
  const box = document.createElement('label');
  box.className = 'admin-search';
  box.innerHTML = `${ICONS.search}<input type="search" placeholder="Rechercher…" aria-label="Rechercher">`;
  const input = box.querySelector('input');
  const empty = document.createElement('p');
  empty.className = 'admin-empty';
  empty.textContent = 'Aucun résultat.';
  empty.hidden = true;
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    list.querySelectorAll('.admin-card').forEach(card => {
      const match = !q || card.textContent.toLowerCase().includes(q);
      card.hidden = !match;
      if (match) shown++;
    });
    empty.hidden = shown > 0;
  });
  list.parentNode.insertBefore(box, list);
  list.appendChild(empty);
}

function enhanceAll(root) {
  root.querySelectorAll('textarea:not([data-rte])').forEach(enhanceTextarea);
  root.querySelectorAll('.admin-list:not([data-search])').forEach(enhanceList);
}

let textareaObserver = null;
function enhanceTextareas(root) {
  enhanceAll(root);
  if (textareaObserver) textareaObserver.disconnect();
  textareaObserver = new MutationObserver(() => enhanceAll(root));
  textareaObserver.observe(root, { childList: true, subtree: true });
}

// ---------- Médiathèque ----------
// Liste des images du bucket (préfixe images/), complétée par les fichiers
// en attente de publication. Les suppressions ne sont appliquées sur S3
// qu'au moment de « Publier », comme les téléversements.

const pendingDeletes = new Set(); // clés S3 à supprimer à la publication
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|svg|avif)$/i;

async function loadMedia() {
  const referenced = [...new Set(allDataText().match(/images\/[^"'\s)]+/g) || [])];
  let items;
  let listError = null;
  try {
    const { S3Client, ListObjectsV2Command } = await import('https://cdn.jsdelivr.net/npm/@aws-sdk/client-s3@3/+esm');
    const s3 = new S3Client({ region: config.region, credentials: state.credentials });
    items = [];
    let token;
    do {
      const res = await s3.send(new ListObjectsV2Command({ Bucket: config.bucket, Prefix: 'images/', ContinuationToken: token }));
      for (const o of res.Contents || []) {
        if (IMAGE_EXT.test(o.Key)) items.push({ key: o.Key, size: o.Size, date: o.LastModified });
      }
      token = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (token);
  } catch (err) {
    console.warn(err);
    listError = err;
    items = referenced.filter(k => IMAGE_EXT.test(k)).map(key => ({ key }));
  }
  let staticText = '';
  try {
    // Gabarits, scripts et feuilles de style du site : une image qu'ils
    // utilisent (ex. la carte de France chargée par france-map.js) ne doit
    // jamais pouvoir être supprimée depuis la médiathèque.
    const texts = await Promise.all(['scripts/templates.mjs', 'styles/site.css', 'styles/tokens.css', 'styles/components.css', 'france-map.js', 'nav.js', 'reussites-carousel.js', 'reussites-filtres.js', 'temoignages-carrousel.js'].map(f =>
      fetch(`${config.siteUrl}/${f}`, { cache: 'no-store' }).then(r => (r.ok ? r.text() : ''))));
    staticText = texts.join('\n');
  } catch { /* ignoré : seules les données JSON servent alors au calcul d'usage */ }
  state.media = { items, listError, staticText };
}

function allDataText() {
  return JSON.stringify([state.homepage, state.navigation, state.content, state.expertises, state.secteurs, state.guideArticles, state.events]);
}

function mediaItems() {
  const known = new Set(state.media.items.map(i => i.key));
  const pending = [...pendingUploads.keys()].filter(k => !known.has(k)).map(key => ({ key, size: pendingUploads.get(key).size, pending: true }));
  return [...pending, ...state.media.items.map(i => ({ ...i, pending: pendingUploads.has(i.key) }))]
    .filter(i => !pendingDeletes.has(i.key));
}

function mediaUsage(key) {
  const data = allDataText();
  const inData = data.split(`"${key}"`).length - 1;
  const inStatic = state.media?.staticText.includes(key) ? 1 : 0;
  return inData + inStatic;
}

function formatSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}

function uploadKeyFor(file) {
  const base = slugify(file.name.replace(/\.[^.]+$/, '')) || 'photo';
  return `images/uploads/${base}-${Math.random().toString(36).slice(2, 7)}.${extOf(file)}`;
}

function addMediaFiles(files) {
  const keys = [];
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const key = uploadKeyFor(file);
    pendingUploads.set(key, file);
    keys.push(key);
  }
  if (keys.length) { state.dirty = true; updateDirtyBadge(); }
  return keys;
}

function mediaGridHtml(items, { picker = false } = {}) {
  if (!items.length) return '<p class="admin-hint">Aucune photo trouvée.</p>';
  return `<div class="admin-media-grid">${items.map(i => {
    const used = mediaUsage(i.key);
    const name = i.key.split('/').pop();
    return `<figure class="admin-media-card" data-key="${escapeHtml(i.key)}">
      <button type="button" class="admin-media-card__thumb" ${picker ? `data-choose="${escapeHtml(i.key)}"` : `data-open="${escapeHtml(i.key)}"`} title="${escapeHtml(i.key)}">
        <img src="${escapeHtml(previewUrlFor(i.key))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
      </button>
      <figcaption>
        <span class="admin-media-card__name" title="${escapeHtml(i.key)}">${escapeHtml(name)}</span>
        <span class="admin-media-card__meta">
          ${i.pending ? '<span class="admin-chip admin-chip--warn">À publier</span>' : ''}
          ${used ? `<span class="admin-chip">Utilisée${used > 1 ? ` ×${used}` : ''}</span>` : '<span class="admin-chip admin-chip--muted">Non utilisée</span>'}
          <span>${formatSize(i.size)}</span>
        </span>
        ${picker ? '' : `<span class="admin-media-card__actions">
          <button type="button" class="icon-btn" data-copy="${escapeHtml(i.key)}" title="Copier le chemin">${ICONS.file}</button>
          <button type="button" class="icon-btn icon-btn--danger" data-delete="${escapeHtml(i.key)}" title="Supprimer">${ICONS.trash}</button>
        </span>`}
      </figcaption>
    </figure>`;
  }).join('')}</div>`;
}

function filterMedia(items, query) {
  const q = query.trim().toLowerCase();
  return q ? items.filter(i => i.key.toLowerCase().includes(q)) : items;
}

function dropZoneHtml(id) {
  return `<label class="admin-dropzone" id="${id}">
    ${ICONS.upload}
    <span><strong>Glissez-déposez vos photos ici</strong> ou cliquez pour les choisir</span>
    <input type="file" accept="image/*" multiple hidden>
  </label>`;
}

function wireDropZone(zone, onFiles) {
  const input = zone.querySelector('input');
  input.addEventListener('change', () => { onFiles([...input.files]); input.value = ''; });
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('is-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('is-over');
    onFiles([...e.dataTransfer.files]);
  });
}

async function renderMediaLibrary(content) {
  if (!state.media) {
    content.innerHTML = '<p class="admin-hint">Chargement de la médiathèque…</p>';
    await loadMedia();
    if (state.view.tab !== 'medias') return;
  }
  let query = '';

  function paint() {
    const items = filterMedia(mediaItems(), query);
    content.innerHTML = `
      <h2 class="admin-section-title">Médiathèque</h2>
      <p class="admin-hint">Toutes les photos du site. Ajoutez-en, supprimez celles qui ne servent plus, puis cliquez « Publier » en haut pour appliquer les changements.</p>
      ${state.media.listError ? '<p class="admin-status admin-status--error">Liste complète du stockage indisponible (droit « ListBucket » manquant) — seules les photos utilisées par le site sont affichées.</p>' : ''}
      <p id="media-status" class="admin-status"></p>
      ${dropZoneHtml('media-drop')}
      <input type="search" id="media-search" class="admin-media-search" placeholder="Rechercher une photo…" value="${escapeHtml(query)}">
      <p class="admin-hint">${items.length} photo(s)</p>
      ${mediaGridHtml(items)}`;

    const search = document.getElementById('media-search');
    search.addEventListener('input', () => {
      query = search.value;
      const pos = search.selectionStart;
      paint();
      const s2 = document.getElementById('media-search');
      s2.focus();
      s2.setSelectionRange(pos, pos);
    });
    wireDropZone(document.getElementById('media-drop'), files => {
      const keys = addMediaFiles(files);
      paint();
      if (keys.length) setStatus(document.getElementById('media-status'), `${keys.length} photo(s) ajoutée(s) — cliquez « Publier » pour les mettre en ligne.`, 'ok');
    });
    content.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', () => window.open(previewUrlFor(btn.dataset.open), '_blank')));
    content.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        setStatus(document.getElementById('media-status'), `Chemin copié : ${btn.dataset.copy}`, 'ok');
      } catch {
        prompt('Chemin de la photo :', btn.dataset.copy);
      }
    }));
    content.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.delete;
      const statusEl = document.getElementById('media-status');
      if (mediaUsage(key)) {
        setStatus(statusEl, 'Cette photo est utilisée sur le site : remplacez-la ou retirez-la de la page concernée avant de la supprimer.', 'error');
        return;
      }
      if (!confirm(`Supprimer définitivement « ${key.split('/').pop()} » ?`)) return;
      if (pendingUploads.has(key) && !state.media.items.some(i => i.key === key)) {
        pendingUploads.delete(key);
      } else {
        pendingUploads.delete(key);
        pendingDeletes.add(key);
        state.dirty = true;
        updateDirtyBadge();
      }
      paint();
      setStatus(document.getElementById('media-status'), 'Photo supprimée — cliquez « Publier » pour appliquer.', 'ok');
    }));
    const countEl = document.querySelector('[data-tab="medias"] .admin-nav-item__count');
    if (countEl) countEl.textContent = mediaItems().length;
  }
  paint();
}

// ---------- Documents (PDF à adresse fixe) ----------
// Comme dans WordPress : chaque PDF a une adresse stable
// (…/documents/nom.pdf) ; « Remplacer » envoie un nouveau fichier sous la
// même adresse, si bien que tous les liens existants (site, e-mails, réseaux)
// mènent au nouveau PDF. Ces actions sont immédiates (sans « Publier ») et ne
// concernent que le dossier documents/, que le déploiement ne touche jamais.

const DOCS_PREFIX = 'documents/';

async function s3Client() {
  const mod = await import('https://cdn.jsdelivr.net/npm/@aws-sdk/client-s3@3/+esm');
  const s3 = new mod.S3Client({
    region: config.region,
    credentials: state.credentials,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
  return { s3, ...mod };
}

async function loadDocuments() {
  const { s3, ListObjectsV2Command } = await s3Client();
  const items = [];
  let token;
  do {
    const res = await s3.send(new ListObjectsV2Command({ Bucket: config.bucket, Prefix: DOCS_PREFIX, ContinuationToken: token }));
    for (const o of res.Contents || []) {
      if (/\.pdf$/i.test(o.Key)) items.push({ key: o.Key, size: o.Size, date: o.LastModified });
    }
    token = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (token);
  items.sort((a, b) => a.key.localeCompare(b.key, 'fr', { numeric: true }));
  state.documents = items;
  return items;
}

async function putDocument(key, file) {
  const { s3, PutObjectCommand } = await s3Client();
  await s3.send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    Body: new Uint8Array(await file.arrayBuffer()),
    ContentType: 'application/pdf',
    // revalidé à chaque consultation : un PDF remplacé est servi aussitôt
    CacheControl: 'no-cache',
  }));
  await invalidatePaths([`/${key}`]);
}

async function invalidatePaths(paths) {
  try {
    const { CloudFrontClient, CreateInvalidationCommand } = await import('https://cdn.jsdelivr.net/npm/@aws-sdk/client-cloudfront@3/+esm');
    const cf = new CloudFrontClient({ region: config.region, credentials: state.credentials });
    await cf.send(new CreateInvalidationCommand({
      DistributionId: config.cloudfrontDistributionId,
      InvalidationBatch: { CallerReference: `${Date.now()}-${Math.random()}`, Paths: { Quantity: paths.length, Items: paths } },
    }));
  } catch (err) { console.warn(err); }
}

function documentUsage(key) {
  return allDataText().split(key).length - 1;
}

function pdfName(file) {
  return (slugify(String(file.name || '').replace(/\.pdf$/i, '')) || 'document') + '.pdf';
}

async function renderDocuments(content) {
  content.innerHTML = '<p class="admin-hint">Chargement des documents…</p>';
  let error = null;
  try { await loadDocuments(); } catch (err) { console.warn(err); error = err; state.documents = state.documents || []; }
  if (state.view.tab !== 'documents') return;
  let query = '';

  function paint(msg, kind) {
    const q = query.trim().toLowerCase();
    const items = state.documents.filter(d => !q || d.key.toLowerCase().includes(q));
    content.innerHTML = `
      <h2 class="admin-section-title">Documents (PDF)</h2>
      <p class="admin-hint">Chaque PDF a une adresse fixe, à coller dans un lien ou un champ « PDF » (bouton « Copier le lien »). Pour mettre à jour un document, cliquez « Remplacer » : l’adresse ne change pas, tous les liens existants mènent au nouveau fichier. Ces actions sont immédiates, sans passer par « Publier ».</p>
      ${error ? '<p class="admin-status admin-status--error">La liste des documents n’a pas pu être lue (droits manquants ou session expirée). Rechargez la page.</p>' : ''}
      <p id="docs-status" class="admin-status"></p>
      <div class="admin-form-row">
        <label class="btn btn-primary admin-file-btn">${ICONS.upload}<span>Ajouter un PDF</span><input type="file" accept="application/pdf" id="docs-add" multiple hidden></label>
        <input type="text" id="docs-folder" placeholder="Dossier (facultatif, ex. formations/2027)" value="${escapeHtml(paint.folder || '')}">
      </div>
      <input type="search" id="docs-search" class="admin-media-search" placeholder="Rechercher un document…" value="${escapeHtml(query)}">
      <p class="admin-hint">${items.length} document(s)</p>
      <div class="admin-docs">
        ${items.map(d => {
          const used = documentUsage(d.key);
          return `<div class="admin-doc">
          <div class="admin-doc__icon">${ICONS.file}</div>
          <div class="admin-doc__main">
            <a class="admin-doc__name" href="${escapeHtml(`${config.siteUrl}/${d.key}`)}" target="_blank" rel="noopener">${escapeHtml(d.key.slice(DOCS_PREFIX.length))}</a>
            <span class="admin-doc__meta">${escapeHtml(formatSize(d.size))}${d.date ? ` · mis à jour le ${escapeHtml(new Date(d.date).toLocaleDateString('fr-FR'))}` : ''} · ${used ? `utilisé ${used} fois sur le site` : 'non utilisé sur le site'}</span>
            <code class="admin-doc__url">${escapeHtml(d.key)}</code>
          </div>
          <div class="admin-doc__actions">
            <button type="button" class="btn btn--small" data-doc-copy="${escapeHtml(d.key)}">Copier le lien</button>
            <button type="button" class="btn btn--small" data-doc-copy-full="${escapeHtml(`${config.siteUrl}/${d.key}`)}">Copier l’adresse complète</button>
            <label class="btn btn--small admin-file-btn">${ICONS.upload}<span>Remplacer</span><input type="file" accept="application/pdf" data-doc-replace="${escapeHtml(d.key)}" hidden></label>
            <button type="button" class="btn btn--small btn--danger" data-doc-delete="${escapeHtml(d.key)}">${ICONS.trash}<span>Supprimer</span></button>
          </div>
        </div>`;
        }).join('') || '<p class="admin-hint">Aucun document pour le moment.</p>'}
      </div>`;
    if (msg) setStatus(document.getElementById('docs-status'), msg, kind);

    const search = document.getElementById('docs-search');
    search.addEventListener('input', () => {
      query = search.value;
      const pos = search.selectionStart;
      paint();
      const s2 = document.getElementById('docs-search');
      s2.focus();
      s2.setSelectionRange(pos, pos);
    });
    const folderEl = document.getElementById('docs-folder');
    folderEl.addEventListener('input', () => { paint.folder = folderEl.value; });
    const status = () => document.getElementById('docs-status');

    document.getElementById('docs-add').addEventListener('change', async e => {
      const files = [...e.target.files].filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name));
      if (!files.length) return;
      const folder = String(paint.folder || '').split('/').map(x => slugify(x)).filter(Boolean).join('/');
      try {
        for (const file of files) {
          let key = `${DOCS_PREFIX}${folder ? `${folder}/` : ''}${pdfName(file)}`;
          if (state.documents.some(d => d.key === key)) {
            if (!confirm(`« ${key.slice(DOCS_PREFIX.length)} » existe déjà. Le remplacer par ce fichier (même adresse) ?\n\nAnnuler = l’ajouter sous un autre nom.`)) {
              let n = 2;
              while (state.documents.some(d => d.key === key.replace(/\.pdf$/, `-${n}.pdf`))) n++;
              key = key.replace(/\.pdf$/, `-${n}.pdf`);
            }
          }
          setStatus(status(), `Envoi de ${file.name}…`, 'progress');
          await putDocument(key, file);
        }
        await loadDocuments();
        paint(`${files.length} document(s) en ligne.`, 'ok');
      } catch (err) {
        console.error(err);
        paint(`Échec de l’envoi : ${err && err.message ? err.message : err}`, 'error');
      }
    });
    content.querySelectorAll('[data-doc-replace]').forEach(input => input.addEventListener('change', async () => {
      const file = input.files[0];
      const key = input.dataset.docReplace;
      if (!file) return;
      if (!confirm(`Remplacer « ${key.slice(DOCS_PREFIX.length)} » par « ${file.name} » ?\nL’adresse reste la même : tous les liens mèneront au nouveau fichier.`)) { input.value = ''; return; }
      try {
        setStatus(status(), `Remplacement de ${key.slice(DOCS_PREFIX.length)}…`, 'progress');
        await putDocument(key, file);
        await loadDocuments();
        paint(`Document remplacé — même adresse : ${key}`, 'ok');
      } catch (err) {
        console.error(err);
        paint(`Échec du remplacement : ${err && err.message ? err.message : err}`, 'error');
      }
    }));
    const copy = async (text, label) => {
      try { await navigator.clipboard.writeText(text); setStatus(status(), `${label} copié : ${text}`, 'ok'); }
      catch { prompt(`${label} :`, text); }
    };
    content.querySelectorAll('[data-doc-copy]').forEach(b => b.addEventListener('click', () => copy(b.dataset.docCopy, 'Lien')));
    content.querySelectorAll('[data-doc-copy-full]').forEach(b => b.addEventListener('click', () => copy(b.dataset.docCopyFull, 'Adresse')));
    content.querySelectorAll('[data-doc-delete]').forEach(b => b.addEventListener('click', async () => {
      const key = b.dataset.docDelete;
      const used = documentUsage(key);
      if (used) { setStatus(status(), 'Ce document est utilisé sur le site : retirez d’abord le lien des pages concernées (ou utilisez « Remplacer »).', 'error'); return; }
      if (!confirm(`Supprimer définitivement « ${key.slice(DOCS_PREFIX.length)} » ? Les liens envoyés par e-mail ou publiés ailleurs ne fonctionneront plus.`)) return;
      try {
        const { s3, DeleteObjectCommand } = await s3Client();
        await s3.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
        await invalidatePaths([`/${key}`]);
        await loadDocuments();
        paint('Document supprimé.', 'ok');
      } catch (err) {
        console.error(err);
        paint(`Échec de la suppression : ${err && err.message ? err.message : err}`, 'error');
      }
    }));
  }
  paint();
}

async function openMediaPicker(onChoose) {
  const overlay = document.createElement('div');
  overlay.className = 'admin-modal';
  overlay.innerHTML = `<div class="admin-modal__dialog" role="dialog" aria-modal="true" aria-label="Choisir une photo">
    <div class="admin-modal__header">
      <h3>Choisir une photo</h3>
      <button type="button" class="icon-btn" data-close title="Fermer">✕</button>
    </div>
    <div class="admin-modal__body"><p class="admin-hint">Chargement…</p></div>
  </div>`;
  document.body.appendChild(overlay);
  const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  overlay.addEventListener('click', e => { if (e.target === overlay || e.target.closest('[data-close]')) close(); });
  if (!state.media) await loadMedia();
  const body = overlay.querySelector('.admin-modal__body');
  let query = '';

  function paint() {
    body.innerHTML = `${dropZoneHtml('picker-drop')}
      <input type="search" class="admin-media-search" placeholder="Rechercher une photo…" value="${escapeHtml(query)}">
      ${mediaGridHtml(filterMedia(mediaItems(), query), { picker: true })}`;
    const search = body.querySelector('input[type="search"]');
    search.addEventListener('input', () => {
      query = search.value;
      const pos = search.selectionStart;
      paint();
      const s2 = body.querySelector('input[type="search"]');
      s2.focus();
      s2.setSelectionRange(pos, pos);
    });
    wireDropZone(body.querySelector('#picker-drop'), files => {
      const [key] = addMediaFiles(files);
      if (key) { close(); onChoose(key); }
    });
    body.querySelectorAll('[data-choose]').forEach(btn => btn.addEventListener('click', () => {
      close();
      onChoose(btn.dataset.choose);
    }));
  }
  paint();
}

// ---------- Point d'entrée ----------

export async function mountAdmin(root, { user, credentials, signOut, reauth }) {
  state = {
    user, credentials, reauth,
    guideArticles: [], events: [], expertises: [], secteurs: [], homepage: {},
    navigation: null, content: null,
    originalPageSlugs: new Set(),
    view: { tab: 'accueil' },
    dirty: false,
    media: null,
    documents: null,
  };

  root.innerHTML = `<div class="admin-login"><p>Chargement des données…</p></div>`;

  try {
    const files = Object.keys(DATA_FILES);
    const metas = await Promise.all(files.map(fetchJSONMeta));
    const fallbacks = { 'data/navigation.json': DEFAULT_NAVIGATION, 'data/pages.json': DEFAULT_CONTENT };
    metas.forEach((m, i) => {
      if (!m.data && !fallbacks[files[i]]) throw new Error(`Impossible de charger ${files[i]}`);
    });
    const [guideArticles, events, expertises, secteurs, homepage, navigation, content] = metas.map((m, i) => m.data || clone(fallbacks[files[i]]));
    state.etags = Object.fromEntries(files.map((f, i) => [f, metas[i].etag]));
    state.navigation = navigation;
    state.content = content;
    state.guideArticles = guideArticles;
    state.events = events;
    state.expertises = expertises;
    state.secteurs = secteurs;
    migrate('homepage', homepage);
    migrate('navigation', navigation);
    migrate('pages', content);
    migrateList('expertises', expertises);
    migrateList('secteurs', secteurs);
    state.homepage = homepage;
    state.originalPageSlugs = new Set([...guideArticles, ...expertises, ...secteurs].map(x => x.slug));
    // Version de départ (après migrations) : référence des fusions.
    state.base = Object.fromEntries(Object.entries(DATA_FILES).map(([f, k]) => [f, clone(state[k])]));
    state.originalPartnerImages = new Set((homepage.partners || []).map(p => p.image).filter(Boolean));
  } catch (err) {
    root.innerHTML = `<div class="admin-login"><p class="admin-error">Erreur de chargement : ${escapeHtml(err.message)}</p></div>`;
    return;
  }

  window.addEventListener('beforeunload', e => {
    if (state.dirty || state.formTouched) { e.preventDefault(); e.returnValue = ''; }
  });

  render(root, signOut);
  offerDraftRestore(root, signOut);
}

function offerDraftRestore(root, signOut) {
  const draft = readLocalDraft();
  if (!draft || !draft.data) return;
  const el = document.getElementById('publish-status');
  if (!el) return;
  const when = new Date(draft.savedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  el.className = 'admin-status admin-status--warn';
  el.innerHTML = `<strong>Modifications non publiées retrouvées</strong> (enregistrées sur ce navigateur le ${escapeHtml(when)}). Les restaurer pour les relire puis les publier ?
    <button type="button" class="btn btn-primary btn--small" id="draft-restore">Restaurer</button>
    <button type="button" class="btn btn--small" id="draft-discard">Ignorer</button>`;
  document.getElementById('draft-restore').addEventListener('click', () => {
    if (!draft.base) {
      if (!confirm('Ce brouillon date d’une ancienne version de l’admin : le restaurer remplacera tout ce qui a été publié depuis. Continuer ?')) return;
      Object.assign(state, draft.data);
    } else {
      // Fusion : seules les modifications du brouillon sont reprises, ce qui a
      // été publié depuis (par vous ou quelqu'un d'autre) est conservé.
      const conflicts = [];
      for (const [file, key] of Object.entries(DATA_FILES)) {
        if (!(key in draft.data)) continue;
        state[key] = merge3(draft.base[file], draft.data[key], state[key], file.replace(/^data\/|\.json$/g, ''), conflicts);
      }
      if (conflicts.length) console.warn('Conflits à la restauration', conflicts);
    }
    state.dirty = true;
    render(root, signOut);
  });
  document.getElementById('draft-discard').addEventListener('click', () => {
    if (!confirm('Supprimer définitivement ces modifications non publiées ?')) return;
    clearLocalDraft();
    el.className = 'admin-status';
    el.textContent = '';
  });
}

const NAV_ITEMS = [
  { id: 'accueil', group: 'Pages', icon: 'home', label: 'Page d’accueil', count: () => null },
  { id: 'pages', group: 'Pages', icon: 'file', label: 'Pages de base', count: () => BASE_PAGES.length },
  { id: 'expertises', group: 'Pages', icon: 'briefcase', label: 'Expertises', count: () => state.expertises.length },
  { id: 'secteurs', group: 'Pages', icon: 'building', label: 'Secteurs', count: () => state.secteurs.length },
  { id: 'guide', group: 'Contenus', icon: 'book', label: 'Guide', count: () => state.guideArticles.length },
  { id: 'evenements', group: 'Contenus', icon: 'calendar', label: 'Événements', count: () => state.events.length },
  { id: 'medias', group: 'Contenus', icon: 'image', label: 'Médiathèque', count: () => (state.media ? mediaItems().length : null) },
  { id: 'documents', group: 'Contenus', icon: 'file', label: 'Documents (PDF)', count: () => (state.documents ? state.documents.length : null) },
  { id: 'structure', group: 'Site', icon: 'menu', label: 'Menu et pied de page', count: () => null },
];

function render(root, signOut) {
  const email = state.user.profile?.email || '';
  const current = NAV_ITEMS.find(t => t.id === state.view.tab) || NAV_ITEMS[0];
  const groups = [...new Set(NAV_ITEMS.map(t => t.group))];
  root.innerHTML = `
    <div class="admin-app">
      <aside class="admin-sidebar">
        <div class="admin-sidebar__brand">
          <span class="admin-sidebar__brand-mark">FT</span>
          <span><strong>Finances &amp; Territoires</strong><small>Administration</small></span>
        </div>
        <nav class="admin-sidebar-nav">
          ${groups.map(g => `<div class="admin-nav-group">
            <div class="admin-nav-group__label">${escapeHtml(g)}</div>
            ${NAV_ITEMS.filter(t => t.group === g).map(t => {
              const count = t.count();
              return `<button class="admin-nav-item${state.view.tab === t.id ? ' is-active' : ''}" data-tab="${t.id}">
                ${ICONS[t.icon]}<span>${escapeHtml(t.label)}</span>${count !== null ? `<span class="admin-nav-item__count">${count}</span>` : ''}
              </button>`;
            }).join('')}
          </div>`).join('')}
        </nav>
        <div class="admin-sidebar__footer">
          <a class="admin-sidebar__site-link" href="${escapeHtml(config.siteUrl)}/" target="_blank" rel="noopener">${ICONS.external}<span>Voir le site</span></a>
          <div class="admin-user">
            <span class="admin-user__avatar">${escapeHtml((email[0] || '?').toUpperCase())}</span>
            <span class="admin-user__email" title="${escapeHtml(email)}">${escapeHtml(email)}</span>
            <button id="signOut" class="icon-btn" title="Se déconnecter" aria-label="Se déconnecter">${ICONS.logout}</button>
          </div>
        </div>
      </aside>
      <div class="admin-shell">
        <header class="admin-topbar">
          <div class="admin-topbar__title">
            <span class="admin-topbar__crumb">${escapeHtml(current.group)}</span>
            <span class="admin-topbar__sep">/</span>
            <span>${escapeHtml(current.label)}</span>
          </div>
          <div class="admin-topbar__actions">
            <span id="dirty-badge" class="admin-badge" hidden><span class="admin-badge__dot"></span>Modifications non publiées</span>
            <button id="preview-btn" class="btn">${ICONS.eye}<span>Aperçu</span></button>
            <button id="publish-btn" class="btn btn-primary">${ICONS.upload}<span>Publier</span></button>
          </div>
        </header>
        <main class="admin-main">
          <p id="publish-status" class="admin-status"></p>
          <div id="tab-content"></div>
        </main>
      </div>
    </div>`;

  document.getElementById('signOut').addEventListener('click', () => signOut());
  document.getElementById('publish-btn').addEventListener('click', () => publish(root, signOut));
  // Une page est ouverte dans l'éditeur : on prévisualise celle-ci (avec ses
  // modifications en cours), sinon la page d'accueil.
  document.getElementById('preview-btn').addEventListener('click', () => {
    const formPreview = document.querySelector('#tab-content form [data-preview]');
    if (formPreview) formPreview.click();
    else openPreview(null);
  });
  root.addEventListener('input', e => { if (e.target.closest('#tab-content form')) state.formTouched = true; });
  enhanceTextareas(root);
  root.querySelectorAll('.admin-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      state.view = { tab: btn.dataset.tab };
      render(root, signOut);
    });
  });
  updateDirtyBadge();

  const content = document.getElementById('tab-content');
  if (state.view.tab === 'accueil') renderHomepageForm(content);
  else if (state.view.tab === 'structure') renderNavigationForm(content);
  else if (state.view.tab === 'pages') renderBasePagesList(content, root, signOut);
  else if (state.view.tab === 'expertises') renderResourceList(RESOURCE_KINDS.expertises, content, root, signOut);
  else if (state.view.tab === 'secteurs') renderResourceList(RESOURCE_KINDS.secteurs, content, root, signOut);
  else if (state.view.tab === 'guide') renderGuideList(content, root, signOut);
  else if (state.view.tab === 'medias') renderMediaLibrary(content);
  else if (state.view.tab === 'documents') renderDocuments(content);
  else renderEventsList(content, root, signOut);
}

// Brouillon local : tant que « Publier » n'a pas été cliqué, les
// modifications n'existent que dans cet onglet. On les garde aussi dans le
// navigateur pour pouvoir les restaurer après un rechargement ou une
// fermeture accidentelle (les photos non publiées, elles, ne sont pas gardées).
const DRAFT_KEY = 'ft-admin-draft-v1';
const draftPayload = () => ({
  savedAt: Date.now(),
  base: state.base,
  data: {
    guideArticles: state.guideArticles, events: state.events, expertises: state.expertises,
    secteurs: state.secteurs, homepage: state.homepage, navigation: state.navigation, content: state.content,
  },
});

function saveLocalDraft() {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draftPayload())); } catch { /* stockage indisponible */ }
}
function clearLocalDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* stockage indisponible */ }
}
function readLocalDraft() {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch { return null; }
}

function showUnpublishedNotice() {
  const el = document.getElementById('publish-status');
  if (!el) return;
  el.className = 'admin-status admin-status--warn';
  el.innerHTML = `<strong>Enregistré, mais pas encore en ligne.</strong> Les modifications ne sont visibles sur le site qu’après avoir cliqué sur « Publier ». <button type="button" class="btn btn-primary btn--small" id="publish-now">Publier maintenant</button>`;
  document.getElementById('publish-now').addEventListener('click', () => document.getElementById('publish-btn').click());
}

function updateDirtyBadge() {
  const badge = document.getElementById('dirty-badge');
  if (badge) badge.hidden = !state.dirty;
  if (state.dirty) {
    saveLocalDraft();
    const el = document.getElementById('publish-status');
    if (el && !/progress|error/.test(el.className)) showUnpublishedNotice();
  }
}

// ---------- Onglet Accueil ----------
// Un seul grand formulaire, organisé en sections repliables (<details>) pour
// rester lisible malgré le nombre de champs — chaque section correspond à
// un bloc visible de la page d'accueil, dans l'ordre où il apparaît.

function renderHomepageForm(content) {
  const draft = JSON.parse(JSON.stringify(state.homepage));
  // Garantit que les tableaux à taille fixe ont bien 3 entrées, même sur
  // d'anciennes données incomplètes.
  const fill3 = (arr, empty) => { arr = arr || []; while (arr.length < 3) arr.push({ ...empty }); return arr.slice(0, 3); };
  draft.introCards = fill3(draft.introCards, { title: '', text: '' });
  draft.stats = fill3(draft.stats, { value: '', label: '' });
  draft.values = fill3(draft.values, { title: '', text: '' });
  draft.reussites = { ...JSON.parse(JSON.stringify(DEFAULT_REUSSITES)), ...(draft.reussites || {}) };
  draft.reussites.items = draft.reussites.items || [];
  const ru = draft.reussites;
  draft.hero = { ...JSON.parse(JSON.stringify(DEFAULT_HERO)), ...(draft.hero || {}) };
  draft.hero.photos = { ...DEFAULT_HERO.photos, ...(draft.hero.photos || {}) };
  const hr = draft.hero;
  draft.clientTypes = draft.clientTypes || [];
  draft.partners = draft.partners || [];
  draft.finboost = { ...JSON.parse(JSON.stringify(DEFAULT_FINBOOST)), ...(draft.finboost || {}) };
  draft.coverage = { ...JSON.parse(JSON.stringify(DEFAULT_COVERAGE)), ...(draft.coverage || {}) };
  draft.projectCta = { ...DEFAULT_PROJECT_CTA, ...(draft.projectCta || {}) };
  draft.accompagnement = { ...JSON.parse(JSON.stringify(DEFAULT_ACCOMPAGNEMENT)), ...(draft.accompagnement || {}) };
  while (draft.accompagnement.cards.length < 4) draft.accompagnement.cards.push({ tag: '', title: '', text: '', items: [], linkLabel: '', linkHref: '' });
  draft.about = { ...JSON.parse(JSON.stringify(DEFAULT_ABOUT)), ...(draft.about || {}) };
  const ab = draft.about;
  const fb = draft.finboost;
  const cv = draft.coverage;
  const txt = (cls, label, value) => `<label>${label}<input type="text" class="${cls}" value="${escapeHtml(value || '')}"></label>`;
  const area = (cls, label, value, rows = 3) => `<label>${label}<textarea class="${cls}" rows="${rows}">${escapeHtml(value || '')}</textarea></label>`;
  draft.faq = draft.faq || [];

  function section(id, title, bodyHtml, open) {
    return `<details class="admin-section"${open ? ' open' : ''}>
      <summary>${escapeHtml(title)}</summary>
      <div class="admin-section__body" id="${id}">${bodyHtml}</div>
    </details>`;
  }

  function paint() {
    content.innerHTML = `
      <form class="admin-form" id="homepage-form">
        <h2>Page d'accueil</h2>
        <p class="admin-hint">Modifiez les sections qui vous intéressent, puis « Enregistrer » en bas — la publication effective se fait ensuite avec le bouton « Publier » en haut de page.</p>
        <p id="homepage-save-status" class="admin-status admin-status--ok" style="margin:0;"></p>

        ${section('sec-hero', 'Bandeau principal (hero)', `
          <label>Badge au-dessus du titre
            <input type="text" id="f-hero-badge" value="${escapeHtml(hr.badge)}">
          </label>
          <label>Titre — les mots entre **doubles astérisques** s'affichent en couleur d'accent
            <input type="text" id="f-hero-title" value="${escapeHtml(hr.title)}" required>
          </label>
          <label>Texte sous le titre
            <textarea id="f-hero-text" rows="3">${escapeHtml(hr.text)}</textarea>
          </label>
          <div class="admin-form-row">
            <label>Bouton principal — texte
              <input type="text" id="f-hero-p-label" value="${escapeHtml(hr.primaryLabel)}">
            </label>
            <label>Bouton principal — lien
              <input type="text" id="f-hero-p-href" value="${escapeHtml(hr.primaryHref)}">
            </label>
          </div>
          <div class="admin-form-row">
            <label>Bouton secondaire — texte
              <input type="text" id="f-hero-s-label" value="${escapeHtml(hr.secondaryLabel)}">
            </label>
            <label>Bouton secondaire — lien
              <input type="text" id="f-hero-s-href" value="${escapeHtml(hr.secondaryHref)}">
            </label>
          </div>
          <label>Couleur du fond (derrière le texte et entre les photos)
            <select id="f-hero-color">${Object.entries(HOME_HERO_COLORS).map(([k, [label]]) => `<option value="${k}"${(hr.color || 'fonce') === k ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select>
          </label>
          <h3>Mosaïque photographique (5 emplacements)</h3>
          <p class="admin-hint">Trois photos en haut (la grande se fond dans le violet à côté du texte) et deux photos en bas qui chevauchent les premières. Un emplacement vide est simplement retiré.</p>
          ${photoFieldHtml('hero-big', 'Grande photo (en haut, à côté du texte)', hr.photos.big)}
          ${photoFieldHtml('hero-top', 'Photo en haut, au milieu', hr.photos.top)}
          ${photoFieldHtml('hero-right', 'Photo en haut, à droite', hr.photos.right)}
          ${photoFieldHtml('hero-bottom', 'Photo en bas, au milieu (chevauche)', hr.photos.bottom)}
          ${photoFieldHtml('hero-fifth', 'Photo en bas, à droite (chevauche)', hr.photos.fifth)}
        `, true)}

        ${section('sec-clients', 'Types de clients (rangée d’icônes)', `
          <p class="admin-hint">Libellés courts (l'icône et le lien restent fixes). Passez à la ligne pour afficher le libellé sur deux lignes. Un type dont la page correspondante est masquée ou supprimée disparaîtra automatiquement de cette rangée.</p>
          ${draft.clientTypes.map((ct, i) => `<label>${escapeHtml(ct.slug)}
            <textarea class="f-ct-label" data-i="${i}" rows="2">${escapeHtml(ct.label)}</textarea>
          </label>`).join('')}
        `, false)}

        ${section('sec-intro', 'Bloc « Notre accompagnement » (4 cartes)', `
          <label>Surtitre
            <input type="text" class="f-acc" data-k="eyebrow" value="${escapeHtml(draft.accompagnement.eyebrow)}">
          </label>
          <label>Titre du bloc
            <input type="text" class="f-acc" data-k="title" value="${escapeHtml(draft.accompagnement.title)}">
          </label>
          <label>Sous-titre
            <textarea class="f-acc" data-k="text" rows="2">${escapeHtml(draft.accompagnement.text)}</textarea>
          </label>
          ${draft.accompagnement.cards.map((c, i) => `<div class="admin-body-section">
            <h4 class="admin-subhead">Carte ${i + 1}</h4>
            <label>Étiquette
              <input type="text" class="f-acc-card" data-i="${i}" data-k="tag" value="${escapeHtml(c.tag || '')}">
            </label>
            <label>Titre (vide = carte masquée)
              <input type="text" class="f-acc-card" data-i="${i}" data-k="title" value="${escapeHtml(c.title || '')}">
            </label>
            <label>Texte
              <textarea class="f-acc-card" data-i="${i}" data-k="text" rows="2">${escapeHtml(c.text || '')}</textarea>
            </label>
            <label>Liste à puces (un élément par ligne)
              <textarea class="f-acc-items" data-i="${i}" rows="4">${escapeHtml((c.items || []).join('\n'))}</textarea>
            </label>
            <div class="admin-form-row">
              <label>Lien — libellé
                <input type="text" class="f-acc-card" data-i="${i}" data-k="linkLabel" value="${escapeHtml(c.linkLabel || '')}">
              </label>
              <label>Lien — page (ex. mobilisation-des-aides/)
                <input type="text" class="f-acc-card" data-i="${i}" data-k="linkHref" value="${escapeHtml(c.linkHref || '')}">
              </label>
            </div>
          </div>`).join('')}
        `, false)}

        ${section('sec-finboost', 'Bloc « FinBoost »', `
          ${txt('f-fb', 'Titre (suivi de « FinBoost »)', fb.title).replace('class="f-fb"', 'class="f-fb" data-k="title"')}
          <h4 class="admin-subhead">Carte « Le consultant »</h4>
          ${txt('f-fb', 'Étiquette', fb.consultantLabel).replace('class="f-fb"', 'class="f-fb" data-k="consultantLabel"')}
          ${area('f-fb', 'Texte', fb.consultantText).replace('class="f-fb"', 'class="f-fb" data-k="consultantText"')}
          ${area('f-fb-bullets', 'Points (un par ligne)', (fb.consultantBullets || []).join('\n'), 4)}
          <h4 class="admin-subhead">Carte « Outil FinBoost »</h4>
          ${txt('f-fb', 'Étiquette', fb.toolLabel).replace('class="f-fb"', 'class="f-fb" data-k="toolLabel"')}
          ${area('f-fb', 'Texte', fb.toolText, 2).replace('class="f-fb"', 'class="f-fb" data-k="toolText"')}
          ${(fb.features || []).map((x, i) => `<div class="admin-form-row">
            <label>Atout ${i + 1} — titre<input type="text" class="f-fb-feat-title" data-i="${i}" value="${escapeHtml(x.title)}"></label>
            <label>Atout ${i + 1} — texte<input type="text" class="f-fb-feat-text" data-i="${i}" value="${escapeHtml(x.text)}"></label>
          </div>`).join('')}
          <h4 class="admin-subhead">Panneau de droite</h4>
          ${[['panelBadge', 'Badge'], ['panelCaption', 'Sous-titre'], ['panelValue', 'Chiffre'], ['panelValueLabel', 'Légende du chiffre']]
            .map(([k, l]) => `<label>${l}<input type="text" class="f-fb" data-k="${k}" value="${escapeHtml(fb[k] || '')}"></label>`).join('')}
          <h4 class="admin-subhead">Boutons</h4>
          ${[['primaryLabel', 'Bouton principal — libellé'], ['primaryHref', 'Bouton principal — lien'], ['secondaryLabel', 'Bouton secondaire — libellé'], ['secondaryHref', 'Bouton secondaire — lien']]
            .map(([k, l]) => `<label>${l}<input type="text" class="f-fb" data-k="${k}" value="${escapeHtml(fb[k] || '')}"></label>`).join('')}
        `, false)}

        ${section('sec-project-cta', 'Bandeau « Analysons vos projets » (après les Réussites)', `
          <label>Titre<input type="text" class="f-pcta" data-k="title" value="${escapeHtml(draft.projectCta.title || '')}"></label>
          <label>Texte<textarea class="f-pcta" data-k="text" rows="2">${escapeHtml(draft.projectCta.text || '')}</textarea></label>
          ${[['primaryLabel', 'Bouton principal — libellé'], ['primaryHref', 'Bouton principal — lien'], ['secondaryLabel', 'Bouton secondaire — libellé'], ['secondaryHref', 'Bouton secondaire — lien']]
            .map(([k, l]) => `<label>${l}<input type="text" class="f-pcta" data-k="${k}" value="${escapeHtml(draft.projectCta[k] || '')}"></label>`).join('')}
        `, false)}

        ${section('sec-about', 'Bloc « Qui sommes-nous ? » (bas de page d’accueil)', `
          <h4 class="admin-subhead">Carte violette</h4>
          ${[['cardTitle', 'Titre'], ['badge', 'Badge']].map(([k, l]) => `<label>${l}<input type="text" class="f-ab" data-k="${k}" value="${escapeHtml(ab[k] || '')}"></label>`).join('')}
          <label>Texte<textarea class="f-ab" data-k="cardText" rows="4">${escapeHtml(ab.cardText || '')}</textarea></label>
          <label>Afficher les 4 chiffres dans la carte<select class="f-ab" data-k="showStats">
            <option value="non"${ab.showStats === 'oui' ? '' : ' selected'}>Non — masqués (en attente de validation)</option>
            <option value="oui"${ab.showStats === 'oui' ? ' selected' : ''}>Oui — afficher</option>
          </select></label>
          ${(ab.stats || []).map((x, i) => `<div class="admin-form-row">
            <label>Chiffre ${i + 1}<input type="text" class="f-ab-stat" data-i="${i}" data-k="value" value="${escapeHtml(x.value || '')}"></label>
            <label>Suffixe (+, %, Md€…)<input type="text" class="f-ab-stat" data-i="${i}" data-k="suffix" value="${escapeHtml(x.suffix || '')}"></label>
            <label>Légende<input type="text" class="f-ab-stat" data-i="${i}" data-k="label" value="${escapeHtml(x.label || '')}"></label>
          </div>`).join('')}
          <h4 class="admin-subhead">Texte de droite</h4>
          ${[['eyebrow', 'Surtitre'], ['title', 'Titre']].map(([k, l]) => `<label>${l}<input type="text" class="f-ab" data-k="${k}" value="${escapeHtml(ab[k] || '')}"></label>`).join('')}
          <label>Texte (ligne vide = nouveau paragraphe)<textarea class="f-ab" data-k="text" rows="5">${escapeHtml(ab.text || '')}</textarea></label>
          ${(ab.values || []).map((x, i) => `<div class="admin-form-row">
            <label>Valeur ${i + 1} — mot en gras<input type="text" class="f-ab-val" data-i="${i}" data-k="title" value="${escapeHtml(x.title || '')}"></label>
            <label>Valeur ${i + 1} — texte<input type="text" class="f-ab-val" data-i="${i}" data-k="text" value="${escapeHtml(x.text || '')}"></label>
          </div>`).join('')}
          ${[['buttonLabel', 'Bouton — libellé'], ['buttonHref', 'Bouton — lien']].map(([k, l]) => `<label>${l}<input type="text" class="f-ab" data-k="${k}" value="${escapeHtml(ab[k] || '')}"></label>`).join('')}
        `, false)}

        ${section('sec-coverage', 'Bloc « Couverture nationale » (carte)', `
          ${[['eyebrow', 'Surtitre'], ['title', 'Titre']].map(([k, l]) => `<label>${l}<input type="text" class="f-cv" data-k="${k}" value="${escapeHtml(cv[k] || '')}"></label>`).join('')}
          <label>Texte<textarea class="f-cv" data-k="text" rows="2">${escapeHtml(cv.text || '')}</textarea></label>
          <h4 class="admin-subhead">Chiffres clés</h4>
          ${(cv.cards || []).map((k, i) => `<div class="admin-form-row">
            <label>Chiffre ${i + 1}<input type="text" class="f-cv-card" data-i="${i}" data-k="value" value="${escapeHtml(k.value)}"></label>
            <label>Suffixe<input type="text" class="f-cv-card" data-i="${i}" data-k="suffix" value="${escapeHtml(k.suffix)}"></label>
            <label>Texte<textarea class="f-cv-card" data-i="${i}" data-k="text" rows="2">${escapeHtml(k.text)}</textarea></label>
          </div>`).join('')}
          <h4 class="admin-subhead">Encart de droite (moyenne nationale)</h4>
          ${[['hqLabel', 'Étiquette'], ['hqValue', 'Chiffre']].map(([k, l]) => `<label>${l}<input type="text" class="f-cv" data-k="${k}" value="${escapeHtml(cv[k] || '')}"></label>`).join('')}
          <label>Texte<textarea class="f-cv" data-k="hqText" rows="2">${escapeHtml(cv.hqText || '')}</textarea></label>
          <label>Département mis en avant sur la carte (facultatif)
            <select class="f-cv" data-k="hqRegion"><option value=""${cv.hqRegion ? '' : ' selected'}>— Aucun département mis en avant —</option>${(cv.regions || []).map(r => `<option value="${escapeHtml(r.id)}"${r.id === cv.hqRegion ? ' selected' : ''}>${escapeHtml(r.name)}</option>`).join('')}</select>
          </label>
          <details class="admin-subdetails"><summary>Dispositifs par département (affichés au survol de la carte)</summary>
          <div class="admin-dep-grid">${(cv.regions || []).map((r, i) => `<label>${escapeHtml(r.name)}<input type="text" class="f-cv-region" data-i="${i}" placeholder="ex. 2 753" value="${escapeHtml(r.count || '')}"></label>`).join('')}</div></details>
        `, false)}

        ${section('sec-reussites', 'Bloc « Réussites » (carrousel)', `
          ${[['eyebrow', 'Surtitre'], ['title', 'Titre']].map(([k, l]) => `<label>${l}<input type="text" class="f-ru" data-k="${k}" value="${escapeHtml(ru[k] || '')}"></label>`).join('')}
          <label>Texte<textarea class="f-ru" data-k="text" rows="2">${escapeHtml(ru.text || '')}</textarea></label>
          <div class="admin-form-row">
            ${[['linkLabel', 'Libellé du lien sur chaque carte'], ['buttonLabel', 'Bouton sous le carrousel — libellé'], ['buttonHref', 'Bouton — lien']].map(([k, l]) => `<label>${l}<input type="text" class="f-ru" data-k="${k}" value="${escapeHtml(ru[k] || '')}"></label>`).join('')}
          </div>
          <h4 class="admin-subhead">Réussites (cartes)</h4>
          <div id="f-ru-list">
            ${ru.items.map((it, i) => `<div class="admin-body-section">
              <div class="admin-form-row">
                <label>Étiquette (ex. Collectivité — Rhône)<input type="text" class="f-ru-item" data-i="${i}" data-k="badge" value="${escapeHtml(it.badge || '')}"></label>
                <label>Couleur du visuel<select class="f-ru-item" data-i="${i}" data-k="color">${Object.keys(REUSSITE_COLORS).map(c => `<option value="${c}"${c === (it.color || 'violet') ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
              </div>
              <label>Titre<input type="text" class="f-ru-item" data-i="${i}" data-k="title" value="${escapeHtml(it.title || '')}"></label>
              <label>Texte<textarea class="f-ru-item" data-i="${i}" data-k="text" rows="3">${escapeHtml(it.text || '')}</textarea></label>
              <label>Lien de la carte (ex. collectivites-epci/)<input type="text" class="f-ru-item" data-i="${i}" data-k="href" value="${escapeHtml(it.href || '')}"></label>
              <div class="admin-item-toolbar">
                ${i > 0 ? `<button type="button" class="btn" data-ru-move="${i}" data-dir="-1">↑</button>` : ''}
                ${i < ru.items.length - 1 ? `<button type="button" class="btn" data-ru-move="${i}" data-dir="1">↓</button>` : ''}
                <button type="button" class="btn btn--danger" data-ru-remove="${i}">Retirer</button>
              </div>
            </div>`).join('')}
          </div>
          <button type="button" id="add-ru" class="btn">+ Ajouter une réussite</button>
        `, false)}

        ${section('sec-values', 'Valeurs et engagements — ancien bloc, non affiché sur la page d’accueil actuelle', `
          <label>Titre du bloc
            <input type="text" id="f-values-title" value="${escapeHtml(draft.valuesTitle)}">
          </label>
          ${draft.values.map((v, i) => `<div class="admin-body-section">
            <input type="text" class="f-value-title" data-i="${i}" placeholder="Titre" value="${escapeHtml(v.title)}">
            <textarea class="f-value-text" data-i="${i}" rows="2" placeholder="Texte">${escapeHtml(v.text)}</textarea>
          </div>`).join('')}
        `, false)}

        ${section('sec-partners', 'Partenaires (logos) — ancien bloc, non affiché sur la page d’accueil actuelle', `
          <label>Titre du bloc
            <input type="text" id="f-partners-title" value="${escapeHtml(draft.partnersTitle)}">
          </label>
          <div id="f-partners-list">
            ${draft.partners.map((p, i) => `<div class="admin-body-section" data-i="${i}">
              ${photoFieldHtml(`partner-${i}`, `Logo ${i + 1}`, p.image)}
              <input type="text" class="f-partner-alt" data-i="${i}" placeholder="Nom du partenaire" value="${escapeHtml(p.alt)}">
              <button type="button" class="btn btn--danger" data-remove-partner="${i}">Retirer</button>
            </div>`).join('')}
          </div>
          <button type="button" id="add-partner" class="btn">+ Ajouter un partenaire</button>
        `, false)}

        ${section('sec-seo', 'Référencement (SEO)', `
          <p class="admin-hint">Laissés vides, ces champs reprennent le titre et le texte du bandeau principal.</p>
          <label>Titre SEO (balise &lt;title&gt;)
            <input type="text" id="f-seo-title" value="${escapeHtml(draft.seoTitle || '')}">
          </label>
          <label>Méta description
            <textarea id="f-seo-description" rows="2">${escapeHtml(draft.seoDescription || '')}</textarea>
          </label>
        `, false)}

        ${section('sec-faq', 'FAQ (questions) — ancien bloc, non affiché sur la page d’accueil actuelle', `
          <label>Titre du bloc
            <input type="text" id="f-faq-title" value="${escapeHtml(draft.faqTitle)}">
          </label>
          <div id="f-faq-list">
            ${draft.faq.map((q, i) => `<div class="admin-body-section" data-i="${i}">
              <input type="text" class="f-faq-item" data-i="${i}" value="${escapeHtml(q)}">
              <button type="button" class="btn btn--danger" data-remove-faq="${i}">Retirer</button>
            </div>`).join('')}
          </div>
          <button type="button" id="add-faq" class="btn">+ Ajouter une question</button>
        `, false)}

        <div class="admin-form__actions">
          <button type="submit" class="btn btn--site btn-primary">Enregistrer</button>
          ${previewButton('')}
        </div>
      </form>`;

    wirePreviewButtons(content, () => {
      syncFormToDraft();
      state.homepage = JSON.parse(JSON.stringify(draft));
    });
    wirePhotoField('hero-big', ext => `images/uploads/homepage-hero-big.${ext}`, key => { hr.photos.big = key; });
    wirePhotoField('hero-top', ext => `images/uploads/homepage-hero-top.${ext}`, key => { hr.photos.top = key; });
    wirePhotoField('hero-bottom', ext => `images/uploads/homepage-hero-bottom.${ext}`, key => { hr.photos.bottom = key; });
    wirePhotoField('hero-right', ext => `images/uploads/homepage-hero-right.${ext}`, key => { hr.photos.right = key; });
    wirePhotoField('hero-fifth', ext => `images/uploads/homepage-hero-fifth.${ext}`, key => { hr.photos.fifth = key; });
    draft.partners.forEach((p, i) => {
      p._uid = p._uid || `p${Math.random().toString(36).slice(2, 8)}`;
      wirePhotoField(`partner-${i}`, ext => `images/uploads/partner-${p._uid}.${ext}`, key => { p.image = key; });
    });

    document.getElementById('add-partner').addEventListener('click', () => {
      syncFormToDraft();
      draft.partners.push({ image: '', alt: '', _uid: `p${Math.random().toString(36).slice(2, 8)}` });
      paint();
    });
    content.querySelectorAll('[data-remove-partner]').forEach(btn => {
      btn.addEventListener('click', () => {
        syncFormToDraft();
        draft.partners.splice(Number(btn.dataset.removePartner), 1);
        paint();
      });
    });
    document.getElementById('add-ru').addEventListener('click', () => {
      syncFormToDraft();
      ru.items.push({ badge: '', title: '', text: '', href: '', color: 'violet', icon: 'building' });
      paint();
    });
    content.querySelectorAll('[data-ru-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        syncFormToDraft();
        ru.items.splice(Number(btn.dataset.ruRemove), 1);
        paint();
      });
    });
    content.querySelectorAll('[data-ru-move]').forEach(btn => {
      btn.addEventListener('click', () => {
        syncFormToDraft();
        const i = Number(btn.dataset.ruMove), j = i + Number(btn.dataset.dir);
        [ru.items[i], ru.items[j]] = [ru.items[j], ru.items[i]];
        paint();
      });
    });
    document.getElementById('add-faq').addEventListener('click', () => {
      syncFormToDraft();
      draft.faq.push('');
      paint();
    });
    content.querySelectorAll('[data-remove-faq]').forEach(btn => {
      btn.addEventListener('click', () => {
        syncFormToDraft();
        draft.faq.splice(Number(btn.dataset.removeFaq), 1);
        paint();
      });
    });

    document.getElementById('homepage-form').addEventListener('submit', e => {
      e.preventDefault();
      syncFormToDraft();
      draft.partners = draft.partners.filter(p => p.image || p.alt.trim());
      draft.faq = draft.faq.filter(q => q.trim());
      state.homepage = draft;
      state.dirty = true;
      updateDirtyBadge();
      setStatus(document.getElementById('homepage-save-status'), 'Enregistré localement — pensez à cliquer « Publier » en haut pour mettre le site à jour.', 'ok');
    });
  }

  function syncFormToDraft() {
    hr.badge = document.getElementById('f-hero-badge').value;
    hr.title = document.getElementById('f-hero-title').value;
    hr.text = document.getElementById('f-hero-text').value;
    hr.primaryLabel = document.getElementById('f-hero-p-label').value;
    hr.primaryHref = document.getElementById('f-hero-p-href').value;
    hr.secondaryLabel = document.getElementById('f-hero-s-label').value;
    hr.secondaryHref = document.getElementById('f-hero-s-href').value;
    const heroColor = document.getElementById('f-hero-color');
    if (heroColor) hr.color = heroColor.value;
    content.querySelectorAll('.f-ct-label').forEach(el => { draft.clientTypes[Number(el.dataset.i)].label = el.value; });
    content.querySelectorAll('.f-acc').forEach(el => { draft.accompagnement[el.dataset.k] = el.value; });
    content.querySelectorAll('.f-acc-card').forEach(el => { draft.accompagnement.cards[Number(el.dataset.i)][el.dataset.k] = el.value.trim(); });
    content.querySelectorAll('.f-acc-items').forEach(el => { draft.accompagnement.cards[Number(el.dataset.i)].items = el.value.split('\n').map(x => x.trim()).filter(Boolean); });
    content.querySelectorAll('.f-ab').forEach(el => { draft.about[el.dataset.k] = el.value; });
    content.querySelectorAll('.f-ab-stat').forEach(el => { draft.about.stats[Number(el.dataset.i)][el.dataset.k] = el.value; });
    content.querySelectorAll('.f-ab-val').forEach(el => { draft.about.values[Number(el.dataset.i)][el.dataset.k] = el.value; });
    content.querySelectorAll('.f-pcta').forEach(el => { draft.projectCta[el.dataset.k] = el.value; });
    content.querySelectorAll('.f-fb').forEach(el => { draft.finboost[el.dataset.k] = el.value; });
    content.querySelectorAll('.f-fb-bullets').forEach(el => { draft.finboost.consultantBullets = el.value.split('\n').map(x => x.trim()).filter(Boolean); });
    content.querySelectorAll('.f-fb-feat-title').forEach(el => { draft.finboost.features[Number(el.dataset.i)].title = el.value; });
    content.querySelectorAll('.f-fb-feat-text').forEach(el => { draft.finboost.features[Number(el.dataset.i)].text = el.value; });
    content.querySelectorAll('.f-cv').forEach(el => { draft.coverage[el.dataset.k] = el.value; });
    content.querySelectorAll('.f-cv-card').forEach(el => { draft.coverage.cards[Number(el.dataset.i)][el.dataset.k] = el.value; });
    content.querySelectorAll('.f-cv-region').forEach(el => { draft.coverage.regions[Number(el.dataset.i)].count = el.value.trim(); });
    content.querySelectorAll('.f-ru').forEach(el => { ru[el.dataset.k] = el.value; });
    content.querySelectorAll('.f-ru-item').forEach(el => { ru.items[Number(el.dataset.i)][el.dataset.k] = el.value; });
    draft.valuesTitle = document.getElementById('f-values-title').value;
    content.querySelectorAll('.f-value-title').forEach(el => { draft.values[Number(el.dataset.i)].title = el.value; });
    content.querySelectorAll('.f-value-text').forEach(el => { draft.values[Number(el.dataset.i)].text = el.value; });
    draft.partnersTitle = document.getElementById('f-partners-title').value;
    content.querySelectorAll('.f-partner-alt').forEach(el => { draft.partners[Number(el.dataset.i)].alt = el.value; });
    draft.faqTitle = document.getElementById('f-faq-title').value;
    draft.seoTitle = document.getElementById('f-seo-title').value;
    draft.seoDescription = document.getElementById('f-seo-description').value;
    content.querySelectorAll('.f-faq-item').forEach(el => { draft.faq[Number(el.dataset.i)] = el.value; });
  }

  paint();
}

// ---------- Onglet Menu et pied de page ----------
// Toute la structure de navigation (menus déroulants, sous-menus, colonnes du
// footer) vient de data/navigation.json : libellés, liens et ordre sont
// modifiables ici, sans toucher aux gabarits.

const NAV_TEMPLATES = {
  link: { label: '', href: '' },
  group: { label: '', href: '', children: [] },
  column: { title: '', links: [] },
};

function linkFieldsHtml(path, item, index, length, { withChildren = false } = {}) {
  const base = `${path}.${index}`;
  return `<div class="admin-body-section">
    <div class="admin-form-row">
      ${pathField('Libellé', `${base}.label`, item.label)}
      ${pathField('Lien (ex. contact/)', `${base}.href`, item.href)}
    </div>
    ${withChildren ? `<div class="admin-subitems">
      ${(item.children || []).map((child, ci) => `<div class="admin-body-section">
        <div class="admin-form-row">
          ${pathField('Libellé', `${base}.children.${ci}.label`, child.label)}
          ${pathField('Lien', `${base}.children.${ci}.href`, child.href)}
        </div>
        ${itemToolbar(`${base}.children`, ci, (item.children || []).length)}
      </div>`).join('')}
      <button type="button" class="btn" data-add="${base}.children" data-template="link">+ Ajouter un sous-élément</button>
    </div>` : ''}
    ${itemToolbar(path, index, length)}
  </div>`;
}

function renderNavigationForm(content) {
  const draft = JSON.parse(JSON.stringify(state.navigation || DEFAULT_NAVIGATION));
  draft.header = { ...DEFAULT_NAVIGATION.header, ...(draft.header || {}) };
  draft.footer = { ...DEFAULT_NAVIGATION.footer, ...(draft.footer || {}) };

  function section(title, bodyHtml, open) {
    return `<details class="admin-section"${open ? ' open' : ''}>
      <summary>${escapeHtml(title)}</summary>
      <div class="admin-section__body">${bodyHtml}</div>
    </details>`;
  }

  function paint() {
    const h = draft.header;
    const f = draft.footer;
    content.innerHTML = `
      <form class="admin-form" id="navigation-form">
        <h2>Menu et pied de page</h2>
        <p class="admin-hint">Les liens sont relatifs à la racine du site (ex. <code>contact/</code>). Une page masquée disparaît automatiquement du menu et du pied de page.</p>
        <p id="navigation-save-status" class="admin-status admin-status--ok" style="margin:0;"></p>

        ${section('Barre de navigation', `
          <div class="admin-form-row">
            ${pathField('Libellé du menu « Expertises »', 'header.expertisesLabel', h.expertisesLabel)}
            ${pathField('Libellé du menu « Qui sommes-nous »', 'header.aboutLabel', h.aboutLabel)}
          </div>
          <div class="admin-form-row">
            ${pathField('Libellé du lien direct', 'header.reussitesLabel', h.reussitesLabel)}
            ${pathField('Lien direct', 'header.reussitesHref', h.reussitesHref)}
          </div>
          <div class="admin-form-row">
            ${pathField('Libellé du bouton', 'header.ctaLabel', h.ctaLabel)}
            ${pathField('Lien du bouton', 'header.ctaHref', h.ctaHref)}
          </div>
        `, true)}

        ${section('Menu « Expertises » (groupes et sous-menus)', `
          ${(h.expertisesMenu || []).map((item, i) => linkFieldsHtml('header.expertisesMenu', item, i, h.expertisesMenu.length, { withChildren: true })).join('')}
          <button type="button" class="btn" data-add="header.expertisesMenu" data-template="group">+ Ajouter un groupe</button>
        `, false)}

        ${section('Menu « Qui sommes-nous »', `
          ${(h.aboutMenu || []).map((item, i) => linkFieldsHtml('header.aboutMenu', item, i, h.aboutMenu.length)).join('')}
          <button type="button" class="btn" data-add="header.aboutMenu" data-template="link">+ Ajouter un lien</button>
        `, false)}

        ${section('Pied de page — présentation', `
          ${pathField('Nom affiché', 'footer.brand', f.brand)}
          ${pathField('Texte de présentation', 'footer.text', f.text, { rows: 2 })}
          ${pathField('Sous-titre sous le nom', 'footer.tagline', f.tagline)}
          ${pathField('Badge (texte affiché s’il n’y a pas de logo)', 'footer.badge', f.badge)}
          ${pathField('Mention au-dessus du logo du badge (ex. Filiale du — vide = aucune)', 'footer.badgeLabel', f.badgeLabel)}
          ${photoFieldHtml('footer-badge-logo', 'Logo dans le badge (ex. logo Groupe BPCE) — remplace le texte', f.badgeLogo)}
          <div class="admin-form-row">
            ${pathField('LinkedIn (adresse, vide = masqué)', 'footer.linkedin', f.linkedin)}
            ${pathField('YouTube (adresse, vide = masqué)', 'footer.youtube', f.youtube)}
          </div>
          <h4 class="admin-subhead">Carte contact (dans la dernière colonne)</h4>
          <div class="admin-form-row">
            ${pathField('Téléphone', 'footer.phone', f.phone)}
            ${pathField('E-mail', 'footer.email', f.email)}
          </div>
          ${pathField('Adresse', 'footer.address', f.address, { rows: 2 })}
          ${pathField('Mention légale (bas de page)', 'footer.bottom', f.bottom)}
        `, false)}

        ${section('Pied de page — colonnes de liens', `
          ${(f.columns || []).map((col, ci) => `<div class="admin-body-section">
            ${pathField('Titre de la colonne', `footer.columns.${ci}.title`, col.title)}
            ${(col.links || []).map((l, li) => `<div class="admin-body-section">
              <div class="admin-form-row">
                ${pathField('Libellé', `footer.columns.${ci}.links.${li}.label`, l.label)}
                ${pathField('Lien', `footer.columns.${ci}.links.${li}.href`, l.href)}
              </div>
              ${itemToolbar(`footer.columns.${ci}.links`, li, (col.links || []).length)}
            </div>`).join('')}
            <button type="button" class="btn" data-add="footer.columns.${ci}.links" data-template="link">+ Ajouter un lien</button>
            ${itemToolbar('footer.columns', ci, (f.columns || []).length)}
          </div>`).join('')}
          <button type="button" class="btn" data-add="footer.columns" data-template="column">+ Ajouter une colonne</button>
        `, false)}

        ${section('Pied de page — liens légaux (dernière ligne)', `
          ${(f.legal || []).map((item, i) => linkFieldsHtml('footer.legal', item, i, (f.legal || []).length)).join('')}
          <button type="button" class="btn" data-add="footer.legal" data-template="link">+ Ajouter un lien</button>
        `, false)}

        <div class="admin-form__actions">
          <button type="submit" class="btn btn--site btn-primary">Enregistrer</button>
          ${previewButton('', 'Aperçu de la page d’accueil')}
        </div>
      </form>`;

    wirePhotoField('footer-badge-logo', ext => `images/uploads/footer-badge-logo.${ext}`, key => { draft.footer.badgeLogo = key; });
    wireArrayButtons(content, draft, paint, NAV_TEMPLATES);
    wirePreviewButtons(content, () => {
      syncPaths(content, draft);
      state.navigation = draft;
    });
    document.getElementById('navigation-form').addEventListener('submit', e => {
      e.preventDefault();
      syncPaths(content, draft);
      state.navigation = JSON.parse(JSON.stringify(draft));
      state.dirty = true;
      updateDirtyBadge();
      setStatus(document.getElementById('navigation-save-status'), 'Enregistré localement — cliquez « Publier » en haut pour mettre le site à jour.', 'ok');
    });
  }

  paint();
}

// ---------- Onglet Pages de base ----------
// Contenu des pages du socle (Qui sommes-nous, Réussites, Contact, hubs…),
// décrit champ par champ ci-dessous et stocké dans data/pages.json.


// ---------- Blocs des pages au format de la maquette ----------
// Une page « à blocs » (champ `blocks`) se compose de sections typées rendues
// dans l'ordre par templates.mjs (renderBlocks). Chaque type déclare ici ses
// champs ; les listes « une ligne par élément » s'éditent dans un simple texte.

const COLOR_OPTIONS = ['', ...Object.keys(BLOCK_COLORS)];
const ICON_OPTIONS = ['', ...Object.keys(BLOCK_ICONS)];
const LINES_HINT = 'Une ligne par élément.';
const PARAS_HINT = 'Paragraphes séparés par une ligne vide. **Gras** entre doubles astérisques, lien : [libellé](contact/).';
const HREF_HINT = 'Page du site (ex. contact/) ou adresse complète (https://…).';
const HEADER_FIELDS = [{ k: 'eyebrow', l: 'Surtitre' }, { k: 'title', l: 'Titre de la section' }, { k: 'subtitle', l: 'Sous-titre', rows: 2 }];

const BLOCK_TYPES = {
  intro: { l: 'Présentation (texte + encadrés à droite)', fields: [
    { k: 'tags', l: 'Étiquettes', rows: 2, hint: LINES_HINT },
    { k: 'eyebrow', l: 'Surtitre' }, { k: 'title', l: 'Titre' },
    { k: 'text', l: 'Texte', rows: 6, hint: PARAS_HINT },
    { k: 'buttonLabel', l: 'Bouton (vide = pas de bouton)' }, { k: 'buttonHref', l: 'Lien du bouton', hint: HREF_HINT },
    { k: 'noteLabel', l: 'Encart de renvoi : surtitre' }, { k: 'noteText', l: 'Encart de renvoi : texte', rows: 2 },
    { k: 'noteLinkLabel', l: 'Encart de renvoi : lien' }, { k: 'noteLinkHref', l: 'Encart de renvoi : adresse du lien' },
    { k: 'panels', l: 'Encadrés à droite', type: 'items', template: { kind: 'offre', color: 'violet', tag: '', title: '', statValue: '', statSuffix: '', statLabel: '', items: '', linkLabel: '', linkHref: '' }, fields: [
      { k: 'kind', l: 'Type d’encadré', type: 'select', options: [['offre', 'Carte offre (étiquette, chiffre, liste →)'], ['liste', 'Liste à coches ✓'], ['comparatif', 'Comparatif deux colonnes']] },
      { k: 'color', l: 'Couleur', type: 'select', options: COLOR_OPTIONS },
      { k: 'tag', l: 'Étiquette (carte offre)' }, { k: 'title', l: 'Titre' },
      { k: 'statValue', l: 'Chiffre (carte offre, vide = pas de chiffre)' }, { k: 'statSuffix', l: 'Unité du chiffre (ex. +, %)' }, { k: 'statLabel', l: 'Légende du chiffre' },
      { k: 'items', l: 'Liste (ou 1re colonne du comparatif)', rows: 4, hint: LINES_HINT },
      { k: 'colA', l: 'Comparatif : titre colonne 1' }, { k: 'colB', l: 'Comparatif : titre colonne 2' },
      { k: 'items2', l: 'Comparatif : liste colonne 2', rows: 4, hint: LINES_HINT },
      { k: 'linkLabel', l: 'Lien en bas (carte offre)' }, { k: 'linkHref', l: 'Adresse du lien' },
    ] },
  ] },
  steps: { l: 'Étapes numérotées (méthode, processus)', fields: [
    ...HEADER_FIELDS,
    { k: 'items', l: 'Étapes', type: 'items', template: { tag: '', title: '', text: '' }, fields: [{ k: 'tag', l: 'Étiquette' }, { k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 3 }] },
  ] },
  cards: { l: 'Cartes (grille)', fields: [
    ...HEADER_FIELDS,
    { k: 'columns', l: 'Colonnes', type: 'select', options: [['', 'Automatique'], ['2', '2'], ['3', '3'], ['4', '4']] },
    { k: 'style', l: 'Style', type: 'select', options: [['', 'Icône'], ['numero', 'Numérotée (01, 02…)'], ['secteur', 'Profil client (barre de couleur)']] },
    { k: 'color', l: 'Couleur par défaut', type: 'select', options: COLOR_OPTIONS },
    { k: 'items', l: 'Cartes', type: 'items', template: { icon: '', color: '', title: '', text: '', list: '', href: '', linkLabel: '' }, fields: [
      { k: 'icon', l: 'Icône', type: 'select', options: ICON_OPTIONS }, { k: 'color', l: 'Couleur', type: 'select', options: COLOR_OPTIONS },
      { k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 3 }, { k: 'list', l: 'Liste →', rows: 3, hint: LINES_HINT },
      { k: 'href', l: 'Lien de la carte (vide = pas de lien)', hint: HREF_HINT }, { k: 'linkLabel', l: 'Libellé du lien (défaut : En savoir plus →)' },
    ] },
  ] },
  stats: { l: 'Chiffres clés', fields: [
    ...HEADER_FIELDS,
    { k: 'footnote', l: 'Note sous les chiffres (facultatif)' },
    { k: 'items', l: 'Chiffres', type: 'items', template: { value: '', suffix: '', label: '', text: '', color: '' }, fields: [
      { k: 'value', l: 'Chiffre' }, { k: 'suffix', l: 'Unité (ex. %, +, M€)' }, { k: 'label', l: 'Légende' }, { k: 'text', l: 'Description' }, { k: 'color', l: 'Couleur', type: 'select', options: COLOR_OPTIONS },
    ] },
  ] },
  testimonial: { l: 'Témoignage', fields: [
    ...HEADER_FIELDS, { k: 'quote', l: 'Citation', rows: 4 }, { k: 'name', l: 'Auteur' }, { k: 'role', l: 'Fonction, structure' },
  ] },
  faq: { l: 'Questions fréquentes', fields: [
    ...HEADER_FIELDS,
    { k: 'items', l: 'Questions', type: 'items', template: { title: '', text: '' }, fields: [{ k: 'title', l: 'Question' }, { k: 'text', l: 'Réponse', rows: 3 }] },
  ] },
  values: { l: 'Valeurs (cartes centrées avec emoji)', fields: [
    ...HEADER_FIELDS,
    { k: 'items', l: 'Valeurs', type: 'items', template: { emoji: '', color: '', title: '', subtitle: '', text: '' }, fields: [
      { k: 'emoji', l: 'Emoji (ex. 🎯)' }, { k: 'color', l: 'Couleur', type: 'select', options: COLOR_OPTIONS }, { k: 'title', l: 'Titre' }, { k: 'subtitle', l: 'Sous-titre' }, { k: 'text', l: 'Texte', rows: 3 },
    ] },
  ] },
  team: { l: 'Équipe', fields: [
    ...HEADER_FIELDS,
    { k: 'items', l: 'Équipes', type: 'items', template: { icon: '', color: '', role: '', title: '', text: '' }, fields: [
      { k: 'icon', l: 'Icône', type: 'select', options: ICON_OPTIONS }, { k: 'color', l: 'Couleur', type: 'select', options: COLOR_OPTIONS },
      { k: 'role', l: 'Étiquette (ex. Équipe Veille)' }, { k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 3 },
    ] },
  ] },
  secteur: { l: 'Profil client (enjeux, offre, exemple, gains)', fields: [
    { k: 'color', l: 'Couleur', type: 'select', options: COLOR_OPTIONS },
    { k: 'enjeuxTitle', l: 'Titre des enjeux' }, { k: 'enjeux', l: 'Enjeux', rows: 4, hint: LINES_HINT },
    { k: 'offerTitle', l: 'Titre de l’offre' },
    { k: 'offers', l: 'Ce que nous proposons', type: 'items', template: { title: '', text: '' }, fields: [{ k: 'title', l: 'Titre (en gras)' }, { k: 'text', l: 'Texte', rows: 2 }] },
    { k: 'exampleLabel', l: 'Exemple concret : surtitre (vide = pas d’exemple)' }, { k: 'exampleText', l: 'Exemple concret : texte', rows: 3 },
    { k: 'exampleAmount', l: 'Exemple concret : montant' }, { k: 'exampleCaption', l: 'Exemple concret : légende du montant' },
    { k: 'gainsTitle', l: 'Titre des gains' }, { k: 'gains', l: 'Ce que vous y gagnez', rows: 3, hint: LINES_HINT },
  ] },
  story: { l: 'Histoire (texte + chiffres + convictions)', fields: [
    { k: 'eyebrow', l: 'Surtitre' }, { k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 8, hint: PARAS_HINT }, { k: 'quote', l: 'Citation', rows: 2 },
    { k: 'figuresLabel', l: 'Titre de l’encart chiffres' },
    { k: 'figures', l: 'Chiffres', type: 'items', template: { value: '', label: '' }, fields: [{ k: 'value', l: 'Chiffre' }, { k: 'label', l: 'Légende' }] },
    { k: 'convictionsTitle', l: 'Titre de la liste' }, { k: 'convictions', l: 'Liste', rows: 3, hint: LINES_HINT },
  ] },
  courses: { l: 'Formations (cartes, programmes par année)', fields: [
    ...HEADER_FIELDS,
    { k: 'color', l: 'Couleur par défaut', type: 'select', options: COLOR_OPTIONS },
    { k: 'years', l: 'Programmes par année — afficher ou masquer une année entière', type: 'items', hint: 'Chaque année nouvelle : ajoutez-la ici (ex. 2028), puis ajoutez son PDF dans chaque formation. Quand une année est terminée, passez-la sur « Masqués » : tous ses boutons disparaissent d’un coup, les PDF restent en réserve.', template: { year: '', shown: 'oui' }, fields: [
      { k: 'year', l: 'Année (ex. 2027)' },
      { k: 'shown', l: 'Boutons de cette année', type: 'select', options: [['oui', 'Affichés'], ['non', 'Masqués']] },
    ] },
    { k: 'qualiopiBadge', l: 'Badge au-dessus des cartes (facultatif, ex. Certifié Qualiopi)' }, { k: 'qualiopiText', l: 'Texte sous le badge (facultatif)', rows: 2 },
    { k: 'qualiopiLink', l: 'Lien sous le badge (facultatif)' }, { k: 'qualiopiLinkLabel', l: 'Libellé du lien' },
    { k: 'footnote', l: 'Note sous les cartes (facultatif)' },
    { k: 'items', l: 'Formations', type: 'items', template: { title: '', level: '', days: '', teaser: '', list: '', mode: 'Intra / Inter · Distanciel', programs: [{ year: '', href: '', label: '' }], contactLabel: '', contactHref: '', hidden: 'non', color: '' }, fields: [
      { k: 'hidden', l: 'Affichage', type: 'select', options: [['non', 'Affichée'], ['oui', 'Masquée']] },
      { k: 'title', l: 'Titre' }, { k: 'level', l: 'Niveau (ex. Initiation)' }, { k: 'days', l: 'Durée (ex. 0,5 jour)' }, { k: 'teaser', l: 'Phrase d’accroche', rows: 2 },
      { k: 'list', l: 'Liste →', rows: 3, hint: LINES_HINT }, { k: 'mode', l: 'Format (ex. Intra / Inter · Distanciel)' },
      { k: 'programs', l: 'Programmes (PDF) de cette formation, par année', type: 'items', hint: 'Le programme le plus récent affiché devient le bouton « En savoir + » exigé par Qualiopi ; les autres années affichées apparaissent en petits boutons.', template: { year: '', href: '', label: '' }, fields: [
        { k: 'year', l: 'Année (ex. 2027)' },
        { k: 'href', l: 'PDF du programme', type: 'file', hint: 'Téléversez le PDF ou collez une adresse (ex. un lien de la médiathèque « Documents »).' },
        { k: 'label', l: 'Libellé du bouton (facultatif — défaut : En savoir + — programme <année>)' },
      ] },
      { k: 'contactLabel', l: 'Sans programme : libellé du lien (ex. Nous consulter)' }, { k: 'contactHref', l: 'Sans programme : adresse du lien' },
      { k: 'color', l: 'Couleur', type: 'select', options: COLOR_OPTIONS },
    ] },
  ] },
  certif: { l: 'Introduction avec certification (logo Qualiopi)', fields: [
    { k: 'eyebrow', l: 'Surtitre' }, { k: 'title', l: 'Titre' }, { k: 'subtitle', l: 'Sous-titre (publics)' },
    { k: 'text', l: 'Texte d’introduction', rows: 8, hint: PARAS_HINT },
    { k: 'certText', l: 'Mention de certification sous le texte', rows: 2, hint: 'Un lien s’écrit [cliquez-ici pour afficher la certification](docs/formations/certificat-qualiopi.pdf).' },
    { k: 'logo', l: 'Logo de certification', type: 'photo' }, { k: 'logoAlt', l: 'Description du logo (accessibilité)' },
    { k: 'logoText', l: 'Mention sous le logo', rows: 2 },
  ] },
  quotes: { l: 'Verbatims (avis courts)', fields: [
    ...HEADER_FIELDS, { k: 'items', l: 'Avis', rows: 10, hint: LINES_HINT },
  ] },
  compare: { l: 'Comparatif de deux offres (colonne mise en avant)', fields: [
    ...HEADER_FIELDS,
    { k: 'color', l: 'Couleur de la colonne mise en avant', type: 'select', options: COLOR_OPTIONS },
    { k: 'highlight', l: 'Colonne mise en avant', type: 'select', options: [['b', 'Colonne de droite'], ['a', 'Colonne de gauche'], ['', 'Aucune']] },
    { k: 'highlightLabel', l: 'Pastille sur la colonne mise en avant (vide = aucune)' },
    { k: 'titleA', l: 'Colonne de gauche : titre' }, { k: 'itemsA', l: 'Colonne de gauche : liste', rows: 5, hint: LINES_HINT },
    { k: 'buttonALabel', l: 'Colonne de gauche : bouton' }, { k: 'buttonAHref', l: 'Colonne de gauche : lien du bouton', hint: HREF_HINT },
    { k: 'titleB', l: 'Colonne de droite : titre' }, { k: 'itemsB', l: 'Colonne de droite : liste', rows: 5, hint: LINES_HINT },
    { k: 'buttonBLabel', l: 'Colonne de droite : bouton' }, { k: 'buttonBHref', l: 'Colonne de droite : lien du bouton', hint: HREF_HINT },
  ] },
  image: { l: 'Image (photo avec légende)', fields: [
    ...HEADER_FIELDS,
    { k: 'image', l: 'Photo', type: 'photo' },
    { k: 'alt', l: 'Description de la photo (accessibilité)' },
    { k: 'caption', l: 'Légende (facultative)' },
    { k: 'size', l: 'Taille', type: 'select', options: [['', 'Pleine largeur'], ['moyenne', 'Moyenne (centrée)']] },
  ] },
  text: { l: 'Texte libre', fields: [...HEADER_FIELDS, { k: 'text', l: 'Texte', rows: 8, hint: PARAS_HINT }] },
  cta: { l: 'Bandeau d’appel (dégradé, en bas de page)', fields: [
    { k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 2 },
    { k: 'primaryLabel', l: 'Bouton principal' }, { k: 'primaryHref', l: 'Lien du bouton principal', hint: HREF_HINT },
    { k: 'secondaryLabel', l: 'Bouton secondaire (vide = pas de bouton)' }, { k: 'secondaryHref', l: 'Lien du bouton secondaire' },
  ] },
};

function blockTemplate(type) {
  const t = { type };
  for (const f of BLOCK_TYPES[type].fields) {
    if (f.type === 'items') t[f.k] = [JSON.parse(JSON.stringify(f.template))];
    else t[f.k] = f.k === 'primaryLabel' ? 'Nous contacter →' : f.k === 'primaryHref' ? 'contact/' : '';
  }
  return t;
}

// Modèles pour wireArrayButtons (data-template) : un par liste de chaque type.
const BLOCK_ITEM_TEMPLATES = {};
for (const [type, def] of Object.entries(BLOCK_TYPES)) {
  const reg = (fields, prefix) => {
    for (const f of fields) if (f.type === 'items') {
      BLOCK_ITEM_TEMPLATES[`blk:${prefix}.${f.k}`] = f.template;
      if (f.fields) reg(f.fields, `${prefix}.${f.k}`);
    }
  };
  reg(def.fields, type);
}

function selectField(label, path, value, options) {
  const opts = options.map(o => (Array.isArray(o) ? o : [o, o || '—']));
  return `<label>${escapeHtml(label)}
    <select data-path="${escapeHtml(path)}">${opts.map(([v, l]) => `<option value="${escapeHtml(v)}"${String(value ?? '') === v ? ' selected' : ''}>${escapeHtml(l)}</option>`).join('')}</select>
  </label>`;
}

const domId = path => `blk-${path.replace(/[^a-zA-Z0-9]/g, '-')}`;

function blockFieldHtml(f, path, value, type) {
  if (f.type === 'select') return selectField(f.l, path, value, f.options);
  if (f.type === 'photo') {
    return `<div class="admin-body-section" data-blk-photo="${escapeHtml(path)}">
      ${photoFieldHtml(domId(path), f.l, value)}
      <input type="hidden" data-path="${escapeHtml(path)}" value="${escapeHtml(value ?? '')}">
    </div>`;
  }
  if (f.type === 'file') {
    return `<label>${escapeHtml(f.l)}
      <span class="admin-file-row">
        <input type="text" data-path="${escapeHtml(path)}" value="${escapeHtml(value ?? '')}" placeholder="Aucun fichier">
        <span class="btn btn--small admin-file-btn">${ICONS.upload}<span>Téléverser un PDF</span><input type="file" accept="application/pdf" data-blk-file="${escapeHtml(path)}" hidden></span>
      </span>
    </label>${f.hint ? `<p class="admin-hint">${escapeHtml(f.hint)}</p>` : ''}`;
  }
  if (f.type === 'items') {
    const list = Array.isArray(value) ? value : [];
    return `<h4>${escapeHtml(f.l)}</h4>
      ${f.hint ? `<p class="admin-hint">${escapeHtml(f.hint)}</p>` : ''}
      ${list.map((item, i) => `<div class="admin-body-section">
        ${f.fields.map(sf => blockFieldHtml(sf, `${path}.${i}.${sf.k}`, (item || {})[sf.k], `${type}.${f.k}`)).join('')}
        ${itemToolbar(path, i, list.length)}
      </div>`).join('')}
      <button type="button" class="btn" data-add="${escapeHtml(path)}" data-template="blk:${type}.${f.k}">+ Ajouter</button>`;
  }
  return pathField(f.l, path, value, { rows: f.rows, hint: f.hint });
}

function blocksEditorHtml(path, blocks, openBlocks) {
  const list = Array.isArray(blocks) ? blocks : [];
  return `${list.map((b, i) => {
    const def = BLOCK_TYPES[b?.type];
    const label = def ? def.l : `Type inconnu (${b?.type})`;
    const summary = b?.title || b?.enjeuxTitle || b?.quote || '';
    return `<details class="admin-section admin-block" data-block="${i}"${openBlocks.has(i) ? ' open' : ''}>
      <summary>${i + 1}. ${escapeHtml(label)}${b?.hidden === 'oui' || b?.hidden === true ? ' (masqué)' : ''}${summary ? ` — ${escapeHtml(String(summary).slice(0, 60))}` : ''}</summary>
      <div class="admin-section__body">
        ${selectField('Affichage du bloc', `${path}.${i}.hidden`, b.hidden === true ? 'oui' : (b.hidden || 'non'), [['non', 'Affichée'], ['oui', 'Masquée']])}
        ${def ? def.fields.map(f => blockFieldHtml(f, `${path}.${i}.${f.k}`, b[f.k], b.type)).join('') : ''}
        ${itemToolbar(path, i, list.length)}
      </div>
    </details>`;
  }).join('')}
  <div class="admin-form-row">
    <select id="add-block-type">${Object.entries(BLOCK_TYPES).map(([k, d]) => `<option value="${k}">${escapeHtml(d.l)}</option>`).join('')}</select>
    <button type="button" class="btn" id="add-block" data-blocks-path="${escapeHtml(path)}">+ Ajouter ce bloc</button>
  </div>`;
}

// À appeler après chaque rendu d'un formulaire contenant blocksEditorHtml.
function wireBlocksEditor(container, draft, paint, openBlocks, beforeChange = () => syncPaths(container, draft)) {
  container.querySelectorAll('details[data-block]').forEach(d => {
    d.addEventListener('toggle', () => { const i = Number(d.dataset.block); if (d.open) openBlocks.add(i); else openBlocks.delete(i); });
  });
  container.querySelectorAll('[data-blk-photo]').forEach(box => {
    const path = box.dataset.blkPhoto;
    const hidden = box.querySelector('input[type=hidden][data-path]');
    wirePhotoField(domId(path), ext => `images/uploads/bloc-${Date.now()}.${ext}`, key => { hidden.value = key; setByPath(draft, path, key); });
  });
  // PDF : déposé dans documents/ (médiathèque « Documents », jamais touchée
  // par le déploiement), envoyé sur S3 au moment de « Publier ».
  container.querySelectorAll('input[data-blk-file]').forEach(input => {
    input.closest('.admin-file-btn').addEventListener('click', e => { if (e.target !== input) input.click(); });
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      if (!state.documents) { try { await loadDocuments(); } catch (err) { console.warn(err); } }
      // Adresse fixe dans la médiathèque « Documents » : si un PDF du même nom
      // existe déjà, on demande s'il faut le remplacer (même adresse).
      let key = `${DOCS_PREFIX}${pdfName(file)}`;
      const known = state.documents || [];
      const taken = k => known.some(d => d.key === k) || pendingUploads.has(k);
      if (taken(key) && !confirm(`Un document « ${key.slice(DOCS_PREFIX.length)} » existe déjà. Le remplacer par ce fichier (même adresse) ?\n\nAnnuler = l’enregistrer sous un autre nom.`)) {
        let n = 2;
        while (taken(key.replace(/\.pdf$/, `-${n}.pdf`))) n++;
        key = key.replace(/\.pdf$/, `-${n}.pdf`);
      }
      pendingUploads.set(key, file);
      const field = container.querySelector(`[data-path="${CSS.escape(input.dataset.blkFile)}"]`);
      if (field) field.value = key;
      setByPath(draft, input.dataset.blkFile, key);
    });
  });
  const btn = container.querySelector('#add-block');
  if (!btn) return;
  btn.addEventListener('click', () => {
    beforeChange();
    const path = btn.dataset.blocksPath;
    const arr = getByPath(draft, path) || [];
    arr.push(blockTemplate(container.querySelector('#add-block-type').value));
    setByPath(draft, path, arr);
    openBlocks.clear();
    openBlocks.add(arr.length - 1);
    paint();
  });
}

function heroFieldsHtml(draft) {
  return `${pathField('Pastille au-dessus du titre', 'heroEyebrow', draft.heroEyebrow)}
    ${selectField('Couleur du bandeau', 'heroColor', draft.heroColor || 'violet', HERO_COLORS)}`;
}

const PAGE_FIELDS = {
  'finances-et-territoires': [
    { k: 'title', l: 'Titre (menu et fil d’Ariane)' },
    { k: 'headline', l: 'Titre affiché (H1) — vide = titre ci-dessus' },
    { k: 'lead', l: 'Chapô', rows: 3 },
    { k: 'image', l: 'Photo de bandeau', type: 'photo' },
    { k: 'stats', l: 'Chiffres clés', type: 'items', template: { value: '', label: '' }, fields: [{ k: 'value', l: 'Chiffre' }, { k: 'label', l: 'Légende' }] },
    { k: 'features', l: 'Points clés', type: 'items', template: { title: '', text: '' }, fields: [{ k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 2 }] },
  ],
  'les-reussites-de-nos-clients': [
    { k: 'title', l: 'Titre (menu et fil d’Ariane)' },
    { k: 'headline', l: 'Titre affiché sur la photo — vide = titre ci-dessus' },
    { k: 'eyebrow', l: 'Pastille au-dessus du titre' },
    { k: 'bannerImage', l: 'Photo de bandeau', type: 'photo' },
    { k: 'lead', l: 'Chapô', rows: 3 },
    { k: 'sectionEyebrow', l: 'Surtitre de la grille' },
    { k: 'sectionTitle', l: 'Titre de la grille' },
    { k: 'cases', l: 'Réussites (cartes)', type: 'items', template: { hidden: 'non', badge: '', title: '', text: '', amount: '', caption: '', href: '', color: 'violet' }, fields: [
      { k: 'hidden', l: 'Affichage', type: 'select', options: [['non', 'Affichée'], ['oui', 'Masquée']] },
      { k: 'badge', l: 'Étiquette (ex. Collectivité — Rhône)' }, { k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 3 },
      { k: 'amount', l: 'Montant (ex. 2,5 M€)' }, { k: 'caption', l: 'Légende sous le montant' }, { k: 'href', l: 'Lien de la carte (ex. collectivites-epci/)' },
      { k: 'color', l: 'Couleur de la barre : violet, turquoise, magenta, indigo, prune, orange, vert' },
    ] },
    { k: 'testimonialsEyebrow', l: 'Surtitre des témoignages (ex. Témoignages)' },
    { k: 'testimonials', l: 'Témoignages (carrousel sous les réussites)', type: 'items', template: { quote: '', cite: '', footnote: '', hidden: 'non' }, fields: [
      { k: 'hidden', l: 'Affichage', type: 'select', options: [['non', 'Affiché'], ['oui', 'Masqué']] },
      { k: 'quote', l: 'Citation', rows: 3 }, { k: 'cite', l: 'Auteur (ex. Julien Chambon — Maire)' }, { k: 'footnote', l: 'Précision (ex. Commune de 33 000 habitants)' },
    ] },
    { k: 'cta', l: 'Bandeau d’appel à l’action', type: 'group', fields: [
      { k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 2 }, { k: 'label', l: 'Bouton' },
    ] },
  ],
  contact: [
    { k: 'title', l: 'Titre (menu et fil d’Ariane)' },
    { k: 'headline', l: 'Titre affiché (H1) — vide = titre ci-dessus' },
    { k: 'eyebrow', l: 'Pastille au-dessus du titre' },
    { k: 'lead', l: 'Chapô', rows: 3 },
    { k: 'image', l: 'Photo de bandeau', type: 'photo' },
    { k: 'email', l: 'Adresse e-mail destinataire du formulaire (vide = adresse du pied de page)' },
    { k: 'formTitle', l: 'Titre du formulaire' },
    { k: 'formText', l: 'Texte sous le titre du formulaire', rows: 2 },
    { k: 'profiles', l: 'Profils de structure (liste déroulante)', type: 'strings', rows: 1 },
    { k: 'subjects', l: 'Sujets de demande (liste déroulante)', type: 'strings', rows: 1 },
    { k: 'privacy', l: 'Mention RGPD', rows: 3, hint: 'Un lien s’écrit [libellé](mailto:adresse).' },
    { k: 'submitLabel', l: 'Bouton d’envoi' },
    { k: 'coordsTitle', l: 'Titre de l’encart coordonnées (adresse, téléphone, e-mail viennent du pied de page)' },
    { k: 'faqTitle', l: 'Titre des questions fréquentes' },
    { k: 'faq', l: 'Questions fréquentes', type: 'items', template: { title: '', text: '' }, fields: [{ k: 'title', l: 'Question' }, { k: 'text', l: 'Réponse', rows: 2 }] },
  ],
  guide: [
    { k: 'title', l: 'Titre' },
    { k: 'lead', l: 'Chapô', rows: 2 },
    { k: 'image', l: 'Photo de bandeau', type: 'photo' },
  ],
  evenements: [
    { k: 'title', l: 'Titre' },
    { k: 'lead', l: 'Chapô', rows: 2 },
    { k: 'image', l: 'Photo de bandeau', type: 'photo' },
    { k: 'emptyTitle', l: 'Titre affiché sans événement' },
    { k: 'emptyText', l: 'Texte affiché sans événement', rows: 2, hint: 'Un lien s’écrit [libellé](contact/).' },
  ],
  entreprise: [
    { k: 'title', l: 'Titre (menu et fil d’Ariane)' },
    { k: 'eyebrow', l: 'Surtitre' },
    { k: 'headline', l: 'Titre affiché (H1)' },
    { k: 'lead', l: 'Chapô', rows: 4 },
    { k: 'ctaLabel', l: 'Libellé du bouton' },
    { k: 'image', l: 'Photo de bandeau', type: 'photo' },
    { k: 'sections', l: 'Sections de contenu', type: 'sections' },
    { k: 'cta', l: 'Bandeau d’appel à l’action', type: 'group', fields: [
      { k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 2 }, { k: 'label', l: 'Libellé du bouton' },
    ] },
  ],
  'secteurs-dactivite': [
    { k: 'title', l: 'Titre' },
    { k: 'lead', l: 'Chapô', rows: 3 },
    { k: 'image', l: 'Photo de bandeau', type: 'photo' },
  ],
};

for (const slug of LEGAL_SLUGS) {
  PAGE_FIELDS[slug] = [
    { k: 'title', l: 'Titre' },
    { k: 'lead', l: 'Chapô (facultatif)', rows: 2 },
    { k: 'image', l: 'Photo de bandeau (facultative)', type: 'photo' },
    { k: 'bodyImage', l: 'Image au début du texte (facultative)', type: 'photo' },
    { k: 'bodyImageAlt', l: 'Description de l’image (accessibilité)' },
    { k: 'bodyImageCaption', l: 'Légende de l’image (facultative)' },
    { k: 'body', l: 'Paragraphes', type: 'strings', rows: 5, hint: 'Un lien s’écrit [libellé](https://…). Le **gras** s’écrit entre doubles astérisques. Un paragraphe qui commence par « ## » devient un titre (« ### » : sous-titre) ; des lignes qui commencent par « - » forment une liste.' },
  ];
}

const PAGE_TEMPLATES = {
  string: '',
  listSection: { type: 'list', title: '', items: [''] },
  blocksSection: { type: 'blocks', title: '', blocks: [{ title: '', text: '' }] },
  block: { title: '', text: '' },
};

function sectionsEditorHtml(path, sections) {
  return `${(sections || []).map((s, i) => `<div class="admin-body-section">
    ${pathField('Titre de la section', `${path}.${i}.title`, s.title)}
    ${s.type === 'list'
      ? `${(s.items || []).map((item, ii) => `<div class="admin-body-section">
          ${pathField(`Puce ${ii + 1}`, `${path}.${i}.items.${ii}`, item, { rows: 2 })}
          ${itemToolbar(`${path}.${i}.items`, ii, (s.items || []).length)}
        </div>`).join('')}
        <button type="button" class="btn" data-add="${path}.${i}.items" data-template="string">+ Ajouter une puce</button>`
      : `${(s.blocks || []).map((b, bi) => `<div class="admin-body-section">
          ${pathField('Titre', `${path}.${i}.blocks.${bi}.title`, b.title)}
          ${pathField('Texte', `${path}.${i}.blocks.${bi}.text`, b.text, { rows: 3 })}
          ${itemToolbar(`${path}.${i}.blocks`, bi, (s.blocks || []).length)}
        </div>`).join('')}
        <button type="button" class="btn" data-add="${path}.${i}.blocks" data-template="block">+ Ajouter un bloc</button>`}
    ${itemToolbar(path, i, (sections || []).length)}
  </div>`).join('')}
  <div class="admin-form-row">
    <button type="button" class="btn" data-add="${path}" data-template="listSection">+ Ajouter une liste à puces</button>
    <button type="button" class="btn" data-add="${path}" data-template="blocksSection">+ Ajouter des blocs titre/texte</button>
  </div>`;
}

function pageFieldHtml(field, draft, slug) {
  const value = getByPath(draft, field.k);
  if (field.type === 'photo') {
    return `<div class="admin-body-section">${photoFieldHtml(`page-${slug}-${field.k}`, field.l, value)}</div>`;
  }
  if (field.type === 'group') {
    return `<div class="admin-body-section">
      <h3>${escapeHtml(field.l)}</h3>
      ${field.fields.map(f => pathField(f.l, `${field.k}.${f.k}`, (value || {})[f.k], { rows: f.rows })).join('')}
    </div>`;
  }
  if (field.type === 'strings') {
    return `<h3>${escapeHtml(field.l)}</h3>
      ${field.hint ? `<p class="admin-hint">${escapeHtml(field.hint)}</p>` : ''}
      ${(value || []).map((v, i) => `<div class="admin-body-section">
        ${pathField(`Paragraphe ${i + 1}`, `${field.k}.${i}`, v, { rows: field.rows || 2 })}
        ${itemToolbar(field.k, i, (value || []).length)}
      </div>`).join('')}
      <button type="button" class="btn" data-add="${field.k}" data-template="string">+ Ajouter</button>`;
  }
  if (field.type === 'items') {
    return `<h3>${escapeHtml(field.l)}</h3>
      ${(value || []).map((item, i) => `<div class="admin-body-section">
        ${field.fields.map(f => pathField(f.l, `${field.k}.${i}.${f.k}`, item[f.k], { rows: f.rows })).join('')}
        ${itemToolbar(field.k, i, (value || []).length)}
      </div>`).join('')}
      <button type="button" class="btn" data-add="${field.k}" data-template="${field.k}">+ Ajouter</button>`;
  }
  if (field.type === 'sections') {
    return `<h3>${escapeHtml(field.l)}</h3>${sectionsEditorHtml(field.k, value)}`;
  }
  if (field.type === 'select') return selectField(field.l, field.k, value, field.options);
  if (field.type === 'blocks') {
    return `<h3>${escapeHtml(field.l)}</h3>
      <p class="admin-hint">Chaque bloc correspond à une section de la page, dans l’ordre (↑ ↓ pour réordonner). Cliquez sur un bloc pour le déplier.</p>
      ${blocksEditorHtml(field.k, value, field.openBlocks || new Set())}`;
  }
  return pathField(field.l, field.k, value, { rows: field.rows, hint: field.hint });
}

function renderBasePagesList(content, root, signOut) {
  content.innerHTML = `
    <div class="admin-list-header">
      <div>
        <h2 class="admin-section-title">Pages de base</h2>
        <p class="admin-section-subtitle" style="margin:0;">Contenu des pages du socle du site</p>
      </div>
    </div>
    <div class="admin-list">
      ${BASE_PAGES.filter(p => PAGE_FIELDS[p.slug]).map(p => {
        const c = { ...(DEFAULT_CONTENT.pages[p.slug] || {}), ...((state.content?.pages || {})[p.slug] || {}) };
        return `<div class="admin-card">
          ${thumbHtml(c.image || c.bannerImage || p.image)}
          <div class="admin-card__body">
            <div class="admin-card__title">${escapeHtml(c.title || p.title)}</div>
            <div class="admin-card__meta">/${escapeHtml(p.slug)}/</div>
          </div>
          <div class="admin-card__actions">
            <button class="icon-btn" data-edit="${escapeHtml(p.slug)}" title="Modifier" aria-label="Modifier">${ICONS.pencil}</button>
          </div>
        </div>`;
      }).join('')}
    </div>`;

  content.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => renderBasePageForm(btn.dataset.edit, content, root, signOut));
  });
}

function renderBasePageForm(slug, content, root, signOut) {
  const draft = JSON.parse(JSON.stringify({
    ...(DEFAULT_CONTENT.pages[slug] || {}),
    ...((state.content?.pages || {})[slug] || {}),
  }));
  const openBlocks = new Set();
  const fields = Array.isArray(draft.blocks) ? [
    { k: 'title', l: 'Titre (menu et fil d’Ariane)' },
    { k: 'headline', l: 'Titre affiché sur la photo — vide = titre ci-dessus' },
    { k: 'heroEyebrow', l: 'Pastille au-dessus du titre' },
    { k: 'heroColor', l: 'Couleur du bandeau', type: 'select', options: HERO_COLORS },
    { k: 'lead', l: 'Chapô', rows: 3 },
    { k: 'image', l: 'Photo de bandeau', type: 'photo' },
    { k: 'blocks', l: 'Contenu de la page', type: 'blocks', openBlocks },
  ] : PAGE_FIELDS[slug];
  const templates = { ...PAGE_TEMPLATES, ...BLOCK_ITEM_TEMPLATES };
  for (const f of fields) if (f.type === 'items') templates[f.k] = f.template;

  function paint() {
    content.innerHTML = `
      <form class="admin-form" id="base-page-form">
        <h2>${escapeHtml(draft.title || slug)}</h2>
        <p class="admin-hint">Page /${escapeHtml(slug)}/ — modifiez le contenu, prévisualisez, puis publiez.</p>
        <p id="base-page-save-status" class="admin-status admin-status--ok" style="margin:0;"></p>
        ${fields.map(f => pageFieldHtml(f, draft, slug)).join('')}
        <details class="admin-section">
          <summary>Référencement (SEO)</summary>
          <div class="admin-section__body">${seoFieldsHtml(draft)}</div>
        </details>
        <div class="admin-form__actions">
          <button type="submit" class="btn btn--site btn-primary">Enregistrer</button>
          ${previewButton(slug)}
          <button type="button" id="cancel-form" class="btn">Retour</button>
        </div>
      </form>`;

    for (const f of fields) {
      if (f.type !== 'photo') continue;
      wirePhotoField(`page-${slug}-${f.k}`, ext => `images/uploads/page-${slug}-${f.k}.${ext}`, key => { draft[f.k] = key; });
    }
    wireArrayButtons(content, draft, paint, templates);
    wireBlocksEditor(content, draft, paint, openBlocks);
    wirePreviewButtons(content, () => {
      syncPaths(content, draft);
      applyPageDraft(slug, draft);
    });
    document.getElementById('cancel-form').addEventListener('click', () => renderBasePagesList(content, root, signOut));
    document.getElementById('base-page-form').addEventListener('submit', e => {
      e.preventDefault();
      syncPaths(content, draft);
      applyPageDraft(slug, draft);
      state.dirty = true;
      updateDirtyBadge();
      setStatus(document.getElementById('base-page-save-status'), 'Enregistré localement — cliquez « Publier » en haut pour mettre le site à jour.', 'ok');
    });
  }

  paint();
}

function applyPageDraft(slug, draft) {
  state.content = state.content || JSON.parse(JSON.stringify(DEFAULT_CONTENT));
  state.content.pages = state.content.pages || {};
  state.content.pages[slug] = JSON.parse(JSON.stringify(draft));
}
// ---------- Onglets Expertises / Secteurs (partagés) ----------

function renderResourceList(kind, content, root, signOut) {
  const items = state[kind.key];
  content.innerHTML = `
    <div class="admin-list-header">
      <div>
        <h2 class="admin-section-title">${kind.key === 'expertises' ? 'Expertises' : 'Secteurs'}</h2>
        <p class="admin-section-subtitle" style="margin:0;">${items.length} page${items.length > 1 ? 's' : ''}</p>
      </div>
      <button id="new-resource" class="btn btn--site btn-primary">+ Nouvelle page</button>
    </div>
    <div class="admin-list">
      ${items.map(x => `
        <div class="admin-card">
          ${thumbHtml(x.image)}
          <div class="admin-card__body">
            <div class="admin-card__title">${escapeHtml(x.title)}${x.hidden ? ' <span class="admin-badge">Masqué</span>' : ''}</div>
            <div class="admin-card__meta">/${escapeHtml(x.slug)}/</div>
          </div>
          <div class="admin-card__actions">
            <button class="icon-btn" data-edit="${escapeHtml(x.slug)}" title="Modifier" aria-label="Modifier">${ICONS.pencil}</button>
            <button class="icon-btn icon-btn--danger" data-delete="${escapeHtml(x.slug)}" title="Supprimer" aria-label="Supprimer">${ICONS.trash}</button>
          </div>
        </div>`).join('') || '<p class="admin-empty">Aucune page pour le moment.</p>'}
    </div>`;

  document.getElementById('new-resource').addEventListener('click', () => renderResourceForm(kind, content, root, signOut, null));
  content.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = state[kind.key].find(x => x.slug === btn.dataset.edit);
      renderResourceForm(kind, content, root, signOut, item);
    });
  });
  content.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = state[kind.key].find(x => x.slug === btn.dataset.delete);
      const refs = countSlugReferences(btn.dataset.delete, target);
      const warn = refs ? `\n\nAttention : ${refs} lien(s) du site mènent à cette page (menu, pied de page, cartes ou textes). Ils deviendront des liens cassés : retirez-les ou faites-les pointer ailleurs.` : '';
      if (!confirm(`Supprimer ${kind.itemNoun} (${btn.dataset.delete}) ? La suppression ne sera effective qu'après publication.${warn}`)) return;
      state[kind.key] = state[kind.key].filter(x => x.slug !== btn.dataset.delete);
      state.dirty = true;
      render(root, signOut);
    });
  });
}

// Blocs optionnels des pages Expertises/Secteurs, édités avec les mêmes
// champs génériques que les pages de base. Un bloc laissé vide n'est pas
// affiché sur le site.
const RESOURCE_EXTRA_FIELDS = [
  { k: 'headline', l: 'Titre affiché (H1) — vide = titre ci-dessus' },
  { k: 'switchOffer', l: 'Encart de renvoi sous le chapô (vide = pas d’encart)', rows: 2, hint: 'Un lien s’écrit [libellé](veille-personnalisee/).' },
  { k: 'stepsTitle', l: 'Titre de la section étapes (ex. Notre méthode)' },
  { k: 'steps', l: 'Étapes', type: 'items', template: { title: '', text: '' }, fields: [{ k: 'title', l: 'Titre' }, { k: 'text', l: 'Texte', rows: 2 }] },
  { k: 'testimonial', l: 'Témoignage (vide = pas de témoignage)', type: 'group', fields: [{ k: 'meta', l: 'Surtitre' }, { k: 'quote', l: 'Citation', rows: 3 }, { k: 'cite', l: 'Auteur' }] },
  { k: 'faq', l: 'Questions fréquentes', type: 'items', template: { title: '', text: '' }, fields: [{ k: 'title', l: 'Question' }, { k: 'text', l: 'Réponse', rows: 2 }] },
];

const RESOURCE_FORMATION_FIELDS = [
  { k: 'qualiopi', l: 'Bloc Qualiopi', type: 'group', fields: [
    { k: 'badgeText', l: 'Texte de certification' },
    { k: 'certLink', l: 'Lien vers le certificat (vide = pas de lien)' },
    { k: 'chiffresTitle', l: 'Titre des chiffres clés' },
    { k: 'appreciation', l: '« Nos clients ont particulièrement apprécié… »', rows: 3 },
    { k: 'moreInfoTitle', l: 'Titre « En savoir plus »' },
    { k: 'moreInfoText', l: 'Texte « En savoir plus »', rows: 2 },
    { k: 'outremerTitle', l: 'Titre Outre-mer' },
    { k: 'outremerText', l: 'Texte Outre-mer', rows: 2 },
    { k: 'pshTitle', l: 'Titre accessibilité (PSH)' },
    { k: 'pshText', l: 'Texte accessibilité (PSH)', rows: 2 },
  ] },
  { k: 'qualiopi.chiffres', l: 'Chiffres clés', type: 'items', template: { value: '', label: '' }, fields: [{ k: 'value', l: 'Chiffre' }, { k: 'label', l: 'Légende' }] },
  { k: 'coursesTitle', l: 'Titre de la grille de formations' },
  { k: 'courses', l: 'Formations (cartes)', type: 'items', template: { title: '', teaser: '', level: '', days: '', modes: '', programHref: '' }, fields: [
    { k: 'title', l: 'Titre' }, { k: 'teaser', l: 'Phrase d’accroche', rows: 2 }, { k: 'level', l: 'Niveau' },
    { k: 'days', l: 'Durée (ex. 2 jours)' }, { k: 'modes', l: 'Format (ex. Intra / Inter — Distanciel)' }, { k: 'programHref', l: 'Lien vers le programme' },
  ] },
];

function renderResourceForm(kind, content, root, signOut, item) {
  const isNew = !item;
  const draft = item
    ? JSON.parse(JSON.stringify(item))
    : { slug: '', title: '', section: kind.section, type: kind.type, hidden: false, image: '', lead: '', features: [{ title: '', text: '' }] };
  const templates = { ...BLOCK_ITEM_TEMPLATES };
  for (const f of [...RESOURCE_EXTRA_FIELDS, ...RESOURCE_FORMATION_FIELDS]) if (f.type === 'items') templates[f.k] = f.template;
  const openBlocks = new Set();
  const hasBlocks = () => Array.isArray(draft.blocks) && draft.blocks.length > 0;
  // Les sections repliables gardent leur état ouvert/fermé d'un rafraîchissement à l'autre.
  const openSections = new Set();
  // Une nouvelle page se construit avec les blocs de la maquette : section ouverte d'emblée.
  if (isNew) openSections.add('blocks');
  if (draft.headline || draft.switchOffer || (draft.steps || []).length || draft.testimonial?.quote || (draft.faq || []).length) openSections.add('extra');
  const hasQualiopi = Object.values(draft.qualiopi || {}).some(v => (Array.isArray(v) ? v.length : v));
  if (hasQualiopi || (draft.courses || []).length) openSections.add('formation');

  function paint() {
    content.innerHTML = `
      <form class="admin-form" id="resource-form">
        <h2>${isNew ? 'Nouvelle page' : 'Modifier la page'}</h2>
        <label>Titre
          <input type="text" id="f-title" value="${escapeHtml(draft.title)}" required>
        </label>
        <label>Slug (URL)
          <input type="text" id="f-slug" value="${escapeHtml(draft.slug)}" required pattern="[a-z0-9\\-]+">
        </label>
        ${photoFieldHtml('resource-photo', 'Photo de bannière', draft.image)}
        <label>Texte d'introduction
          <textarea id="f-lead" rows="3" required>${escapeHtml(draft.lead)}</textarea>
        </label>
        <label style="flex-direction:row;align-items:center;gap:8px;">
          <input type="checkbox" id="f-hidden" ${draft.hidden ? 'checked' : ''} style="width:auto;">
          Masquer dans la navigation (menu, footer, pages liées) — la page reste accessible par son lien direct
        </label>
        <details class="admin-section">
          <summary>Référencement (SEO)</summary>
          <div class="admin-section__body">
            <p class="admin-hint">Laissés vides, ces champs reprennent le titre et le texte d'introduction.</p>
            <label>Titre SEO (balise &lt;title&gt;)
              <input type="text" id="f-seo-title" value="${escapeHtml(draft.seoTitle || '')}">
            </label>
            <label>Méta description
              <textarea id="f-seo-description" rows="2">${escapeHtml(draft.seoDescription || '')}</textarea>
            </label>
          </div>
        </details>
        <details class="admin-section" data-sec="blocks"${hasBlocks() || openSections.has('blocks') ? ' open' : ''}>
          <summary>Contenu de la page (format de la maquette)</summary>
          <div class="admin-section__body">
            ${hasBlocks() ? '' : '<p class="admin-hint">Cette page utilise encore l’ancien format (points clés, blocs complémentaires ci-dessous). Ajoutez un premier bloc pour la passer au format de la maquette.</p>'}
            ${heroFieldsHtml(draft)}
            ${pageFieldHtml({ k: 'headline', l: 'Titre affiché sur la photo — vide = titre ci-dessus' }, draft, draft.slug || 'nouvelle')}
            ${pageFieldHtml({ k: 'blocks', l: 'Blocs', type: 'blocks', openBlocks }, draft, draft.slug || 'nouvelle')}
          </div>
        </details>
        ${hasBlocks() ? '' : `<h3>Points clés</h3>
        <div id="f-features">
          ${draft.features.map((f, i) => `
            <div class="admin-body-section" data-i="${i}">
              <input type="text" class="f-feat-title" placeholder="Titre" value="${escapeHtml(f.title)}">
              <textarea class="f-feat-text" rows="3" placeholder="Texte">${escapeHtml(f.text)}</textarea>
              <button type="button" class="btn btn--danger" data-remove-feature="${i}">Retirer</button>
            </div>`).join('')}
        </div>
        <button type="button" id="add-feature" class="btn">+ Ajouter un point</button>
        <details class="admin-section" data-sec="extra"${openSections.has('extra') ? ' open' : ''}>
          <summary>Blocs complémentaires (encart, étapes, témoignage, FAQ)</summary>
          <div class="admin-section__body">
            ${RESOURCE_EXTRA_FIELDS.filter(f => f.k !== 'headline').map(f => pageFieldHtml(f, draft, draft.slug || 'nouvelle')).join('')}
          </div>
        </details>
        <details class="admin-section" data-sec="formation"${openSections.has('formation') ? ' open' : ''}>
          <summary>Formations et Qualiopi (page Formations)</summary>
          <div class="admin-section__body">
            ${RESOURCE_FORMATION_FIELDS.map(f => pageFieldHtml(f, draft, draft.slug || 'nouvelle')).join('')}
          </div>
        </details>`}
        <div class="admin-form__actions">
          <button type="submit" class="btn btn--site btn-primary">Enregistrer</button>
          ${isNew ? '' : previewButton(draft.slug)}
          <button type="button" id="cancel-form" class="btn">Annuler</button>
        </div>
      </form>`;

    content.querySelectorAll('details[data-sec]').forEach(d => {
      d.addEventListener('toggle', () => { if (d.open) openSections.add(d.dataset.sec); else openSections.delete(d.dataset.sec); });
    });
    // wireArrayButtons synchronise déjà les champs data-path avant de modifier
    // la liste : ici on ne resynchronise que les champs classiques, sinon les
    // anciennes valeurs du DOM réécriraient l'élément tout juste retiré.
    wireArrayButtons(content, draft, () => { syncClassicFields(); paint(); }, templates);
    wireBlocksEditor(content, draft, paint, openBlocks, syncFormToDraft);
    wirePreviewButtons(content, () => {
      syncFormToDraft();
      if (item) Object.assign(item, draft);
    });
    document.getElementById('f-title').addEventListener('input', e => {
      draft.title = e.target.value;
      if (isNew) {
        draft.slug = slugify(draft.title);
        document.getElementById('f-slug').value = draft.slug;
      }
    });
    document.getElementById('f-slug').addEventListener('input', e => { draft.slug = slugify(e.target.value); });
    wirePhotoField('resource-photo', ext => `images/uploads/page-${draft.slug || 'nouvelle'}.${ext}`, key => { draft.image = key; });
    document.getElementById('add-feature')?.addEventListener('click', () => {
      syncFormToDraft();
      draft.features.push({ title: '', text: '' });
      paint();
    });
    content.querySelectorAll('[data-remove-feature]').forEach(btn => {
      btn.addEventListener('click', () => {
        syncFormToDraft();
        draft.features.splice(Number(btn.dataset.removeFeature), 1);
        if (!draft.features.length) draft.features.push({ title: '', text: '' });
        paint();
      });
    });
    document.getElementById('cancel-form').addEventListener('click', () => renderResourceList(kind, content, root, signOut));
    document.getElementById('resource-form').addEventListener('submit', e => {
      e.preventDefault();
      syncFormToDraft();
      if (!draft.slug) { alert('Le slug est obligatoire.'); return; }
      const clash = state[kind.key].find(x => x.slug === draft.slug && x !== item);
      if (clash) { alert('Ce slug est déjà utilisé par une autre page.'); return; }
      draft.features = (draft.features || []).filter(f => (f.title || '').trim() || (f.text || '').trim());
      if (!draft.features.length) draft.features = [{ title: '', text: '' }];
      if (Array.isArray(draft.blocks) && !draft.blocks.length) delete draft.blocks;
      const oldSlug = item && item.slug;
      if (isNew) state[kind.key].push(draft);
      else Object.assign(item, draft);
      if (oldSlug && oldSlug !== draft.slug) {
        const n = renameSlugReferences(oldSlug, draft.slug);
        if (n) alert(`Adresse modifiée : ${n} lien(s) vers « ${oldSlug}/ » (menu, pied de page, cartes, textes) mis à jour vers « ${draft.slug}/ ».`);
      }
      state.dirty = true;
      renderResourceList(kind, content, root, signOut);
      updateDirtyBadge();
    });
  }

  function syncClassicFields() {
    draft.title = document.getElementById('f-title').value;
    draft.slug = slugify(document.getElementById('f-slug').value);
    draft.lead = document.getElementById('f-lead').value;
    draft.hidden = document.getElementById('f-hidden').checked;
    draft.seoTitle = document.getElementById('f-seo-title').value;
    draft.seoDescription = document.getElementById('f-seo-description').value;
    // Page à blocs : les points clés ne sont pas affichés, on les laisse tels quels.
    if (!content.querySelector('#f-features')) return;
    const titles = content.querySelectorAll('.f-feat-title');
    const texts = content.querySelectorAll('.f-feat-text');
    draft.features = Array.from(titles).map((t, i) => ({ title: t.value, text: texts[i].value }));
  }

  function syncFormToDraft() {
    syncClassicFields();
    syncPaths(content, draft);
  }

  paint();
}

// ---------- Onglet Guide ----------

function renderGuideList(content, root, signOut) {
  content.innerHTML = `
    <div class="admin-list-header">
      <div>
        <h2 class="admin-section-title">Guide</h2>
        <p class="admin-section-subtitle" style="margin:0;">${state.guideArticles.length} article${state.guideArticles.length > 1 ? 's' : ''}</p>
      </div>
      <button id="new-article" class="btn btn--site btn-primary">+ Nouvel article</button>
    </div>
    <div class="admin-list">
      ${state.guideArticles.map(a => `
        <div class="admin-card">
          ${thumbHtml(a.image)}
          <div class="admin-card__body">
            <div class="admin-card__title">${escapeHtml(a.title)}</div>
            <div class="admin-card__meta">/${escapeHtml(a.slug)}/</div>
          </div>
          <div class="admin-card__actions">
            <button class="icon-btn" data-edit="${escapeHtml(a.slug)}" title="Modifier" aria-label="Modifier">${ICONS.pencil}</button>
            <button class="icon-btn icon-btn--danger" data-delete="${escapeHtml(a.slug)}" title="Supprimer" aria-label="Supprimer">${ICONS.trash}</button>
          </div>
        </div>`).join('') || '<p class="admin-empty">Aucun article pour le moment.</p>'}
    </div>`;

  document.getElementById('new-article').addEventListener('click', () => renderArticleForm(content, root, signOut, null));
  content.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const article = state.guideArticles.find(a => a.slug === btn.dataset.edit);
      renderArticleForm(content, root, signOut, article);
    });
  });
  content.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = state.guideArticles.find(a => a.slug === btn.dataset.delete);
      const refs = countSlugReferences(btn.dataset.delete, target);
      const warn = refs ? `\n\nAttention : ${refs} lien(s) du site mènent à cet article et deviendront des liens cassés.` : '';
      if (!confirm(`Supprimer l'article « ${btn.dataset.delete} » ? La suppression ne sera effective qu'après publication.${warn}`)) return;
      state.guideArticles = state.guideArticles.filter(a => a.slug !== btn.dataset.delete);
      state.dirty = true;
      render(root, signOut);
    });
  });
}

function renderArticleForm(content, root, signOut, article) {
  const isNew = !article;
  const draft = article
    ? JSON.parse(JSON.stringify(article))
    : { slug: '', title: '', section: 'guide', type: 'article', image: '', intro: '', body: [['', '']] };

  function paint() {
    content.innerHTML = `
      <form class="admin-form" id="article-form">
        <h2>${isNew ? 'Nouvel article' : 'Modifier l’article'}</h2>
        <label>Titre
          <input type="text" id="f-title" value="${escapeHtml(draft.title)}" required>
        </label>
        <label>Slug (URL)
          <input type="text" id="f-slug" value="${escapeHtml(draft.slug)}" required pattern="[a-z0-9\\-]+">
        </label>
        ${photoFieldHtml('article-photo', 'Photo de l’article', draft.image)}
        <label>Introduction (chapô)
          <textarea id="f-intro" rows="3" required>${escapeHtml(draft.intro)}</textarea>
        </label>
        <details class="admin-section">
          <summary>Référencement (SEO)</summary>
          <div class="admin-section__body">
            <p class="admin-hint">Laissés vides, ces champs reprennent le titre et le chapô de l'article.</p>
            <label>Titre SEO (balise &lt;title&gt;)
              <input type="text" id="f-seo-title" value="${escapeHtml(draft.seoTitle || '')}">
            </label>
            <label>Méta description
              <textarea id="f-seo-description" rows="2">${escapeHtml(draft.seoDescription || '')}</textarea>
            </label>
          </div>
        </details>
        <h3>Sections</h3>
        <div id="f-body">
          ${draft.body.map((sec, i) => `
            <div class="admin-body-section" data-i="${i}">
              <input type="text" class="f-body-h" placeholder="Titre de section" value="${escapeHtml(sec[0])}">
              <textarea class="f-body-t" rows="3" placeholder="Texte">${escapeHtml(sec[1])}</textarea>
              <button type="button" class="btn btn--danger" data-remove-section="${i}">Retirer</button>
            </div>`).join('')}
        </div>
        <button type="button" id="add-section" class="btn">+ Ajouter une section</button>
        <div class="admin-form__actions">
          <button type="submit" class="btn btn--site btn-primary">Enregistrer</button>
          ${isNew ? '' : previewButton(draft.slug)}
          <button type="button" id="cancel-form" class="btn">Annuler</button>
        </div>
      </form>`;

    wirePreviewButtons(content, () => {
      syncFormToDraft();
      if (article) Object.assign(article, draft);
    });
    document.getElementById('f-title').addEventListener('input', e => {
      draft.title = e.target.value;
      if (isNew) {
        draft.slug = slugify(draft.title);
        document.getElementById('f-slug').value = draft.slug;
      }
    });
    document.getElementById('f-slug').addEventListener('input', e => { draft.slug = slugify(e.target.value); });
    wirePhotoField('article-photo', ext => `images/uploads/page-${draft.slug || 'nouvel-article'}.${ext}`, key => { draft.image = key; });
    document.getElementById('add-section').addEventListener('click', () => {
      syncFormToDraft();
      draft.body.push(['', '']);
      paint();
    });
    content.querySelectorAll('[data-remove-section]').forEach(btn => {
      btn.addEventListener('click', () => {
        syncFormToDraft();
        draft.body.splice(Number(btn.dataset.removeSection), 1);
        if (!draft.body.length) draft.body.push(['', '']);
        paint();
      });
    });
    document.getElementById('cancel-form').addEventListener('click', () => renderGuideList(content, root, signOut));
    document.getElementById('article-form').addEventListener('submit', e => {
      e.preventDefault();
      syncFormToDraft();
      if (!draft.slug) { alert('Le slug est obligatoire.'); return; }
      const clash = state.guideArticles.find(a => a.slug === draft.slug && a !== article);
      if (clash) { alert('Ce slug est déjà utilisé par un autre article.'); return; }
      draft.body = draft.body.filter(([h, t]) => h.trim() || t.trim());
      if (!draft.body.length) draft.body = [['', '']];
      const oldSlug = article && article.slug;
      if (isNew) state.guideArticles.push(draft);
      else Object.assign(article, draft);
      if (oldSlug && oldSlug !== draft.slug) renameSlugReferences(oldSlug, draft.slug);
      state.dirty = true;
      renderGuideList(content, root, signOut);
      updateDirtyBadge();
    });
  }

  function syncFormToDraft() {
    draft.title = document.getElementById('f-title').value;
    draft.slug = slugify(document.getElementById('f-slug').value);
    draft.intro = document.getElementById('f-intro').value;
    draft.seoTitle = document.getElementById('f-seo-title').value;
    draft.seoDescription = document.getElementById('f-seo-description').value;
    const heads = content.querySelectorAll('.f-body-h');
    const texts = content.querySelectorAll('.f-body-t');
    draft.body = Array.from(heads).map((h, i) => [h.value, texts[i].value]);
  }

  paint();
}

// ---------- Onglet Événements ----------

function renderEventsList(content, root, signOut) {
  content.innerHTML = `
    <div class="admin-list-header">
      <div>
        <h2 class="admin-section-title">Événements</h2>
        <p class="admin-section-subtitle" style="margin:0;">${state.events.length} événement${state.events.length > 1 ? 's' : ''}</p>
      </div>
      <button id="new-event" class="btn btn--site btn-primary">+ Nouvel événement</button>
    </div>
    <div class="admin-list">
      ${state.events.map((e, i) => `
        <div class="admin-card">
          ${e.image ? thumbHtml(e.image) : `<div class="admin-card__thumb-wrap"><div class="admin-card__thumb admin-card__thumb--placeholder">${ICONS.calendar}</div></div>`}
          <div class="admin-card__body">
            <div class="admin-card__title">${escapeHtml(e.title)}</div>
            <div class="admin-card__meta">${escapeHtml(e.date)}</div>
          </div>
          <div class="admin-card__actions">
            <button class="icon-btn" data-edit="${i}" title="Modifier" aria-label="Modifier">${ICONS.pencil}</button>
            <button class="icon-btn icon-btn--danger" data-delete="${i}" title="Supprimer" aria-label="Supprimer">${ICONS.trash}</button>
          </div>
        </div>`).join('') || '<p class="admin-empty">Aucun événement programmé.</p>'}
    </div>`;

  document.getElementById('new-event').addEventListener('click', () => renderEventForm(content, root, signOut, null));
  content.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => renderEventForm(content, root, signOut, state.events[Number(btn.dataset.edit)]));
  });
  content.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Supprimer cet événement ? La suppression ne sera effective qu’après publication.')) return;
      state.events.splice(Number(btn.dataset.delete), 1);
      state.dirty = true;
      render(root, signOut);
    });
  });
}

function renderEventForm(content, root, signOut, evt) {
  const isNew = !evt;
  const draft = evt ? { ...evt } : { date: '', title: '', description: '' };

  content.innerHTML = `
    <form class="admin-form" id="event-form">
      <h2>${isNew ? 'Nouvel événement' : 'Modifier l’événement'}</h2>
      <label>Date
        <input type="date" id="f-date" value="${escapeHtml(draft.date)}" required>
      </label>
      <label>Titre
        <input type="text" id="f-title" value="${escapeHtml(draft.title)}" required>
      </label>
      <label>Description
        <textarea id="f-description" rows="4">${escapeHtml(draft.description || '')}</textarea>
      </label>
      ${photoFieldHtml('event-photo', 'Photo de l’événement', draft.image)}
      <div class="admin-form__actions">
        <button type="submit" class="btn btn--site btn-primary">Enregistrer</button>
        <button type="button" id="cancel-form" class="btn">Annuler</button>
      </div>
    </form>`;

  wirePhotoField('event-photo', ext => `images/uploads/event-${slugify(draft.title || 'evenement')}-${Date.now()}.${ext}`, key => { draft.image = key; });
  document.getElementById('cancel-form').addEventListener('click', () => renderEventsList(content, root, signOut));
  document.getElementById('event-form').addEventListener('submit', e => {
    e.preventDefault();
    draft.date = document.getElementById('f-date').value;
    draft.title = document.getElementById('f-title').value;
    draft.description = document.getElementById('f-description').value;
    if (isNew) state.events.push(draft);
    else Object.assign(evt, draft);
    state.events.sort((a, b) => a.date.localeCompare(b.date));
    state.dirty = true;
    renderEventsList(content, root, signOut);
    updateDirtyBadge();
  });
}

// ---------- Publication ----------

async function publish(root, signOut) {
  const openForm = document.querySelector('#tab-content form.admin-form');
  if (openForm) {
    if (!openForm.reportValidity()) return;
    openForm.requestSubmit();
  }
  const statusEl = document.getElementById('publish-status');
  const btn = document.getElementById('publish-btn');
  btn.disabled = true;
  setStatus(statusEl, 'Publication en cours…', 'progress');

  try {
    const { S3Client, PutObjectCommand, DeleteObjectCommand } = await import('https://cdn.jsdelivr.net/npm/@aws-sdk/client-s3@3/+esm');
    const s3 = new S3Client({
      region: config.region,
      credentials: state.credentials,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });

    // Quelqu'un a publié depuis l'ouverture de l'admin ? On fusionne d'abord.
    const sync = await mergeRemoteChanges();
    const pages = currentPages();
    const broken = findBrokenLinks(pages);
    if (broken.size) {
      const list = [...broken].slice(0, 8).map(([slug, from]) => `• « ${slug}/ » (lien présent sur ${from.size} page(s))`).join('\n');
      if (!confirm(`Attention : des liens mènent à des pages qui n'existent pas :\n${list}\n\nCorrigez-les dans « Menu et pied de page » ou dans les pages concernées. Publier quand même ?`)) {
        setStatus(statusEl, 'Publication annulée : liens vers des pages inexistantes à corriger.', 'error');
        btn.disabled = false;
        return;
      }
    }
    const currentSlugs = new Set([...state.guideArticles, ...state.expertises, ...state.secteurs].map(x => x.slug));
    const deletedSlugs = [...state.originalPageSlugs].filter(s => !currentSlugs.has(s));

    const currentPartnerImages = new Set((state.homepage.partners || []).map(p => p.image).filter(Boolean));
    const usedElsewhere = allDataText();
    const deletedPartnerImages = [...state.originalPartnerImages]
      .filter(k => !currentPartnerImages.has(k) && !usedElsewhere.includes(`"${k}"`) && !pendingDeletes.has(k));
    const mediaDeletes = [...pendingDeletes];

    let done = 0;
    const total = pages.length + 1 /* index.html */ + 7 /* fichiers data/*.json */
      + deletedSlugs.length + pendingUploads.size + deletedPartnerImages.length + mediaDeletes.length;
    const tick = () => { setStatus(statusEl, `Publication en cours… (${++done}/${total})`, 'progress'); };

    for (const [key, file] of pendingUploads) {
      await s3.send(new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: new Uint8Array(await file.arrayBuffer()),
        ContentType: file.type || (/\.pdf$/i.test(key) ? 'application/pdf' : 'application/octet-stream'),
        ...(key.startsWith(DOCS_PREFIX) ? { CacheControl: 'no-cache' } : {}),
      }));
      tick();
    }

    for (const p of pages) {
      const html = page(p, pages, state.events, site());
      await s3.send(new PutObjectCommand({
        Bucket: config.bucket,
        Key: `${p.slug}/index.html`,
        Body: html,
        ContentType: 'text/html; charset=utf-8',
        CacheControl: 'no-cache',
      }));
      tick();
    }

    await s3.send(new PutObjectCommand({
      Bucket: config.bucket,
      Key: 'index.html',
      Body: homepagePage(state.homepage, pages, site()),
      ContentType: 'text/html; charset=utf-8',
      CacheControl: 'no-cache',
    }));
    tick();

    const dataFiles = {
      'data/guide-articles.json': state.guideArticles,
      'data/expertises.json': state.expertises,
      'data/secteurs.json': state.secteurs,
      'data/evenements.json': state.events,
      'data/homepage.json': state.homepage,
      'data/navigation.json': state.navigation,
      'data/pages.json': state.content,
    };
    for (const [key, value] of Object.entries(dataFiles)) {
      const res = await s3.send(new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: JSON.stringify(value, null, 2),
        ContentType: 'application/json',
        CacheControl: 'no-cache',
        // n'écrit que si personne n'a publié ce fichier depuis notre lecture
        ...(state.etags[key] ? { IfMatch: state.etags[key] } : {}),
      }));
      // ETag de la version écrite (si le navigateur ne le voit pas, on le relit)
      state.etags[key] = res && res.ETag ? normEtag(res.ETag) : (await fetchJSONMeta(key)).etag;
      state.base[key] = clone(value);
      tick();
    }

    for (const slug of deletedSlugs) {
      await s3.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: `${slug}/index.html` }));
      tick();
    }

    for (const key of [...deletedPartnerImages, ...mediaDeletes]) {
      await s3.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
      tick();
    }

    if (state.media) {
      const removed = new Set([...deletedPartnerImages, ...mediaDeletes]);
      const known = new Set(state.media.items.map(i => i.key));
      state.media.items = state.media.items.filter(i => !removed.has(i.key));
      for (const [key, file] of pendingUploads) {
        if (!known.has(key)) state.media.items.push({ key, size: file.size });
      }
    }
    pendingUploads.clear();
    pendingDeletes.clear();
    state.originalPageSlugs = currentSlugs;
    state.originalPartnerImages = currentPartnerImages;
    state.dirty = false;
    state.formTouched = false;
    clearLocalDraft();
    updateDirtyBadge();

    const mergedNote = sync.merged.length
      ? ` Des modifications publiées entre-temps (par quelqu'un d'autre ou dans un autre onglet) ont été conservées et combinées avec les vôtres${sync.conflicts.length ? ` ; ${sync.conflicts.length} élément(s) modifié(s) des deux côtés : votre version a été gardée (${sync.conflicts.slice(0, 3).join(', ')}${sync.conflicts.length > 3 ? '…' : ''})` : ''}.`
      : '';
    state.lastMergeNote = mergedNote;
    setStatus(statusEl, 'Publié. Invalidation du cache CloudFront…', 'progress');
    try {
      const { CloudFrontClient, CreateInvalidationCommand } = await import('https://cdn.jsdelivr.net/npm/@aws-sdk/client-cloudfront@3/+esm');
      const cf = new CloudFrontClient({ region: config.region, credentials: state.credentials });
      await cf.send(new CreateInvalidationCommand({
        DistributionId: config.cloudfrontDistributionId,
        InvalidationBatch: {
          CallerReference: String(Date.now()),
          Paths: { Quantity: 1, Items: ['/*'] },
        },
      }));
      setStatus(statusEl, 'Publié — les changements sont visibles immédiatement.' + (state.lastMergeNote || ''), 'ok');
    } catch (cfErr) {
      setStatus(statusEl, 'Publié — le cache n’a pas pu être vidé automatiquement (droits manquants), les changements apparaîtront d’ici quelques minutes.' + (state.lastMergeNote || ''), 'ok');
      console.warn(cfErr);
    }
  } catch (err) {
    console.error(err);
    if ((err && (err.name === 'PreconditionFailed' || err.$metadata?.httpStatusCode === 412)) && !publish.retrying) {
      publish.retrying = true;
      btn.disabled = false;
      try { await publish(root, signOut); } finally { publish.retrying = false; }
      return;
    }
    if (/SESSION_EXPIRED|login token|token expired|NotAuthorized/i.test(String(err && err.message))) {
      // Session expirée : rien n'est perdu, le brouillon est gardé dans le
      // navigateur et proposé à la restauration après reconnexion.
      saveLocalDraft();
      statusEl.className = 'admin-status admin-status--error';
      statusEl.innerHTML = `<strong>Votre session a expiré, la publication n’a pas eu lieu.</strong> Vos modifications sont gardées sur ce navigateur : reconnectez-vous, cliquez sur « Restaurer », puis sur « Publier ».${pendingUploads.size ? ' Les photos ou PDF choisis devront être téléversés à nouveau.' : ''} <button type="button" class="btn btn-primary btn--small" id="reauth-btn">Se reconnecter</button>`;
      document.getElementById('reauth-btn').addEventListener('click', () => {
        state.dirty = false; state.formTouched = false; // évite l'alerte de sortie : le brouillon est sauvegardé
        if (state.reauth) state.reauth(); else window.location.reload();
      });
    } else {
      setStatus(statusEl, `Erreur de publication : ${err.message}`, 'error');
    }
  } finally {
    btn.disabled = false;
  }
}
