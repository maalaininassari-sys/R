# ROOMIX — Rapport de tests

Exécution : `npm test` (Vitest 2, fake-indexeddb, jsdom 24) — **40 réussis / 40**, 0 échec.

Aussi exécutés : `tsc --noEmit` (0 erreur) et `npm run build` (OK), `npx cap sync android` (OK).


## i18n.test.ts

- ✔ i18n fr/ar et RTL chaque clé française existe en arabe et inversement, sans valeur vide
- ✔ i18n fr/ar et RTL l'arabe active dir=rtl et lang=ar, le français dir=ltr et lang=fr
- ✔ i18n fr/ar et RTL le choix de langue est conservé dans localStorage et rechargé
- ✔ i18n fr/ar et RTL les statuts et alertes sont traduits
- ✔ i18n fr/ar et RTL interpole les paramètres

## persistence.test.ts

- ✔ persistance hors ligne les données survivent à la fermeture et à la réouverture de la base
- ✔ persistance hors ligne restaure depuis la copie localStorage quand IndexedDB est vide
- ✔ persistance hors ligne la copie automatique suit les écritures
- ✔ persistance hors ligne export puis import JSON redonne les mêmes données
- ✔ persistance hors ligne rejette un fichier invalide sans toucher aux données
- ✔ export emploi du temps produit des en-têtes et des noms en français puis en arabe
- ✔ export emploi du temps filtre par professeur et protège le CSV (BOM, guillemets)

## rules.test.ts

- ✔ données initiales crée exactement 12 salles et les 25 tables
- ✔ données initiales n'écrase pas les données au second lancement
- ✔ règles de réservation empêche deux réservations approuvées qui se chevauchent
- ✔ règles de réservation autorise des créneaux contigus et une autre salle
- ✔ règles de réservation une demande en attente ne bloque pas, mais l'approbation re-vérifie le conflit
- ✔ règles de réservation tient compte de l'emploi du temps hebdomadaire existant
- ✔ règles de réservation bloque une salle fermée, puis la rouvre
- ✔ règles de réservation bloque pendant une maintenance
- ✔ règles de réservation bloque pendant une session d'examen
- ✔ règles de réservation bloque les jours fériés
- ✔ règles de réservation vérifie la capacité de la salle par rapport à l'effectif du groupe
- ✔ règles de réservation rejette les données invalides
- ✔ règles de réservation un échec ne laisse aucune écriture (transaction atomique)
- ✔ réservations récurrentes génère toutes les occurrences hebdomadaires
- ✔ réservations récurrentes annule tout si une seule date est en conflit
- ✔ réservations récurrentes annule tout si une date tombe un jour férié
- ✔ réservations récurrentes limite le nombre de semaines et approuve atomiquement
- ✔ statuts, statistiques et présence calcule libre / occupée / réservée
- ✔ statuts, statistiques et présence le taux d'utilisation reste entre 0 et 100
- ✔ statuts, statistiques et présence enregistre la présence

## security.test.ts

- ✔ appareil local et PIN administrateur génère un identifiant d'appareil stable
- ✔ appareil local et PIN administrateur refuse un PIN invalide et accepte 4 à 8 chiffres
- ✔ appareil local et PIN administrateur stocke un hachage SHA-256 salé, jamais le PIN en clair
- ✔ appareil local et PIN administrateur vérifie le PIN et protège le mode administrateur
- ✔ appareil local et PIN administrateur interdit de refaire l'initialisation du PIN
- ✔ appareil local et PIN administrateur un professeur ne peut pas exécuter d'action administrateur
- ✔ appareil local et PIN administrateur l'administrateur approuve et révoque un appareil

## ui.test.ts

- ✔ interface : parcours complet sans erreur PIN, rôle administrateur, tous les écrans, bascule arabe/RTL et mode sombre

## Non vérifié ici
- **Compilation Gradle / APK** : l'environnement de build n'a pas accès à `services.gradle.org` ni à Google Maven. Le workflow `.github/workflows/build-apk.yml` n'a donc pas été exécuté ; la configuration suit exactement les consignes (Java 17 Temurin, `platform-tools build-tools;34.0.0 platforms;android-34`, `chmod +x android/gradlew`, `assembleDebug`). Gradle Wrapper 8.2.1 (Capacitor 6), `compileSdk 34`.
- **Génération du PDF** (canvas + jsPDF) et **feuille de partage Android** : code non exécutable sous Node/jsdom ; à contrôler sur un appareil, notamment l'affichage de l'arabe dans le PDF.
- Rendu visuel sur téléphone (le parcours UI est testé en jsdom : navigation, PIN, réservation, bascule arabe/RTL, mode sombre).
- Les 13 tests de l'ancienne version n'ont pas été fournis : cette suite est nouvelle.
