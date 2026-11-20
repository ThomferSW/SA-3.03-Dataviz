# Data'Sound

Data'Sound est un projet étudiant de datavisualisation consacré à l’évolution des supports musicaux et aux habitudes d’écoute. La page rassemble quatre graphiques interactifs : une chronologie historique, les écoutes par heure, le nombre de formats par famille et les artistes les plus présents dans les écoutes récentes.

## Données et sources

- `infos.json` regroupe des repères historiques indicatifs sur les supports, les appareils et les modes de distribution. Les sources documentaires sont indiquées sous les graphiques concernés.
- L’API publique ListenBrainz fournit les 50 dernières écoutes du compte `rob`, utilisées pour les graphiques horaires et le classement des artistes.
- Les infobulles donnent des précisions sur les éléments survolés. Elles sont également accessibles au clavier.
- Le lien « Mentions légales » du pied de page ouvre au clic une fenêtre contenant les informations légales, la transparence des données et la confidentialité ; elle se ferme avec Échap ou son bouton de fermeture.
- Un lien d’évitement facilite l’accès au contenu, les graphiques peuvent être parcourus au clavier et le bouton de la page d’accueil permet d’arrêter ou de relancer la rotation du vinyle.
- La rotation du vinyle démarre automatiquement, même si le système demande de réduire les animations ; le bouton permet de l’arrêter ou de la relancer.

Les repères de popularité sont estimatifs et ne représentent pas des parts de marché. Les heures d’écoute sont affichées selon le fuseau horaire de l’appareil qui consulte la page.

## Technologies

- HTML et CSS
- JavaScript (Fetch API)
- D3.js pour les graphiques
- ListenBrainz pour les données d’écoute publiques

## Lancer le projet

La page doit être servie via un serveur HTTP local pour permettre le chargement de `infos.json` et de la feuille de style. Par exemple, avec Python installé :

```bash
python -m http.server 8000
```

Ouvrir ensuite `http://localhost:8000` dans un navigateur. Les graphiques ListenBrainz nécessitent une connexion Internet.
