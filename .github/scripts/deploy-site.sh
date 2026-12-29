#!/usr/bin/env bash
# Déploiement du site sans jamais écraser ce qui est publié depuis l'admin.
#
# Le contenu (data/*.json) appartient à l'admin : le déploiement le lit,
# régénère les pages avec, et ne le réécrit QUE si une migration du dépôt l'a
# modifié — par écriture conditionnelle (If-Match) : si quelqu'un a publié
# depuis la lecture, rien n'est écrit et le déploiement s'arrête.
# Si une publication a lieu pendant le déploiement, le contenu est relu et
# les pages régénérées avant (et après) leur envoi.
set -euo pipefail

: "${S3_BUCKET:?}"
WORK="${RUNNER_TEMP:-/tmp}/deploy-state"
mkdir -p "$WORK/etags"

pull() {
  rm -f "$WORK"/etags/*
  local keys
  keys=$(aws s3api list-objects-v2 --bucket "$S3_BUCKET" --prefix data/ \
    --query 'Contents[?ends_with(Key, `.json`)].Key' --output text)
  for key in $keys; do
    [ "$key" = "None" ] && continue
    # contenu et ETag lus ensemble : ils correspondent forcément
    aws s3api get-object --bucket "$S3_BUCKET" --key "$key" "$key" \
      --query ETag --output text > "$WORK/etags/$(basename "$key").etag"
  done
  md5sum data/*.json > "$WORK/pulled.md5"
}

# 0 si aucune publication depuis la dernière lecture, 1 sinon.
unchanged_since_pull() {
  local f name saved current
  for f in "$WORK"/etags/*.etag; do
    [ -e "$f" ] || continue
    name=$(basename "$f" .etag)
    saved=$(cat "$f")
    current=$(aws s3api head-object --bucket "$S3_BUCKET" --key "data/$name" --query ETag --output text 2>/dev/null || echo absent)
    if [ "$saved" != "$current" ]; then
      echo "  data/$name a été publié depuis l'admin pendant le déploiement."
      return 1
    fi
  done
  return 0
}

pull_and_generate() {
  pull
  node scripts/generate-pages.mjs
}

echo "AWS CLI : $(aws --version)"
pull_and_generate

# Une publication pendant la génération ? On relit et on régénère.
for attempt in 1 2 3 4 5; do
  unchanged_since_pull && break
  echo "Nouvelle lecture du contenu publié (tentative $attempt)…"
  sleep 3
  pull_and_generate
done
unchanged_since_pull || { echo "Publications en cours dans l'admin : déploiement reporté, relancez-le."; exit 1; }

# Fichiers de données modifiés par une migration du dépôt : écriture conditionnelle.
changed=$(md5sum -c "$WORK/pulled.md5" 2>/dev/null | awk -F': ' '$2 != "OK" {print $1}' || true)
for file in $changed; do
  etag=$(cat "$WORK/etags/$(basename "$file").etag" 2>/dev/null || echo "")
  echo "Migration : écriture conditionnelle de $file (version lue : ${etag:-nouveau fichier})"
  if [ -n "$etag" ]; then cond=(--if-match "$etag"); else cond=(--if-none-match "*"); fi
  if ! out=$(aws s3api put-object --bucket "$S3_BUCKET" --key "$file" --body "$file" \
      "${cond[@]}" --cache-control "no-cache" --content-type "application/json" 2>&1); then
    echo "$out"
    echo "ÉCHEC : $file a changé depuis sa lecture (publication depuis l'admin) — rien n'a été écrasé. Relancez le déploiement."
    exit 1
  fi
done

# Médiathèque « Documents » (PDF à adresse fixe, gérés depuis l'admin) : les
# PDF livrés avec le dépôt (docs/) y sont déposés une seule fois, s'ils n'y
# sont pas encore — un PDF remplacé depuis l'admin n'est jamais écrasé.
seed_documents() {
  local f key
  [ -d docs ] || return 0
  while IFS= read -r f; do
    key="documents/${f#docs/}"
    if ! aws s3api head-object --bucket "$S3_BUCKET" --key "$key" >/dev/null 2>&1; then
      echo "Documents : dépôt initial de $key"
      aws s3api put-object --bucket "$S3_BUCKET" --key "$key" --body "$f" \
        --content-type "application/pdf" --cache-control "no-cache" --if-none-match "*" >/dev/null || true
    fi
  done < <(find docs -type f -name '*.pdf')
}

# Pages, scripts, styles… Jamais data/ (appartient à l'admin), images/
# (téléversements) ni documents/ (médiathèque PDF de l'admin).
sync_site() {
  aws s3 sync . "s3://${S3_BUCKET}" --delete \
    --exclude ".git/*" --exclude ".github/*" --exclude "images/*" --exclude "data/*" --exclude "documents/*" --exclude "node_modules/*"
  aws s3 sync images "s3://${S3_BUCKET}/images"
  # HTML, scripts et styles revalidés à chaque visite.
  aws s3 cp . "s3://${S3_BUCKET}" --recursive \
    --exclude "*" --include "*.html" --exclude ".git/*" --exclude ".github/*" --exclude "data/*" \
    --cache-control "no-cache" --content-type "text/html; charset=utf-8"
  aws s3 cp . "s3://${S3_BUCKET}" --recursive \
    --exclude "*" --include "*.js" --include "*.mjs" --exclude ".git/*" --exclude ".github/*" --exclude "node_modules/*" --exclude "data/*" \
    --cache-control "no-cache" --content-type "text/javascript; charset=utf-8"
  aws s3 cp . "s3://${S3_BUCKET}" --recursive \
    --exclude "*" --include "*.css" --exclude ".git/*" --exclude ".github/*" --exclude "node_modules/*" --exclude "data/*" \
    --cache-control "no-cache" --content-type "text/css; charset=utf-8"
}

# Les ETag de référence deviennent ceux des fichiers éventuellement migrés.
pull >/dev/null
seed_documents
sync_site

# Une publication pendant l'envoi ? Ses pages ont pu être remplacées par les
# nôtres : on relit son contenu et on renvoie des pages à jour.
for attempt in 1 2 3; do
  unchanged_since_pull && break
  echo "Publication pendant l'envoi : régénération avec le contenu publié (tentative $attempt)…"
  pull_and_generate
  sync_site
done
echo "Déploiement terminé, contenu publié depuis l'admin intact."
