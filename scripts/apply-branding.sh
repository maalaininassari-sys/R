#!/usr/bin/env bash
# Réapplique l'identité ROOMIX (icônes, couleurs, démarrage) sur un projet android/ fraîchement généré.
set -euo pipefail
RES=android/app/src/main/res
cp -r branding/res/mipmap-* "$RES"/
mkdir -p "$RES/values" "$RES/drawable"
cp branding/res/values/*.xml "$RES/values/"
cp branding/res/drawable/*.xml "$RES/drawable/"
if [ -f "$RES/values/styles.xml" ]; then
  sed -i 's#@drawable/splash</item>#@drawable/splash_bg</item>#' "$RES/values/styles.xml"
fi
echo "Branding ROOMIX appliqué."
