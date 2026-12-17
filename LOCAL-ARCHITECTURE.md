# ROOMIX — Architecture locale (hors ligne)

Aucun backend : pas de Supabase, pas de Firebase, aucune requête réseau. Tout fonctionne dans la WebView Capacitor.

| Couche | Fichier | Rôle |
|---|---|---|
| Stockage | `src/db.ts` | IndexedDB via Dexie, 25 tables. Copie automatique différée vers `localStorage` (`roomix_backup_v1`). Export/import JSON atomique. |
| Données initiales | `src/seed.ts` | Au premier lancement : 12 salles (Salle 01 à 12), équipements, 6 enseignants, matières, groupes G1–G4, emploi du temps hebdomadaire, jours fériés, 1 session d'examen, 1 maintenance, 3 réservations d'exemple. |
| Sécurité | `src/security.ts` | Identifiant d'appareil, PIN administrateur (SHA-256 + sel), rôle de session, approbation d'appareils. |
| Règles métier | `src/service.ts` | Toute écriture passe par une transaction Dexie : `checkSlot` puis écriture. Un échec annule tout. |
| i18n | `src/i18n.ts` | Français + arabe, `dir`/`lang` posés sur `<html>`, choix conservé dans `roomix_lang`. Le typage force chaque clé à exister dans les deux langues. |
| Export | `src/exporter.ts` | CSV (UTF-8 BOM, séparateur `;`), PDF (tableau dessiné sur canvas pour l'arabe puis inséré avec jsPDF), JSON. Android : fichier en cache + feuille de partage. |
| Interface | `src/main.ts`, `src/style.css` | 24 écrans, propriétés CSS logiques (miroir RTL automatique), mode sombre. |

## Règles de réservation (ordre des contrôles)
`invalid` → `closed` → `maintenance` → `holiday` → `exam` → `capacity` → `conflict`.
Les emplois du temps hebdomadaires, les réservations approuvées, les occurrences récurrentes approuvées et les sessions d'examen occupent la salle. Une demande « en attente » ne bloque pas ; l'approbation refait tous les contrôles.
Récurrence : toutes les occurrences sont validées dans une seule transaction (1 à 52 semaines) ; une seule date en échec annule l'ensemble.

## Statuts d'une salle (calculés en direct)
`Fermée` (fermée ou maintenance) · `Occupée` (cours ou réservation en cours) · `Réservée` (réservation approuvée plus tard dans la journée) · `Libre`.

## Limites connues
- Les données sont propres à l'appareil : il n'y a pas de synchronisation entre téléphones (utiliser l'export/import JSON).
- La sauvegarde JSON n'inclut pas le PIN ni l'identifiant d'appareil.
- Excel : export CSV (s'ouvre dans Excel), pas de format .xlsx natif.
