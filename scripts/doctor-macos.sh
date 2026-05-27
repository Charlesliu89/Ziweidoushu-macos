#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
project_root="$(cd "$script_dir/.." && pwd)"

# shellcheck source=scripts/macos-env.sh
source "$script_dir/macos-env.sh"

cd "$project_root"

echo "Project: $project_root"
sw_vers
echo "Arch: $(uname -m)"
echo "Node: $(node -v) ($(command -v node))"
echo "npm:  $(npm -v) ($(command -v npm))"

npm run check
npm audit --audit-level=moderate

health_file="output/macos-doctor-chart.json"
npm run generate -- --year 2000 --month 1 --day 1 --hour 0 --minute 0 --gender male --target-date 2026-01-01 --out "$health_file"
node -e "const fs=require('fs'); const data=JSON.parse(fs.readFileSync(process.argv[1], 'utf8')); if (data.schemaVersion !== 'wenmo-ziwei-json/v1') throw new Error('unexpected schemaVersion'); if ((data.palaces?.length ?? 0) !== 12) throw new Error('expected 12 palaces'); console.log('generated chart ok');" "$health_file"
rm -f "$health_file"

echo "macOS doctor passed."
