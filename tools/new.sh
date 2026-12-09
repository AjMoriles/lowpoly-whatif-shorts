#!/usr/bin/env bash
# Start a project from a template:  tools/new.sh short my_topic   |   tools/new.sh channel_art my_channel
set -euo pipefail
cd "$(dirname "$0")/.."
kind="${1:?usage: tools/new.sh short|channel_art NAME}"; name="${2:?usage: tools/new.sh short|channel_art NAME}"
[[ "$name" =~ ^[A-Za-z0-9_-]+$ ]] || { echo "NAME: letters, digits, - and _ only" >&2; exit 2; }
[ -d "template/$kind" ] || { echo "unknown template: $kind (short | channel_art)" >&2; exit 2; }
dst="projects/$name"; [ -e "$dst" ] && { echo "$dst already exists" >&2; exit 1; }
mkdir -p projects
tar -C "template/$kind" --exclude=node_modules --exclude=build --exclude=stills --exclude=out -cf - . | (mkdir "$dst" && tar -C "$dst" -xf -)
(cd "$dst" && npm install --silent --no-audit --no-fund)
echo "created $dst"
