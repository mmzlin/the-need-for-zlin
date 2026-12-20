#!/bin/bash
# Zkouška rozvržení, dotyků a celé jízdy v jádru Safari (WebKit). Jen macOS: npm run test:browser
# Běží nad kopií public/ s vlastní tabulkou, do sdílené nic nezapíše.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp -d)"
PORT="${PORT:-8391}"
trap 'kill "${SERVER:-}" 2>/dev/null && wait "${SERVER:-}" 2>/dev/null || true; rm -rf "$TMP"' EXIT
swiftc scripts/webkit-check.swift -o "$TMP/check" &
COMPILE=$!
cp -R public server "$TMP/"
printf 'window.ZLIN_CONFIG = { api: "/api", anon: "", publisher: "test", contact: "test" };\n' > "$TMP/public/config.js"
PORT="$PORT" DATA_FILE="$TMP/times.json" node "$TMP/server/server.js" >/dev/null &
SERVER=$!
wait "$COMPILE"
FAIL=0
run() { local OUT; OUT="$("$TMP/check" "http://localhost:$PORT/" "test/browser/$2" "$3")" && echo "$1: v pořádku" || { echo "$1: $OUT"; return 1; }; }
run "rozvržení" layout.js "checkLayout()" & A=$!
run "dotyky" behavior.js "checkBehavior()" & B=$!
run "celá jízda" drive.js "checkDrive()" & C=$!
for JOB in $A $B $C; do wait "$JOB" || FAIL=1; done
[ "$FAIL" = 0 ] && echo "V pořádku." || echo "Nalezené chyby jsou v závorkách výše."
exit "$FAIL"
