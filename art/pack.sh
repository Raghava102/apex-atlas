#!/bin/sh
# Compress exported models: sh art/pack.sh <in-dir> <out-dir>
for f in "$1"/*.glb;do npx gltf-transform meshopt "$f" "$2/$(basename "$f")";done
