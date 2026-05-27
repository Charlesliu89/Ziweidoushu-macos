#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
project_root="$(cd "$script_dir/.." && pwd)"
node_version="${WENMO_NODE_VERSION:-24.14.0}"

case "$(uname -s)" in
  Darwin) ;;
  *)
    echo "setup-macos.sh must run on macOS." >&2
    exit 1
    ;;
esac

case "$(uname -m)" in
  arm64) node_arch="arm64" ;;
  x86_64) node_arch="x64" ;;
  *)
    echo "Unsupported macOS architecture: $(uname -m)" >&2
    exit 1
    ;;
esac

tools_dir="$project_root/.tools"
node_dir="$tools_dir/node-v${node_version}-darwin-${node_arch}"
cache_dir="$tools_dir/cache"
tarball="$cache_dir/node-v${node_version}-darwin-${node_arch}.tar.xz"
node_url="https://nodejs.org/dist/v${node_version}/node-v${node_version}-darwin-${node_arch}.tar.xz"

mkdir -p "$cache_dir"

if [[ ! -x "$node_dir/bin/node" ]]; then
  echo "Installing local Node.js v${node_version} for macOS ${node_arch}..."
  if [[ ! -f "$tarball" ]]; then
    curl -fL --retry 3 --connect-timeout 20 "$node_url" -o "$tarball"
  fi
  rm -rf "$node_dir"
  tar -xJf "$tarball" -C "$tools_dir"
fi

export PATH="$node_dir/bin:$PATH"
cd "$project_root"

echo "Node: $(node -v)"
echo "npm:  $(npm -v)"

npm ci
npm run build
npm run lint
npm run privacy:audit
npm audit --audit-level=moderate

echo "macOS environment is ready."
