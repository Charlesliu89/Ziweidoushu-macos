#!/usr/bin/env bash
set -euo pipefail

if [[ -n "${BASH_VERSION:-}" ]]; then
  script_path="${BASH_SOURCE[0]}"
elif [[ -n "${ZSH_VERSION:-}" ]]; then
  script_path="${(%):-%x}"
else
  script_path="$0"
fi

script_dir="$(cd "$(dirname "$script_path")" && pwd)"
project_root="$(cd "$script_dir/.." && pwd)"
node_version="${WENMO_NODE_VERSION:-24.14.0}"

case "$(uname -s)" in
  Darwin) ;;
  *)
    echo "This environment script is for macOS." >&2
    return 1 2>/dev/null || exit 1
    ;;
esac

case "$(uname -m)" in
  arm64) node_arch="arm64" ;;
  x86_64) node_arch="x64" ;;
  *)
    echo "Unsupported macOS architecture: $(uname -m)" >&2
    return 1 2>/dev/null || exit 1
    ;;
esac

tool_node="$project_root/.tools/node-v${node_version}-darwin-${node_arch}"
if [[ ! -x "$tool_node/bin/node" ]]; then
  echo "Missing local Node.js at $tool_node" >&2
  echo "Run: bash scripts/setup-macos.sh" >&2
  return 1 2>/dev/null || exit 1
fi

export PATH="$tool_node/bin:$PATH"
export WENMO_PROJECT_ROOT="$project_root"
