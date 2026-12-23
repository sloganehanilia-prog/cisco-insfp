# NetLab IOS — By BAKOURI Lamine
## Édition portable Vercel — version 20

Cette archive contient les sources du site NetLab de la version de travail mise à jour le 23 décembre 2026, ainsi qu’un adaptateur d’hébergement statique et une configuration Vercel.

### V20 — Tester Internet

Pour reprendre un brouillon V19, ouvrez-le puis sélectionnez Tester Internet. La passerelle par défaut du fournisseur est rattachée au port de la ligne lors du chargement. Le simulateur conserve les IPv4 personnalisées et les ports désactivés. Le ping du Cloud tient compte du NAT pour le retour vers un client privé.

Pour partir de zéro, ajoutez Cloud Internet et Modem-routeur ADSL (MR1). Utilisez Auto câble et choisissez ADSL. Reliez un PC à MR1 directement ou par un switch. Pour une tablette, utilisez l’association Wi-Fi. Dans Tester Internet, choisissez le client puis demandez un bail DHCP. Une IP manuelle reste en place. Les tests vérifient le trajet IP puis le DNS et le site virtuel google.com. Animer le ping Internet utilise l’IP seule pour isoler une panne de DNS.

Pour étudier une panne, créez un Bureau connecté après sauvegarde. Modifiez le DNS du pool de MR1 vers une adresse inutilisée et renouvelez le bail du portable. Observez la réussite IP puis l’échec DNS. Remettez 203.0.113.53 et renouvelez le bail. Les domaines google.com, example.com et iana.org sont simulés localement.

### Périphériques intégrés
Dans Simulateur réseau, ouvrez « Bureau connecté » puis « Envoyer le ping ». Le portable et l’imprimante Wi-Fi sont configurés sur le même LAN. La box virtuelle dessert le LAN par DHCP, NAT/PAT et ADSL. Cette option remplace le brouillon après confirmation. Exportez vos anciens travaux en JSON par précaution.

Dans Matériel → Périphériques, choisissez un modèle. Dans Interfaces, activez Ethernet ou Wi-Fi, puis reliez-le par câble ou utilisez Associer Wi-Fi. Un seul support est actif par terminal. Pour en changer, déconnectez la liaison existante. Sélectionnez Obtenir une IP par DHCP si un serveur est présent, ou renseignez le masque et l’IPv4. Les profils Wi-Fi doivent correspondre. Le modem-routeur propose simultanément le LAN filaire et Wi-Fi. Le modem ADSL pont reste un équipement distinct.

Le moteur calcule les liaisons, IP, ping, DHCP, DNS et accès au Cloud simulé. Les activités métier comme l’impression et les appels sont des exercices de joignabilité IP simplifiés. Les services matériels et leurs protocoles spécifiques ne sont pas émulés.

Les anciens objets V18 sont convertis en appareils actifs. Les liaisons compatibles sont reprises. Les associations suspendues ou incompatibles sont signalées dans l’inspecteur. Vérifiez les adresses après import. Les étiquettes et zones restent enregistrées.

Contrôles : tests Node du moteur et de l’interface avec DOM simulé. Le rendu visuel dans un navigateur n’a pas été vérifié. La publication sur Vercel est séparée.

### Déploiement
1. Décompressez le ZIP. Le dossier qui contient `package.json` et `vercel.json` est la racine du projet.
2. Importez ce dossier dans votre dépôt Git (par exemple GitHub), puis créez un projet Vercel à partir de ce dépôt.
3. Utilisez le préréglage de framework **Other**, si Vercel demande un choix. Les réglages présents dans `vercel.json` définissent la commande de build `npm run build` et le dossier de sortie `dist`. Il n’y a pas de dépendances npm externes à installer.
4. Lancez le déploiement depuis Vercel.

### Vérification locale
Le build s’exécute avec Node.js : `npm run build`. Il génère le dossier `dist` contenant la version statique prête à héberger. Les tests pédagogiques et de géométrie s’exécutent respectivement avec `npm run test:learning` et `npm run test:grid`. Le test des annotations s’exécute avec `npm run test:diagram`. Celui des périphériques avec `npm run test:peripherals`. Le contrôle interactif dans Chromium n’a pas pu être réalisé dans cet environnement.

### Composition
- `web/` : code frontend de la version 20, cours, référentiel et laboratoire virtuel.
- `scripts/build-vercel.mjs` : construction statique destinée à Vercel.
- `scripts/vercel-local.js` : remplace uniquement l’accès à la sauvegarde cloud par un rappel des options locales.
- `worker/` et `scripts/build.mjs` : anciennes sources d’hébergement Sites, conservées à titre d’archive ; elles ne sont pas exécutées par Vercel.
- `tests/` : tests de la version source.

### Important — sauvegardes et accès
Le stockage cloud de la version ChatGPT utilise un service d’identité et une liaison de stockage spécifiques à l’hébergement Sites. Il n’est pas transféré ni actif sur Vercel. La nouvelle version utilise les fonctions locales déjà présentes (brouillon, projets nommés, apprentissage, export/import JSON). La progression locale est propre au navigateur et au domaine : elle ne se synchronise pas automatiquement avec le site précédent. Exportez vos projets depuis le site actuel puis importez-les sur Vercel si nécessaire.

La configuration d’identité du site d’origine n’est pas incluse : `.openai/hosting.example.json` est un exemple anonymisé. La confidentialité du nouveau site dépend des réglages de votre projet Vercel. Ce ZIP ne publie rien sur votre compte.

Le simulateur est un outil pédagogique virtuel et simplifié, pas une émulation exhaustive de Cisco IOS ni une intervention sur des équipements réels.

La version 20 ajoute les favicons SVG, ICO, PNG et l’icône Apple.
