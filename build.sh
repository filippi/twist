#!/bin/sh
set -eu
cd "$(dirname "$0")"
./node_modules/.bin/esbuild game.js --bundle --loader:.png=dataurl --outfile=aerovia.js --minify --legal-comments=inline
