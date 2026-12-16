#!/bin/sh
set -eu
here="$(CDPATH='' cd "$(dirname "$0")" && pwd)"
cd "$here/../.."
blender="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
mode="${1:-check}"
tag="${2:-v1}"
case "$tag" in
    ''|*[!a-zA-Z0-9_-]*) echo 'Invalid tag' >&2; exit 2;;
esac
case "$mode" in
    prepare|probe) set -- ;;
    check|publish) set -- "blender_work/Harbour-$tag.blend"; test -f "$1";;
    *) echo 'Usage: sh tools/props/export.sh {prepare|check|publish} [tag]' >&2; exit 2;;
esac
if [ "$mode" = publish ]; then
    sh "$here/export.sh" check "$tag"
    exec node "$here/verify.mjs" "$tag" --publish
fi
exec "$blender" --background --factory-startup --disable-autoexec "$@" --python-exit-code 1 --python "$here/build.py" -- "$mode" "$tag"
