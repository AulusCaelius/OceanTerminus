#!/bin/sh
# Run from any working directory. Only project-relative paths are allowed.
set -eu
here="$(CDPATH='' cd "$(dirname "$0")" && pwd)"
cd "$here/../.."
blender="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
mode="${1:-check}"
tag="${2:-v4}"
case "$tag" in
    ''|*[!a-zA-Z0-9_-]*) echo "Invalid revision" >&2; exit 2;;
esac
case "$mode" in
    prepare) source=blender_work/Source_Stage10.blend;;
    check|publish|render|details|geometry) source="blender_work/OceanTerminus-$tag.blend";;
    *) echo "Usage: sh tools/blender/export.sh {prepare|check|publish|render|details|geometry} [revision]" >&2; exit 2;;
esac
test -f "$source" || { echo "Missing $source" >&2; exit 2; }
if [ "$mode" = publish ]; then
    sh "$here/export.sh" check "$tag"
    node "$here/pack.mjs" "$tag"
    node "$here/audit.mjs" "$tag"
    node "$here/occlusion.mjs" "$tag"
    node "$here/pack.mjs" "$tag" --publish
    node "$here/occlusion.mjs" "$tag" --publish --reuse
    exec node "$here/audit.mjs" "$tag" --live
fi
exec "$blender" --background --factory-startup --disable-autoexec "$source" --python-exit-code 1 --python "$here/export.py" -- "$mode" "$tag"
