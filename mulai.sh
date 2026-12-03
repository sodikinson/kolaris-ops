#!/usr/bin/env bash
set -euo pipefail
akar="$(cd "$(dirname "$0")" && pwd)"
if [ ! -f "$akar/web/dist/index.html" ] || [ -n "$(find "$akar/web/src" -newer "$akar/web/dist/index.html" -print -quit)" ]; then
  (
    cd "$akar/web"
    [ -d node_modules ] || pnpm install --frozen-lockfile
    pnpm build
  )
fi
exec cargo run --release --quiet --manifest-path "$akar/server/Cargo.toml" -- "$@"
