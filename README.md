# Avec bébé — trajets & secours

Application web progressive (PWA) en français pour comparer les déplacements avec bébé depuis le téléphone ou l’ordinateur.

## Fonctionnement

- Trois situations : petite sortie avec destination au choix, pédiatre à Paris 13ᵉ (adresse provisoire à confirmer), urgences pédiatriques de l’Hôpital Paris-Saclay à Orsay.
- Position de départ obtenue sur l’appareil au clic, sans utiliser l’adresse du domicile et sans conserver les coordonnées après fermeture de la page.
- Comparaison locale des transports en commun, d’un taxi G7 Famille et d’Uber si le parent confirme disposer de son propre siège auto.
- Itinéraire Google Maps prérempli. Le lien Uber préremplit aussi le trajet après ajout d’un Client ID développeur dans Réglages. Le lien G7 n’accepte pas publiquement de destination préremplie : le site le signale et permet de copier les coordonnées du départ.
- Profil bébé local avec âge calculé, mesures facultatives et numéro facultatif d’un proche. Le bouton SMS prépare « urgence bébé test » dans l’application Messages, sans envoyer le message.
- Boutons d’appel au 15, 112, 18 et aux urgences pédiatriques d’Orsay.

## Estimations et limites

L’application n’a pas d’accès aux tarifs Uber, aux disponibilités taxi ou aux temps de circulation en direct. Les billets de transport sont indiqués selon les tarifs IDFM 2026. La fourchette taxi est une approximation calculée dans le navigateur à partir des tarifs réglementés Essonne 2026, d’une distance routière évaluée et du tarif minimum. Elle n’est ni un devis G7, ni un prix garanti.

Une géolocalisation en arrière-plan n’est pas possible avec cette PWA. La position est demandée après une action de l’utilisateur. Elle reste en mémoire durant la page et n’est transmise à Google Maps, Uber ou à un autre fournisseur que si son lien est ouvert. Pour une destination libre, le texte saisi est envoyé à OpenStreetMap Nominatim afin d’obtenir ses coordonnées.

En situation d’urgence, appeler d’abord le 15 (SAMU), le 112 si besoin ou le 18 pour les pompiers. La comparaison ne propose des trajets autonomes qu’après confirmation que le 15 ou le 112 l’a conseillé. L’application ne diagnostique pas, ne contacte pas les secours, n’envoie pas de SMS automatiquement et ne réserve pas de véhicule.

## Données privées

Le fichier config/profile.private.json est ignoré par Git et ne doit jamais être publié. Il peut inclure des informations personnelles, mais la version actuelle de l’application ignore l’adresse lorsqu’on importe le profil. La date de naissance, la taille, le poids et le téléphone facultatif restent dans le stockage local du navigateur. La configuration doit être répétée sur chaque appareil.

## Lancer localement

Pour tester la PWA, servir le dossier avec un serveur HTTP local (par exemple python -m http.server 8000) puis visiter http://localhost:8000. La géolocalisation nécessite HTTPS ou localhost.

## Publication gratuite

Le site statique est publié gratuitement via GitHub Pages et .github/workflows/pages.yml. La PWA peut être installée depuis le navigateur sur téléphone et PC. Le dépôt public ne doit contenir que config/profile.example.json, jamais le profil privé.
