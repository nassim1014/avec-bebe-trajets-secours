# Avec bébé — trajets & secours

Application web progressive (PWA), en français, pour accéder rapidement aux secours et organiser les déplacements avec bébé depuis Épinay-sur-Orge.

## Fonctionnalités

- Raccourcis téléphoniques vers le 15 (SAMU), le 112 et le 18 (pompiers).
- Informations utiles à transmettre au régulateur, et rappel de demander conseil avant de partir vers les urgences.
- Accès à G7 Famille, itinéraires de transports en commun et consignes de l’hôpital Paris-Saclay à Orsay.
- Âge de l’enfant calculé à la volée depuis sa date de naissance.
- Adresse privée importable, copiable sans être affichée sur l’écran principal.
- Fonctionnement hors ligne pour la page et les numéros enregistrés après le premier chargement.

## Confidentialité

`config/profile.private.json` contient le profil de départ fourni par la famille. Il est ignoré par Git et ne doit jamais être publié. Le site public ne contient ni adresse ni date de naissance. Pour configurer chaque navigateur, importer ce fichier depuis Réglages, ou saisir le profil directement dans l’application. Les données saisies sont conservées dans le stockage local du navigateur : l’import est à répéter sur chaque téléphone ou ordinateur.

La configuration privée est personnelle. Ne la téléversez jamais sur GitHub, Streamlit ou un hébergeur. En cas de publication, ne déployez que les fichiers du site et le profil d’exemple.

## Lancer localement

Ouvrir `index.html` fonctionne pour l’interface de base. Pour l’installation PWA et le mode hors ligne, servir le dossier via un serveur HTTP local (par exemple `python -m http.server 8000`) puis visiter `http://localhost:8000`.

## Publication gratuite

Le site est statique : GitHub Pages peut l’héberger gratuitement avec un dépôt public. Le workflow `.github/workflows/pages.yml` publie automatiquement le site à chaque push sur `main`. **Exclure `config/profile.private.json` et garder le dépôt public sans données personnelles.** Le lien public ne contient aucune donnée familiale ; chaque navigateur reçoit son profil privé séparément par import.

Streamlit Community Cloud est aussi gratuit pour prototyper des applications Python, mais n’apporte pas d’avantage à cette page statique. La PWA évite un serveur en permanence et s’installe depuis le navigateur sur téléphone et PC.

## Limites importantes

Cette application n’est pas un service médical. Elle n’appelle personne automatiquement, ne géolocalise pas, ne décide pas du moyen de transport et ne réserve pas un taxi à la place du parent. Les liens externes et la disponibilité des sièges dépendent des opérateurs. En cas d’urgence médicale, contacter les secours en premier.
