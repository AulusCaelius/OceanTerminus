#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
npm --prefix realtime run build
export OCEAN_REPLAY=validation/realtime/edition-loop/session.json
export OCEAN_COAST_REPLAY=validation/realtime/edition-coast/session.json
export OCEAN_PARK_REPLAY=validation/realtime/edition-park/session.json
node --test --test-concurrency=1 tools/explore/*.test.mjs
node tools/explore/replay.mjs validation/realtime/edition-hall/session.json \
  validation/realtime/edition-ride/session.json validation/realtime/edition-transfer/session.json
