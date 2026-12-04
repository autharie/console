#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OPENAPI_PATH="${OPENAPI_PATH:-${ROOT}/../autharie/openapi.json}"
OUTPUT="src/api/api.client.ts"

cd "${ROOT}"
pnpm exec typed-openapi "${OPENAPI_PATH}" --output "${OUTPUT}"
pnpm exec prettier --write "${OUTPUT}" >/dev/null
