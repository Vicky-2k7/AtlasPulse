#!/usr/bin/env bash
# Run the full local check set: static checks, unit tests, server tests,
# Python tests and the production build. Browser tests run when BASE_URL is set
# to a running dev server (for example BASE_URL=http://127.0.0.1:5173).
set -euo pipefail

cd "$(dirname "$0")/.."

run() {
  echo
  echo "== $* =="
  "$@"
}

run npm run typecheck
run npm run lint
run npm test
run npm run test:server
if command -v python >/dev/null 2>&1; then
  run npm run test:python
else
  echo "Python not found; skipping Python tests." >&2
fi
run npm run build

if [ -n "${BASE_URL:-}" ]; then
  run node scripts/verify-ui.mjs
else
  echo
  echo "BASE_URL is not set; skipping browser tests. Start the dev server and run:"
  echo "  BASE_URL=http://127.0.0.1:5173 node scripts/verify-ui.mjs"
fi

echo
echo "All selected checks passed."
