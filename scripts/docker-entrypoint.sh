#!/bin/sh
set -eu

npm run migrate

node scripts/warm-cache.mjs &

exec npm run standalone
