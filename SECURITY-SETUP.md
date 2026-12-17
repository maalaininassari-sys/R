# ROOMIX — Initialisation du PIN administrateur

Il n'y a ni e-mail, ni mot de passe, ni OTP.

1. **Premier lancement** : l'écran 2 « Identification de l'appareil » génère un identifiant local (UUID, `roomix_device_id`) et demande de créer un PIN de 4 à 8 chiffres.
2. Le PIN n'est jamais stocké en clair : `SHA-256(sel + ":" + PIN)` avec un sel aléatoire de 16 octets (Web Crypto), dans `localStorage` (`roomix_admin_pin`). La création n'est possible qu'une fois.
3. **Choix du rôle** : « Administrateur » exige le PIN. « Professeur » ne demande que le choix d'un profil enseignant, sans droits d'administration.
4. L'appareil qui a créé le PIN est enregistré comme **approuvé**. L'administrateur peut ensuite approuver ou révoquer des appareils (Paramètres → Appareils autorisés). Un appareil révoqué ne peut plus envoyer de demandes de réservation.
5. Les actions réservées à l'administrateur (accepter/refuser, fermer une salle, approuver un appareil) sont refusées dans la couche service (`forbidden`) même si l'interface était contournée.

## Réinitialiser un PIN oublié
Il n'existe pas de récupération à distance. Désinstaller l'application ou vider ses données efface le PIN et les données : exporter d'abord une sauvegarde JSON (Export → Sauvegarde JSON).

## Limites
Le PIN est protégé contre la lecture accidentelle, pas contre un appareil rooté ou débogué. Pas de verrouillage après essais multiples dans cette version.
