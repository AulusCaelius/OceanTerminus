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
    prepare) set -- ;;
    shade)
        exec "$blender" --background --factory-startup --disable-autoexec blender_work/Hall-v1.blend --python-exit-code 1 --python "$here/shade.py" -- "$tag" "${3:-1.30}";;
    check|publish) set -- "blender_work/Hall-$tag.blend"; test -f "$1";;
    *) echo 'Usage: sh tools/hall/export.sh {prepare|shade|check|publish} [tag] [endX for shade]' >&2; exit 2;;
esac
if [ "$mode" = publish ]; then
    sh "$here/export.sh" check "$tag"
    exec node "$here/verify.mjs" "$tag" --publish
fi
exec "$blender" --background --factory-startup --disable-autoexec "$@" --python-exit-code 1 --python "$here/build.py" -- "$mode" "$tag"
