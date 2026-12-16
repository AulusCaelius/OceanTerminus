#!/bin/sh
# Generate into the workspace, never overwrite shipped runtime assets.
set -eu
cd "$(dirname "$0")/.."
case "${1:-all}" in
  models)
    if [ ! -e blender_work/Harbour-v1.blend ]; then sh tools/props/export.sh prepare v1; fi
    sh tools/props/export.sh check v1
    node tools/props/verify.mjs v1
    if [ ! -e blender_work/Hall-v1.blend ]; then sh tools/hall/export.sh prepare v1; fi
    sh tools/hall/export.sh check v1
    node tools/hall/verify.mjs v1
    if [ ! -e blender_work/Hall-v3.blend ]; then sh tools/hall/export.sh shade v3 .54; fi
    sh tools/hall/export.sh check v3
    node tools/hall/verify.mjs v3
    ;;
  island)
    mkdir -p exports/versions
    asset=exports/versions/ocean-v4-meshopt.glb
    if [ ! -e "$asset" ]; then cp realtime/public/assets/ocean.glb "$asset"; fi
    node tools/blender/audit.mjs v4 --live
    node tools/blender/occlusion.mjs v4 --rays 64
    cmp exports/versions/occlusion-v4-s64.bin realtime/public/assets/occlusion.bin
    echo "Island geometry checked and occlusion matched."
    ;;
  all)
    sh tools/rebuild.sh island
    sh tools/rebuild.sh models
    ;;
  *) echo "Usage: sh tools/rebuild.sh [island|models|all]" >&2; exit 2;;
esac
