#!/usr/bin/env bash
# AtlasPulse local development setup.
# Installs Node dependencies and reports the local runtimes needed for the
# optional Python intelligence service. It never writes API keys.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "== AtlasPulse setup =="

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 20+ is required. Install it from https://nodejs.org/ and retry." >&2
  exit 1
fi
echo "Node: $(node --version)"

if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi

if command -v python >/dev/null 2>&1; then
  echo "Python: $(python --version 2>&1)"
else
  echo "Python 3.10+ was not found. The frontend works without it; the live AI service needs Python."
fi

if [ ! -f .env.local ] && [ -f .env.example ]; then
  echo "Tip: copy .env.example to .env.local and add server-only secrets there."
fi

echo "Setup complete."
echo "Next: npm run dev          (frontend on http://127.0.0.1:5173)"
echo "      npm run test:python  (Python intelligence tests)"
echo "      bash scripts/test-all.sh"
