#!/bin/sh
# site/model.js dosyasını üretir (depoya girmez). Önizleme: npm run site
set -e
cd "$(dirname "$0")/.."
npx esbuild ai/site_giris.ts --bundle --minify --format=esm --platform=browser --charset=utf8 --outfile=site/model.js --log-level=warning
