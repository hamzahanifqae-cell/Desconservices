#!/usr/bin/env bash
# Builds everything needed to put Desconservices on cPanel (Setup Node.js App + PostgreSQL).
# Run from the project folder:  bash deploy/build-cpanel.sh
# Output (in deploy/out/):
#   desconservices-app.zip      -> upload + extract into the Node.js app folder (e.g. ~/desconservices)
#   desconservices-db.sql       -> import into the cPanel PostgreSQL database (phpPgAdmin or psql)
#   desconservices-uploads.zip  -> extract into the uploads folder (UPLOAD_DIR)
#   environment-variables.txt   -> the variables to add in Setup Node.js App
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=deploy/out
APP=$OUT/app
rm -rf "$OUT" && mkdir -p "$APP"

echo "1/5  Building the app (standalone)…"
npm run build >/dev/null

echo "2/5  Assembling the server package…"
cp -R .next/standalone/. "$APP/"
mkdir -p "$APP/.next" && cp -R .next/static "$APP/.next/static"
rm -rf "$APP/public" && cp -R public "$APP/public"
rm -rf "$APP/public/mockups"                                  # design mock-ups, not part of the site
rm -rf "$APP/backups"                                         # private database copies and logins stay on this computer
rm -rf "$APP/node_modules/@img" "$APP/node_modules/sharp"     # macOS-only image library (unused: images are not resized)
rm -f "$APP"/.env "$APP"/.env.* 2>/dev/null || true            # secrets go in cPanel, never in the zip
cp deploy/app.js "$APP/app.js"                                 # cPanel "Application startup file"
mkdir -p "$APP/tmp"                                            # Passenger: touch tmp/restart.txt to restart
(cd "$APP" && zip -qr ../desconservices-app.zip . -x '.DS_Store')

echo "3/5  Exporting the database…"
# Plain INSERT statements and no owners/permissions, so it imports into any PostgreSQL (phpPgAdmin or psql).
# Sign-ins and wrong password tries on this computer stay on this computer.
pg_dump --no-owner --no-privileges --no-comments --column-inserts --quote-all-identifiers \
  --exclude-table-data='*.sessions' --exclude-table-data='*.attempts' factoryfix \
  | grep -v '^\\restrict' | grep -v '^\\unrestrict' | grep -v '^SET transaction_timeout' \
  | sed 's/"public"\./"desconservices"./g' \
  | awk '!done && /^SET default_tablespace/ { print "CREATE SCHEMA IF NOT EXISTS \"desconservices\";"; print ""; done=1 } { print }' \
  > "$OUT/desconservices-db.sql"
# The cPanel database user may not create tables in "public", so everything goes into its own schema
# "desconservices" (the app sets DATABASE_SCHEMA=desconservices to find it).

echo "4/5  Packing uploaded job photos and documents…"
if [ -d uploads ] && [ -n "$(ls -A uploads 2>/dev/null)" ]; then (cd uploads && zip -qr ../$OUT/desconservices-uploads.zip .); else echo "     (no uploads yet)"; fi

echo "5/5  Writing the environment variable list…"
cp deploy/environment-variables.txt "$OUT/environment-variables.txt"

ls -lh "$OUT" | sed 1d
echo "Done. Follow deploy/CPANEL-DEPLOY.md"
