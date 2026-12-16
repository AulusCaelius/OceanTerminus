#!/bin/zsh -f
set -e
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node_bin="$(command -v node || true)"
if [[ -z "$node_bin" ]]; then
  candidates=("$HOME"/.nvm/versions/node/v*/bin/node(Nn))
  node_bin="${candidates[-1]:-}"
fi
if [[ -z "$node_bin" || ! -x "$node_bin" ]]; then
  print -r -- "需要 Node.js 20 或更新版本，本机实测为 24。"
  exit 1
fi
if [[ "${1:-}" == "--no-open" ]]; then
  shift
  exec "$node_bin" realtime/serve.mjs "$@"
fi
exec "$node_bin" realtime/serve.mjs --open "$@"
