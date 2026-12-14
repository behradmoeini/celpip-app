#!/usr/bin/env bash
# Builds the app against a local account service, starts both and runs the two-device browser test.
set -euo pipefail
cd "$(dirname "$0")/../.."
TMP="$(mktemp -d)"
export LOCAL_STORE_DIR="$TMP/users" SESSION_SECRET=e2e SYNC_QUIET_MS=4000
(cd server && npm install --no-audit --no-fund >/dev/null)
VITE_ACCOUNT_API=http://127.0.0.1:8787 VITE_SYNC_QUIET_MS=$SYNC_QUIET_MS npx vite build --outDir "$TMP/dist" --emptyOutDir >/dev/null
node server/test/local-server.mjs 8787 >"$TMP/api.log" 2>&1 & API=$!
npx vite preview --outDir "$TMP/dist" --port 4173 --host 127.0.0.1 >"$TMP/web.log" 2>&1 & WEB=$!
trap 'kill $API $WEB 2>/dev/null || true; rm -rf "$TMP"' EXIT
until curl -s -o /dev/null http://127.0.0.1:4173/ && curl -s -o /dev/null http://127.0.0.1:8787/api/rpc; do sleep 0.5; done
SHOTS="${SHOTS:-$TMP}" node scripts/test/sync.e2e.cjs
