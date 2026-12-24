#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

MIN_COVERAGE="${MIN_COVERAGE:-80}"

if [[ ! -d node_modules ]]; then
  npm ci
fi

npx vitest run --coverage

node --input-type=module -e "
import fs from 'node:fs';
const min = Number(process.env.MIN_COVERAGE ?? '${MIN_COVERAGE}');
const summary = JSON.parse(fs.readFileSync('./coverage/coverage-summary.json', 'utf8'));
const lines = summary.total.lines.pct;
console.log('Line coverage: ' + lines + '% (min ' + min + '%)');
if (lines < min) {
  console.error('Line coverage ' + lines + '% is below MIN_COVERAGE ' + min + '%');
  process.exit(1);
}
"
