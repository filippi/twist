#!/bin/sh
# npm ci dans aerovia/, puis : sh mondes/build.sh
set -eu
cd "$(dirname "$0")"
node solve.test.mjs
NODE_PATH=../aerovia/node_modules ../aerovia/node_modules/.bin/esbuild main.js --bundle --minify --outfile=mondes.js
