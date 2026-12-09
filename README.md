# Data'Sound

Data'Sound est un projet étudiant de datavisualisation consacré à l’évolution des supports musicaux depuis 1877. La page rassemble quatre graphiques interactifs : une chronologie des supports, les revenus mondiaux de la musique enregistrée (IFPI), les revenus par format aux États-Unis (RIAA) et le retour du vinyle (RIAA).

## Données et sources

- `infos.json` regroupe des repères historiques indicatifs sur les supports, les appareils et les modes de distribution. Les sources documentaires sont indiquées sous les graphiques concernés.
- La RIAA (Recording Industry Association of America) fournit les revenus américains par format, de 1973 à 2025, via sa base de données publique.
- L’IFPI (International Federation of the Phonographic Industry) fournit les revenus mondiaux de la musique enregistrée, de 1999 à 2025.
- Les infobulles donnent des précisions sur les éléments survolés. Elles sont également accessibles au clavier.
- Le lien « Mentions légales » du pied de page ouvre au clic une fenêtre contenant les informations légales, la transparence des données et la confidentialité ; elle se ferme avec Échap ou son bouton de fermeture.
- Un lien d’évitement facilite l’accès au contenu, les graphiques peuvent être parcourus au clavier et le bouton de la page d’accueil permet d’arrêter ou de relancer la rotation du vinyle.
- La rotation du vinyle démarre automatiquement, même si le système demande de réduire les animations ; le bouton permet de l’arrêter ou de la relancer.

Les repères de popularité sont estimatifs et ne représentent pas des parts de marché. Le graphique sur le vinyle utilise des dollars constants 2025 ; les autres revenus sont en dollars courants.

## Technologies

- HTML et CSS
- JavaScript et D3.js (chargement des données avec `d3.json`)
- RIAA pour les revenus américains, IFPI pour les revenus mondiaux

## Lancer le projet

La page doit être servie via un serveur HTTP local pour permettre le chargement des fichiers JSON (`infos.json`, `ifpi-revenus-mondiaux.json`, `riaa-succession-formats.json`, `riaa-vinyle-cd.json`) et de la feuille de style. Par exemple, avec Python installé :

```bash
python -m http.server 8000
```

Ouvrir ensuite `http://localhost:8000` dans un navigateur. Les graphiques ListenBrainz nécessitent une connexion Internet.

## Publier sur GitHub Pages

Le workflow GitHub Actions du dépôt publie automatiquement le site à chaque envoi sur la branche `main`. Pour l’activer :

1. Dans les paramètres du dépôt, ouvrir **Pages**.
2. Dans **Build and deployment**, choisir **GitHub Actions** comme source.
3. Envoyer les modifications sur `main`, puis vérifier la réussite du workflow **Deploy to GitHub Pages** dans l’onglet **Actions**.

Le site sera disponible à l’adresse `https://thomfersw.github.io/SA-3.03-Dataviz/`. Le workflow peut aussi être lancé manuellement depuis **Actions** avec **Run workflow**. Le site étant statique, aucune étape de compilation n’est nécessaire.
