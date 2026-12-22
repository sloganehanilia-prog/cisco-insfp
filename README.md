# NetLab IOS
Plateforme pédagogique indépendante en français. Ouvrir `dist/index.html` dans un navigateur ou déployer ce dépôt sur un hébergeur statique (Vercel : framework Other, dossier de sortie dist). Le simulateur exécute un sous-ensemble pédagogique de Cisco IOS sur des équipements fictifs, pas les véritables images IOS. Les configurations restent dans le navigateur.

## Laboratoire Pro
16 profils matériels et 20 profils de câbles, ports modifiables, câblage par sélection, topologie déplaçable, import/export JSON, configurations TXT, tracé ICMP Request/Reply, contrôles de lecture et diagnostic L1/L2/L3. Quatre TP guidés, dont un exercice de dépannage à trois défauts. Les ports et câbles sont des profils pédagogiques représentatifs, non une émulation matérielle exhaustive ni une promesse sur les produits 2027 ; les modules optiques compatibles sont supposés. Aucun trafic réseau réel.

Tests : `node tests/engine.test.cjs` et `node tests/pro-engine.test.cjs`.

## Version 3 — atelier et projets
Suppression immédiate des équipements/câbles, annuler/rétablir (25 modifications en mémoire), réinitialisation totale ou du TP, sauvegarde automatique du brouillon et jusqu'à 20 projets nommés dans le stockage du navigateur. La réinitialisation ne supprime pas les projets nommés. Exportez les JSON pour une copie durable et portable : le stockage local est propre au navigateur, au profil et au domaine, il n'est pas synchronisé avec un compte cloud.

Le suivi ICMP se termine automatiquement : les marqueurs disparaissent, le rapport et la correction restent consultables. Le contrôle de configuration signale des défauts physiques, des terminaux non connectés, des adresses en double et des incohérences VLAN/passerelle. Le terminal propose une configuration par lot. Nouveau TP DHCP local : création de pools, exclusions, passerelle et DNS fournis aux clients, attribution/libération/renouvellement de baux, affichage des baux et ping. Les durées de bail sont mémorisées à titre pédagogique, sans expiration en temps réel ; pas de relais DHCP ni de service DNS réel.

Tests supplémentaires : `node tests/dhcp-engine.test.cjs`.

## Version 4 — assistant CLI & espace de travail
- Référentiel de 184 entrées IOS : commande complète, abréviation indicative, explication et exemple. Les fonctions réellement simulées portent un badge distinct. Les raccourcis sont propres au contexte et au sous-ensemble implémenté ; les images IOS réelles peuvent avoir d'autres ambiguïtés ou fonctionnalités.
- Abréviations CLI, aide contextuelle avec `?`, complétion par Tab, insertion d'un exemple éditable, historique, filtre par mode et par type d'appareil. Les plages d'interfaces et les commandes de diagnostic supplémentaires sont implémentées localement.
- Vue ajustable de 35 à 300 %, déplacement du fond au pointeur, zoom Ctrl+molette ou pincement, navigation clavier et zoom automatique lors du redimensionnement. Plein écran de l'atelier complet avec panneau Interfaces ou Console ; mode étendu CSS si le plein écran natif est bloqué. Disposition adaptative PC/tablette/mobile. Les sauvegardes existantes restent compatibles.
- Test supplémentaire : `node tests/cli-engine.test.cjs`.
- Guide Cisco : https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/system-management/system-management/m_cf-cli-basics.html

## Version 4.1 — grille interactive intégrale
Le plan de travail couvre toute la surface visible, de 35 à 300 %, y compris après un redimensionnement. Les équipements peuvent être déposés directement depuis le catalogue (glisser-déposer sur ordinateur) ou ajoutés par clic, puis déplacés sur la grille. Les coordonnées logiques ne sont pas limitées à l'ancien rectangle : elles restent stables entre les niveaux de zoom, et les liaisons et marqueurs ICMP suivent leur projection. Les projets précédents restent compatibles. Le bouton Ajuster utilise les marges réelles des équipements ; une topologie trop étendue pour le zoom minimal reste accessible par déplacement de la vue.

Test supplémentaire : `node tests/grid-geometry.test.cjs` (24 combinaisons de dimensions et de zoom, coordonnées et placement).

## Version 4.2 — console épurée et stabilité visuelle
Le terminal reste d'un seul tenant (journal, invite IOS et saisie). L'aide se trouve en dessous : choisissez une commande parmi celles du mode en cours, consultez son explication et modifiez l'exemple prérempli avant de l'exécuter. L'option Tout afficher ouvre le référentiel complet, y compris les commandes non simulées et celles d'autres modes, sans les exécuter. En plein écran, la console et l'inspecteur ne sont plus masqués par l'autre panneau ; les boutons permettent de rejoindre l'un ou l'autre. Les barres de défilement du plan de travail réservent une place fixe afin d'éviter les changements de dimensions en boucle. Les marqueurs d'erreur et la signature dans le labo restent statiques ; l'animation des paquets pendant un ping est conservée.

## Version 4.3 — zoom proportionnel des équipements
Les cartes matérielles, illustrations, voyants et libellés suivent le facteur de zoom de 35 à 300 %. À 35 %, une carte mesure environ 39 × 31 pixels au lieu de 111 × 88 à 100 %. La grille reste intégralement interactive ; le placement et les limites de glissement tiennent compte de ces dimensions, et le nom complet reste accessible dans l'infobulle et l'inspecteur.

### V4.4 — Serveurs réseau et services
Le TP 6 « Services réseau » propose un serveur indépendant, des postes clients, un switch et un routeur. Chaque service dispose d'un panneau de configuration, d'une aide contextuelle, d'un terminal pédagogique et de vérifications virtuelles reliées à la topologie. Les baux DHCP et paramètres des services sont conservés dans le projet. Les traces DHCP DORA et DNS matérialisent les échanges et signalent les erreurs.

Limites : moteur éducatif local, sans trafic réel ni système IOS/Windows Server exécuté. DHCP : un pool par serveur, même domaine de diffusion, pas de relais ni d'expiration dynamique. DNS : enregistrements A locaux, sans récursion. HTTP/HTTPS : réponses simplifiées, sans négociation TLS réelle. FTP/TFTP : fichiers virtuels seulement ; NTP : horloge virtuelle ; Syslog : journal local. Les commandes pédagogiques du serveur et `backup-config` ne sont pas des commandes Cisco IOS natives.

## Version 4.5 — audit de fiabilité et plan d'adressage
- Contrôle de structure des projets avant import et chargement du brouillon ; copie de récupération exportable si un brouillon est invalide. Les sauvegardes nommées restent indépendantes.
- État des interfaces et SVI sur trunk, sélection de route la plus spécifique, validation des plages VLAN, des paramètres DHCP et des adresses réservées. Le contrôle réseau signale aussi le duplex forcé incohérent (avertissement, sans simulation de pertes), les trunks/native VLAN, les passerelles et baux à vérifier.
- Les traces de services restent consultables avec un état « Obsolète » lorsqu'une modification invalide leur résultat ; la relecture est désactivée jusqu'au nouveau test.
- Plan d'adressage IPv4 calculé avec filtre/recherche, état des interfaces, attribution statique/DHCP, DNS/passerelle et export CSV de la vue filtrée. Accès direct à l'inspecteur depuis chaque ligne.
- Respect de la préférence système de réduction des animations. Les données réseau et projets demeurent locaux à chaque navigateur ; pas de synchronisation cloud.
- Tests : `node tests/audit-engine.test.cjs` et les six suites existantes, ainsi que parcours de vérification dans l'interface.

## Version 4.6 — Cloud Internet, WAN, NAT/PAT et navigateur
- Nouveau profil Cloud Internet / FAI avec icône dédiée et un nouveau TP 7. Un Cloud par laboratoire, relié à un routeur. Les adresses TEST-NET (198.51.100.0/30, 203.0.113.0/24) ne sont pas les adresses réelles des services Internet.
- DNS virtuel 203.0.113.53 et catalogue de trois sites (google.com, example.com, iana.org). Le navigateur des PC et serveurs vérifie DNS, routes, liaison WAN, rôles NAT, ACL standard 1 et PAT, puis affiche une réponse pédagogique. La table NAT montre les adresses et ports/identifiants synthétiques ; le panneau NAT prépare les commandes en lot et la route par défaut facultative.
- « Ouvrir le vrai site » ouvre un onglet HTTP/HTTPS via la connexion physique de l'utilisateur. Aucun proxy, trafic brut, tunnel ou exécution réelle de paquets depuis le réseau fictif ; la navigation externe est indépendante de la simulation. Les pages virtuelles ne reproduisent pas les vrais sites ni leur TLS.
- Tests : `node tests/wan-engine.test.cjs` (routage, NAT, deux PC et serveur, DNS, HTTP/HTTPS, diagnostic, restauration) ainsi que les suites de régression.

## Version 4.7 — Auto câble
- Dans la palette ou la barre de la grille, sélectionnez Auto câble, puis deux équipements. Le moteur essaie les ports de données libres et les profils de câbles, valide le résultat par le diagnostic physique et active les interfaces avec vitesse/duplex automatiques. Le DCE reçoit une horloge si nécessaire.
- Le choix privilégie Ethernet/fibre, les interfaces prévues pour leur rôle et le débit commun. Aucun port occupé, câble console ou liaison parallèle accidentelle n'est sélectionné. L'équipement doit être sous tension.
- Le câble s'ajoute en une opération annulable et peut être inspecté ou modifié manuellement ; le rapport rappelle la différence entre liaison physique, connectivité IP et accès Internet. Adressage, VLAN, routage et NAT ne sont pas modifiés.

## Version 5.0 — Académie Pro
- Sept examens supplémentaires (OSPF, EIGRP, BGP, STP, IPv6, Wi-Fi, pare-feu), barèmes sur 20 calculés à partir de l'état réel du laboratoire, rappels, meilleurs résultats locaux. Les TP originaux restent disponibles.
- 198 commandes dans le référentiel, dont de nouvelles syntaxes effectives. Les adjacences et annonces connectées OSPF/EIGRP/BGP sont recalculées lorsque la topologie change ; les routes apprises sont utilisées pour le trajet et show ip route. Modèle simplifié : un processus de chaque type par routeur, OSPF adjacences par area et coût, EIGRP AS et métrique en sauts, BGP voisinage réciproque et AS_PATH simplifié. Pas de paquets hello ou LSA/BGP réels, redistribution, timers ni implémentation complète de la RFC.
- STP par VLAN : élection déterministe par priorité/identifiant, arbre selon le coût de liaison, suppression des liens redondants pour le trajet L2 ; les liens bloqués VLAN 1 sont signalés dans la grille. Pas de simulation temporelle des BPDU ou états STP matériels.
- IPv6 : adresses globales statiques compressées, préfixes /0–/128, passerelle PC, routage statique et ICMPv6 aller-retour, tableaux et diagnostics. Pas de SLAAC, DHCPv6, multicast ou protocole de routage IPv6 dynamique.
- Point d'accès, PC Wi-Fi et pare-feu virtuel. Association basée sur profil SSID/sécurité, pont L2 et débit virtuel ; aucun mot de passe, signal radio, interception ou authentification WPA réelle. Pare-feu à politique globale de transfert autorisé/refusé (stateless), pas une émulation ASA/FTD.
- Analyseur OSI : chemin calculé à partir des liens/ports effectivement traversés, couche de diagnostic, explications d'encapsulation, sans capture de trafic réel.
- Projets cloud : copies JSON enregistrées en R2 dans l'espace du compte ChatGPT authentifié, jusqu'à 100 copies de 2 Mo chacune, ouverture sur un autre appareil et fusion additive des acquis et des meilleurs scores. La sauvegarde cloud est volontaire, sans écrasement automatique d'un brouillon. Les projets locaux et l'export JSON restent disponibles.
- Les ressources navigateur sont dans `web/`. `node scripts/build.mjs` assemble un Worker ESM autonome dans `dist/server/index.js` et recopie le manifeste. Vercel statique peut toujours servir `web/`, mais le service cloud dépend de l'hébergement Sites/R2. Test : `node scripts/build.mjs; node tests/cloud-worker.test.mjs` (bucket factice uniquement), plus `node tests/academy-engine.test.cjs` et les 8 suites existantes.
