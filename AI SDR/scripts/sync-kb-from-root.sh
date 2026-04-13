#!/usr/bin/env bash
# After saving kb.txt at repo root (File → Save), run from repo root:
#   bash scripts/sync-kb-from-root.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -f "$ROOT/kb.txt" ]]; then
  cp "$ROOT/kb.txt" "$ROOT/knowledge-base/kb.txt"
  echo "Copied kb.txt → knowledge-base/kb.txt"
else
  echo "No kb.txt at repo root. Save your KB file as kb.txt first, or edit knowledge-base/kb.txt directly."
  exit 1
fi
