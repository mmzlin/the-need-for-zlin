#!/bin/bash
# Nahraje public/ na GitHub Pages (větev gh-pages). Spouští jen vlastník: npm run publish:pages
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/release-check.js

REV="$(git rev-parse --short HEAD)"
TMP="$(mktemp -d)"
trap 'git worktree remove --force "$TMP/pages" 2>/dev/null || true; rm -rf "$TMP"' EXIT
git fetch origin gh-pages
git worktree add --detach "$TMP/pages" origin/gh-pages >/dev/null
rsync -a --delete --exclude .git public/ "$TMP/pages/"
git -C "$TMP/pages" add -A
if git -C "$TMP/pages" diff --cached --quiet; then echo "Na webu už je stejná verze."; exit 0; fi
git -C "$TMP/pages" diff --cached --stat

read -r -p "Zveřejnit $REV na GitHub Pages? Napište ano: " ANSWER
[ "$ANSWER" = "ano" ] || { echo "Nic se nenahrálo."; exit 1; }
git -C "$TMP/pages" commit -q -m "Publish $REV"
git -C "$TMP/pages" push origin HEAD:gh-pages
echo "Nahráno."
