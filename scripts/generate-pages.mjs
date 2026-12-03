#!/usr/bin/env node
// Génère les pages du site à partir des gabarits partagés (scripts/templates.mjs)
// et des données éditables depuis l'admin (data/*.json).
// Usage : node scripts/generate-pages.mjs

import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPages, page, homepagePage } from './templates.mjs';
import { migrate, migrateList } from './migrations.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function readJSON(relPath) {
  return JSON.parse(readFileSync(join(ROOT, relPath), 'utf8'));
}

// Navigation et contenu des pages de base sont optionnels : sans ces fichiers,
// les gabarits retombent sur leurs valeurs par défaut.
function readJSONIfExists(relPath) {
  return existsSync(join(ROOT, relPath)) ? readJSON(relPath) : undefined;
}

const guideArticles = readJSON('data/guide-articles.json');
const events = readJSON('data/evenements.json');

// Les JSON récupérés depuis S3 au déploiement peuvent précéder une refonte :
// on leur applique les migrations et on les réécrit pour que la version
// publiée (et l'admin) les voient à jour.
function readMigrated(relPath, name) {
  const data = readJSONIfExists(relPath);
  if (!data) return undefined;
  const { changed } = migrate(name, data);
  if (changed) {
    writeFileSync(join(ROOT, relPath), JSON.stringify(data, null, 2) + '\n');
    console.log(`Migré ${relPath} → v${data._v}`);
  }
  return data;
}

// Même principe pour les listes de pages, migrées page par page.
function readMigratedList(relPath, name) {
  const data = readJSON(relPath);
  const { changed } = migrateList(name, data);
  if (changed) {
    writeFileSync(join(ROOT, relPath), JSON.stringify(data, null, 2) + '\n');
    console.log(`Migré ${relPath}`);
  }
  return data;
}

const expertises = readMigratedList('data/expertises.json', 'expertises');
const secteurs = readMigratedList('data/secteurs.json', 'secteurs');
const homepage = readMigrated('data/homepage.json', 'homepage');
const navigation = readMigrated('data/navigation.json', 'navigation');
const content = readMigrated('data/pages.json', 'pages');

const site = { navigation, content };
const PAGES = buildPages({ guideArticles, expertises, secteurs, content });

for (const p of PAGES) {
  const dir = join(ROOT, p.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), page(p, PAGES, events, site));
}

writeFileSync(join(ROOT, 'index.html'), homepagePage(homepage, PAGES, site));

// Pages supprimées ou renommées depuis l'admin : leur ancien dossier ne doit
// pas être republié par le déploiement (il « ressusciterait » la page).
// On ne retire que les dossiers qui ne contiennent qu'une page générée.
const KEEP = new Set(['admin', 'styles', 'images', 'docs', 'scripts', 'data', 'node_modules']);
const current = new Set(PAGES.map(p => p.slug));
for (const e of readdirSync(ROOT, { withFileTypes: true })) {
  if (!e.isDirectory() || e.name.startsWith('.') || KEEP.has(e.name) || current.has(e.name)) continue;
  const files = readdirSync(join(ROOT, e.name));
  if (files.length === 1 && files[0] === 'index.html') {
    rmSync(join(ROOT, e.name), { recursive: true });
    console.log(`Retiré ${e.name}/ (page supprimée ou renommée)`);
  }
}

console.log(`Généré ${PAGES.length} pages + la page d'accueil.`);
