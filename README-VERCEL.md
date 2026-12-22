# NetLab IOS — By BAKOURI Lamine
## Édition portable Vercel — version 16

Cette archive contient les sources du site NetLab de la version publiée le 23 décembre 2026, ainsi qu’un adaptateur d’hébergement statique et une configuration Vercel.

### Déploiement
1. Décompressez le ZIP. Le dossier qui contient `package.json` et `vercel.json` est la racine du projet.
2. Importez ce dossier dans votre dépôt Git (par exemple GitHub), puis créez un projet Vercel à partir de ce dépôt.
3. Utilisez le préréglage de framework **Other**, si Vercel demande un choix. Les réglages présents dans `vercel.json` définissent la commande de build `npm run build` et le dossier de sortie `dist`. Il n’y a pas de dépendances npm externes à installer.
4. Lancez le déploiement depuis Vercel.

### Vérification locale
Le build s’exécute avec Node.js : `npm run build`. Il génère le dossier `dist` contenant la version statique prête à héberger. Les tests pédagogiques et de géométrie s’exécutent respectivement avec `npm run test:learning` et `npm run test:grid`.

### Composition
- `web/` : code frontend de la version 16, cours, référentiel et laboratoire virtuel.
- `scripts/build-vercel.mjs` : construction statique destinée à Vercel.
- `scripts/vercel-local.js` : remplace uniquement l’accès à la sauvegarde cloud par un rappel des options locales.
- `worker/` et `scripts/build.mjs` : anciennes sources d’hébergement Sites, conservées à titre d’archive ; elles ne sont pas exécutées par Vercel.
- `tests/` : tests de la version source.

### Important — sauvegardes et accès
Le stockage cloud de la version ChatGPT utilise un service d’identité et une liaison de stockage spécifiques à l’hébergement Sites. Il n’est pas transféré ni actif sur Vercel. La nouvelle version utilise les fonctions locales déjà présentes (brouillon, projets nommés, apprentissage, export/import JSON). La progression locale est propre au navigateur et au domaine : elle ne se synchronise pas automatiquement avec le site précédent. Exportez vos projets depuis le site actuel puis importez-les sur Vercel si nécessaire.

La configuration d’identité du site d’origine n’est pas incluse : `.openai/hosting.example.json` est un exemple anonymisé. La confidentialité du nouveau site dépend des réglages de votre projet Vercel. Ce ZIP ne publie rien sur votre compte.

Le simulateur est un outil pédagogique virtuel et simplifié, pas une émulation exhaustive de Cisco IOS ni une intervention sur des équipements réels.

La version 16 ajoute les favicons SVG, ICO, PNG et l’icône Apple.
