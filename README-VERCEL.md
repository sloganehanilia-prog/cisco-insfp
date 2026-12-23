# NetLab IOS — By BAKOURI Lamine
## Édition portable Vercel — version 17

Cette archive contient les sources du site NetLab de la version de travail mise à jour le 23 décembre 2026, ainsi qu’un adaptateur d’hébergement statique et une configuration Vercel.

### Nouveautés v17 — organisation du laboratoire
- Le profil modem/ONT est présenté comme un terminal en mode pont : fiche physique adaptée, absence de champ IPv4 terminal et exclusion des listes de sélection de ping. Le moteur de simulation n’a pas été modifié.
- La rubrique Matériel → Périphériques contient huit objets graphiques (imprimantes, scanner, NAS, téléphone IP, caméra IP, portable, tablette). Un symbole de modem-routeur distinct se trouve dans Modems / ONT. Ces objets ne participent pas au calcul des échanges réseau ; ils peuvent être nommés, déplacés, supprimés et associés à un équipement par un trait en pointillés de présentation.
- Sélectionnez un équipement puis utilisez la fiche Étiquette de schéma pour ajouter, modifier ou retirer un texte. Ce texte suit sa position.
- Le bouton + Zone colorée ajoute une zone de présentation avec titre modifiable. Déplacez-la par son titre et redimensionnez-la par son coin ; modifiez aussi la couleur, l’opacité et les dimensions dans l’inspecteur. Déplacer une zone ne déplace pas les appareils qu’elle encadre.
- Les objets, zones et étiquettes sont conservés dans les projets locaux, les exports JSON et l’historique d’annulation. Les anciens projets s’ouvrent avec un schéma d’annotations vide.

### Déploiement
1. Décompressez le ZIP. Le dossier qui contient `package.json` et `vercel.json` est la racine du projet.
2. Importez ce dossier dans votre dépôt Git (par exemple GitHub), puis créez un projet Vercel à partir de ce dépôt.
3. Utilisez le préréglage de framework **Other**, si Vercel demande un choix. Les réglages présents dans `vercel.json` définissent la commande de build `npm run build` et le dossier de sortie `dist`. Il n’y a pas de dépendances npm externes à installer.
4. Lancez le déploiement depuis Vercel.

### Vérification locale
Le build s’exécute avec Node.js : `npm run build`. Il génère le dossier `dist` contenant la version statique prête à héberger. Les tests pédagogiques et de géométrie s’exécutent respectivement avec `npm run test:learning` et `npm run test:grid`. Le test des annotations et objets graphiques s’exécute avec `npm run test:diagram`. Le contrôle interactif dans Chromium n’a pas pu être réalisé dans cet environnement.

### Composition
- `web/` : code frontend de la version 17, cours, référentiel et laboratoire virtuel.
- `scripts/build-vercel.mjs` : construction statique destinée à Vercel.
- `scripts/vercel-local.js` : remplace uniquement l’accès à la sauvegarde cloud par un rappel des options locales.
- `worker/` et `scripts/build.mjs` : anciennes sources d’hébergement Sites, conservées à titre d’archive ; elles ne sont pas exécutées par Vercel.
- `tests/` : tests de la version source.

### Important — sauvegardes et accès
Le stockage cloud de la version ChatGPT utilise un service d’identité et une liaison de stockage spécifiques à l’hébergement Sites. Il n’est pas transféré ni actif sur Vercel. La nouvelle version utilise les fonctions locales déjà présentes (brouillon, projets nommés, apprentissage, export/import JSON). La progression locale est propre au navigateur et au domaine : elle ne se synchronise pas automatiquement avec le site précédent. Exportez vos projets depuis le site actuel puis importez-les sur Vercel si nécessaire.

La configuration d’identité du site d’origine n’est pas incluse : `.openai/hosting.example.json` est un exemple anonymisé. La confidentialité du nouveau site dépend des réglages de votre projet Vercel. Ce ZIP ne publie rien sur votre compte.

Le simulateur est un outil pédagogique virtuel et simplifié, pas une émulation exhaustive de Cisco IOS ni une intervention sur des équipements réels.

La version 17 ajoute les favicons SVG, ICO, PNG et l’icône Apple.
