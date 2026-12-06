# STATE-historique.md — BlitzRefute : historique complet (archivé le 2026-12-03)

Archive de l'ancien STATE.md, figée le 2026-12-03. À lire seulement pour un détail ancien (date d'un choix,
raison d'une décision, détail technique d'une fonctionnalité). L'état actuel est dans `STATE.md`.

Lu au début de chaque session (voir CLAUDE.md). Mis à jour à chaque fonctionnalité, étape ou projet
terminé. Les règles stables (stack, architecture, conventions, commandes) sont dans CLAUDE.md.

## En bref (mis à jour le 2026-12-02, après-midi)

- **État actuel** : tout est sur `main` et en ligne. Dernière mise en ligne : commit 1720605 (direction « Carnet
  tactique »), le 2026-12-01 vers 21 h 45 (heure française) : vérification, e2e (Chromium + iPhone), Worker et
  publication Pages réussis ; seul le contrôle du site publié échoue sur « @online import Chess.com réel »
  (« Chess.com injoignable (réseau) » depuis GitHub, à chaque déploiement depuis le 2026-12-01 14 h UTC ;
  **l'import Chess.com marche chez l'utilisatrice**, vérifié le 2026-12-01 : problème de réseau GitHub ↔ Chess.com).
  Tests locaux : 200 unitaires + 117 e2e au vert.
- **Ce qui a été fait les 1er et 2 décembre** (tout en ligne, détail dans « Plan après les retours des testeurs ») :
  1. **Refonte du design** d'après la maquette validée : thèmes Forêt (clair, défaut) et Vert nuit (sombre), anciens
     thèmes gardés, icônes au trait à la place des émojis, barre d'onglets en bas sur téléphone.
  2. **Désencombrer** : S'entraîner (carte « Continuer », routine en liste courte, XP / badges déplacés dans Profil),
     Moteur et bilan des parties avec des « Voir plus » sur téléphone.
  3. **Explorateur « Je découvre »** (`#/decouvrir`) : coup par coup, coups expliqués (« Pourquoi ce coup ? »
     vérifiés) et nom officiel de l'ouverture ; Blancs ou Noirs.
  4. **Retours de l'utilisatrice** : textes « Blitz et Rapide » (pas seulement Blitz) ; « Tu connais les règles ? »
     au 1er lancement (non → leçons gratuites de Lichess, sans bloquer).
  5. **Accueil unique** (`#/maison`, l'ancienne présentation `#/accueil` y renvoie) : fond vert, logo + slogan +
     panier (boutique = fenêtre Pro), 4 boutons Commencer · Jouer contre l'ordinateur · Résoudre ce problème ·
     Parcourir les ouvertures ; animation « échiquier » sur « Commencer » (variante B choisie parmi 3).
  6. **Leçons ludiques** : « À ton avis, quel coup ici ? » à chacun de mes coups (3 choix ou l'échiquier), sons,
     « Bien vu ! », 1 à 3 étoiles, une idée par écran (« En savoir plus »).
  7. **Style « grande feuille + boutons en relief »** : bande verte + feuille crème sur les écrans principaux,
     boutons d'action en relief, plus de bordures grises.
  8. **Direction « Carnet tactique »** (dernier état) : polices Fraunces (titres) + Instrument Sans (interface) +
     JetBrains Mono (coups, chiffres, chronos) ; blocs en fiches de carnet (repère à gauche, angles asymétriques) ;
     **bloc « Mes ouvertures » retiré de l'Accueil** (les débutants n'en ont pas encore).
- **2026-12-02 — premier lancement plus clair** (retours de l'utilisatrice, choix faits avec elle) :
  1. **Temps par jour** : boutons 10 · 15 · 20 · 30 · 45 · 60 · 90 · 120 min + case « Ou tape ton temps » (5 à 240 min),
     aussi dans « Ma routine → ⚙ Modifier ». Routine répartie selon le temps (`routine-core.js`, `tempsValide`) : moins de
     45 min = problèmes (≈ 40 %) + théorie ; 20, 45 et 90 min inchangés ; au-delà de 90 min, +30 min de théorie au maximum.
  2. **Fin de la visite guidée** (6 bulles gardées, choix de l'utilisatrice) : la dernière bulle propose « Commencer ma
     première leçon ▶ » → 1re leçon de l'ouverture choisie (demande `{ type: 'lecon' }`) au lieu de l'échiquier libre du
     Moteur ; « Passer » ramène à l'Accueil. Relancée depuis ⚙, la visite reste comme avant.
  3. **Accueil « Ta prochaine étape »** : ouvertures choisies → le bouton principal devient une carte avec le titre de la
     prochaine action (`TrainingPage.prochaineEtape()`, même logique que « Continuer »). Nouveau venu : « Ta première
     leçon » (le test de départ n'est plus proposé d'office ; il reste dans S'entraîner → Plus). Débutant : parcours débutant.
  4. **Jamais seul après une leçon** (même jour, choix de l'utilisatrice) : écran « **Bravo** » à la fin de chaque leçon
     (`renderBravo` : étoiles, « Tu sais maintenant jouer… », la ligne, gros bouton « Ta prochaine étape », liens Refaire /
     Toutes les leçons / Accueil) ; aussi après la partie et la révision de mémoire des premiers pas.
  5. **« Tes premiers pas »** (`demarrage-core.js`, clé `demarrage-v1`, commencé au 1er choix d'ouvertures seulement) :
     1re leçon · 2e leçon · partie contre l'ordinateur qui démarre par la ligne apprise · 3e leçon · rejouer ses lignes de
     mémoire. Liste repliée sous la carte de l'Accueil (cachée pendant le parcours débutant), ouverte sur l'écran Bravo ;
     « Ta prochaine étape » suit le pas en cours.
  6. **Gratuit, 3 leçons gratuites vues** : « Ta prochaine étape » propose de la pratique gratuite (un jour sur deux :
     rejouer de mémoire les lignes les plus faibles / partie contre l'ordinateur avec son ouverture) ; Pro en petit lien.
- **2026-12-02 (soir) — « tour en nouveau client » fait par Claude** : 10 propositions ; l'utilisatrice a validé les points
  1 à 4, faits et en ligne :
  1. Leçons gratuites : variantes « théorie » d'abord (la 2e leçon du Londres était le piège …Db6) — `ordreCours`.
  2. Alternance entre les ouvertures choisies (`premiereLecon` : celle qui a le moins de leçons suivies, puis l'ordre du
     choix) : Londres 1 → Caro-Kann 1 → …
  3. Visite guidée réécrite pour débutants (6 bulles) : Accueil « Ta prochaine étape » → « Tes premiers pas » → Apprendre
     → S'entraîner → Mes parties → Profil et réglages ; plus de bulle sur l'écran d'analyse. Débutant (parcours) : la
     bulle « parcours débutant » d'abord, à la place des premiers pas.
  4. « À retenir » : seulement le piège et la punition ; cases clés, échanges et vidéos derrière « En savoir plus ».
  **Points 5 à 10 faits aussi (même soir, demandés par l'utilisatrice)** :
  5. Accueil « Résoudre ce problème » : punition vérifiée d'une des ouvertures choisies, qui change chaque jour (fiches
     gratuites d'abord ; `problemeDuJour`), sinon la Partie viennoise pour un nouveau visiteur.
  6. Partie contre l'ordinateur : « Contre l'ordinateur — Facile / Moyen / Difficile » (niveaux 1 / 3 / 4, boutons qui
     relancent la partie et gardent le choix) ; détail Stockfish replié ; menu « Niveau n — nom simple » (`nomSimple`).
  7. Leçons : plus de nom anglais en tête (français) ; « Nom en anglais » repliable dans la Présentation.
  8. Mes parties : connexion Lichess + pseudo Chess.com + « Charger » ; pseudo Lichess, nombre, cadence, analyse dans
     « Réglages » replié.
  9. « Tactique anti-tunnel » → « Problèmes du jour ».
  10. Questionnaire : badge « Conseillé pour débuter » (`conseillesDebut` : règles du conseiller, niveau 0 et le moins de
     théorie) → Londres, Scandinave, GDR / Contre-Londres, Contre-Anglaise / Contre-Réti.
  Suite possible : refaire un tour « nouveau client » après ses retours.
- **2026-12-03 — retours de l'utilisatrice (test sur téléphone)**, choix faits avec elle :
  1. **Questionnaire** : au premier lancement, **une seule ouverture avec les Blancs et une seule avec les Noirs**
     (cocher une autre remplace la précédente de la même couleur) ; le conseiller ne propose alors que Blancs + contre 1.e4.
     « Modifier mes ouvertures » ensuite : plusieurs choix, comme avant (`choix.js`, `this.unique`).
  2. **Leçons « regarder, puis rejouer »** : à la 1re leçon d'une fiche, la ligne est d'abord montrée coup par coup avec
     les explications (aucune devinette), puis « À toi de rejouer la ligne ▶ » : devinettes à 3 choix et étoiles.
     Leçon déjà suivie : directement les devinettes (`cours.js`, `this.passe`).
  3. **Problèmes sans panne** (bug « Mat du couloir », Lichess qui refusait au 3e problème) : **banque locale** extraite de
     la base de problèmes Lichess (CC0) — `site/data/problemes/<thème>.json`, 26 fichiers, ≈ 420 Ko, 180 problèmes par thème
     du parcours débutant — fabriquée par `.github/workflows/problemes.yml` (`scripts/problemes-locaux.mjs`). Les problèmes
     viennent d'abord de la banque (aucune requête, marche hors connexion) ; l'API Lichess ne sert qu'une fois toute la
     banque du thème vue ; Lichess en panne → problème de la banque déjà vu autrefois plutôt qu'un message d'erreur.
- **Principes rappelés par l'utilisatrice** : garder la structure de base de l'appli (questionnaire des nouveaux
  joueurs via « Commencer », mêmes écrans et parcours) ; maquettes AVANT tout changement de design ; tout en
  français ET en anglais ; une seule mise en ligne par chantier, après tous les tests.
- **Prochaines étapes possibles** (à décider avec elle) :
  - ses retours sur le style « Carnet tactique » sur téléphone (écrans encore trop « bureautiques » ?) ;
  - retour de la personne qui testera le parcours débutant (si trop dur : 3 problèmes au lieu de 5, exemple résolu
    avant chaque étape, indice dès la 1re erreur) ;
  - petits défis courts (côté ludique) ; « Les règles en 10 minutes » (plus tard) ;
  - si l'échec Chess.com du contrôle publié dure : le passer en simple avertissement (proposé, pas encore demandé).
- **Commandes / modules** : `/frontend-design` existe dans le catalogue Anthropic (carte d'installation proposée le
  2026-12-01, à activer par l'utilisatrice) ; `/ui-ux-pro-max` introuvable dans le catalogue.
- **Historique** : fiches + « Pourquoi » des **29 / 29** ouvertures terminés le 2026-11-28 (574 fiches vérifiées par
  Stockfish, profondeur 18, toutes traduites) ; plan « vu par un débutant » terminé (étape 3, pages publiques,
  retirée en attendant le nouveau domaine) ; revue « avant sortie » faite (2026-12-01).
- **Décision prise (2026-11-28)** : la fiche Smith-Morra sm-siberien (6…Dc7 7.De2) reste telle quelle (choix de
  l'utilisatrice) ; ne plus la signaler comme défaut.
- **En attente de l'utilisatrice** : micro-entreprise demandée (SIRET → pages légales) ; passage du site chez
  Cloudflare avec un nouveau nom de domaine BlitzRefute (puis remettre les pages publiques) ; réponse de Lichess sur
  l'usage commercial.
- L'utilisatrice autorise à enchaîner liste → fiches → Pourquoi → tests → publication sans attendre sa validation
  pour le contenu des ouvertures (résumé simple ensuite).
- Pseudos de l'utilisatrice : Lichess **LeugiMC**, Chess.com **QG_Miguel**.

### Plan après les retours des testeurs (2026-12-01, validé par l'utilisatrice)

**Retours de 2 vraies personnes** (testé par l'utilisatrice en navigation privée) :
- Ami qui ne joue pas du tout : « trop chargé », perdu au début, **surtout juste après le questionnaire** (écran
  d'arrivée = Entraînement) ; s'y retrouve en fouillant ; aime l'idée d'avoir beaucoup d'informations et de données,
  mais elles doivent **apparaître quand on clique** ; l'appli « fait très appli codée par IA ».
  Son idée : **« explorateur à l'envers »** — bouton « Je découvre », on choisit le 1er coup de l'adversaire sur
  l'échiquier, l'appli montre les réponses possibles expliquées très simplement et finit par « aux échecs, ça s'appelle
  le Gambit Dame » (sans IA en direct : réutiliser les « 💡 Pourquoi ce coup ? » vérifiés et les noms ECO / nomFr).
- Ami qui joue (~400 Elo, a beaucoup joué, connaît des ouvertures, se dit débutant) : l'appli devrait viser débutants +
  intermédiaires ; comparé à Chess.com, nos cours sont **plus théoriques que ludiques**.

**Décisions** :
- **Cible pour la sortie** : « je connais les règles → ≈ 1500 Elo ». Pas encore les grands débutants qui ne connaissent
  pas les règles ; question « Tu connais les règles ? » au début → si non : message bienveillant vers les leçons gratuites
  de Lichess (lichess.org/learn), puis retour. « Les règles en 10 minutes » maison : plus tard, si demande.
- **Ordre des chantiers** (un à la fois) :
  1. **Refonte du design** (en premier) — maquette d'abord, validée sur téléphone, puis application à toute l'appli.
  2. **Désencombrer** : écran d'accueil de l'appli ultra simple (grosse carte « Ta prochaine étape » + 4 gros boutons),
     tout le reste derrière un clic ; « Voir plus » partout (Entraînement d'abord — c'est là que l'ami s'est perdu —,
     Moteur, bilan des parties).
  3. **Explorateur « Je découvre »** (l'idée de l'ami).
  4. **Leçons plus ludiques** : « À ton avis, quel coup ici ? » avant l'explication, textes courts (une idée par écran),
     petites victoires (étoiles, sons, défis courts).
  5. Plus tard : « Les règles en 10 minutes ».

**Design — décisions de l'utilisatrice (2026-12-01)** : refonte inspirée de 3 modèles Pinterest (envoyés par elle) :
« Trail / Days » (randonnée : fond crème / sable, vert forêt, titres à empattements Playfair Display + texte Inter, icônes
au trait fin, photos, pastilles de filtre, barre d'onglets en bas), tableau de bord « glassmorphism » lavande (garder SA
STRUCTURE — « Bonjour », 3 chiffres clés, grande carte objectif / prochaine étape, liste du jour, bouton central —, PAS
ses couleurs violettes, jugées « IA »), appli bancaire verte (vert forêt + crème, gros chiffres, actions rapides en ronds,
bouton central dans la barre du bas, écran de démarrage plein écran vert foncé). Raisons : l'appli actuelle « fait IA »
(néon violet sur bleu nuit, émojis partout, cartes identiques empilées, trop de texte, pas d'identité) ; vert + crème =
couleurs d'un échiquier de club.
- **Clair par défaut**, **mode sombre en option** (« vert nuit ») ; **tout en vert** (pas d'orange : une seule couleur
  d'action, le vert forêt ; sauge pour le secondaire) ; échiquier par défaut vert / crème assorti.
- Titres à empattements + texte sans empattements lisible ; **vraies icônes au trait** (SVG locales) au lieu des émojis ;
  **barre d'onglets en bas sur téléphone** (Accueil · Apprendre · S'entraîner · Mes parties · Profil) ; nouvel écran
  **Accueil** (structure du modèle 2) ; **écran de démarrage** du 1er lancement (modèle 3).
- Méthode : maquette de 4 écrans (Accueil, leçon, fiche du Répertoire, exercice) → validation (téléphone, amis) → appli.
- **Maquette faite (2026-12-01)** : https://claude.ai/artifact/9fMa2qdcZcyPx5aojHQYKv (privée ; partage via son menu
  Partager). 5 écrans de téléphone : 1 Démarrage (plein écran vert, Cavalier, « Maîtrise tes ouvertures. Punis les
  pièges. », Commencer / Jouer contre l'ordinateur) · 2 Accueil (Bonjour, 3 chiffres, carte « Ta prochaine étape »,
  4 actions rondes Jouer / Apprendre / Rush / Répertoire, « Tes ouvertures », barre d'onglets Accueil · Apprendre ·
  S'entraîner · Mes parties · Profil) · 3 Leçon ludique (« Quel coup joue le Système de Londres ici ? », 3 choix, « Bien
  vu ! ») · 4 Fiche du Répertoire (menu d'ouverture, recherche, sections repliables, Apprendre / S'entraîner) ·
  5 Exercice Rush (vies, score, chrono, mat Dxf7#). Couleurs : crème #F5F1E8, vert forêt #1B4332, sauge clair #E3EADF,
  texte #1F2A24 / #5E6B63, bordures #E4DED2 ; échiquier #EFEBDD / #7A9A6C (cases marquées #D6E4B4 / #9DBB7E) ;
  Playfair Display (titres) + Inter. Mode sombre pas encore dessiné. En attente de l'avis de l'utilisatrice.
- **Maquette VALIDÉE telle quelle (2026-12-01)** ; choix de l'utilisatrice pour l'application : **une seule mise en ligne
  à la fin** (tout sur la branche de travail d'abord) ; mode sombre « vert nuit » ajouté **et anciens thèmes gardés** dans
  les Réglages ; le Moteur s'ouvre par l'action ronde « Jouer » de l'Accueil (et l'analyse depuis Mes parties) : barre du
  bas Accueil · Apprendre (Répertoire + leçons) · S'entraîner · Mes parties · Profil (progression + réglages).
  Avancement de l'application : voir « Refonte : avancement » juste en dessous.
- **Refonte : avancement (2026-12-01)** — appliquée à toute l'appli sur la branche de travail :
  1. **Thèmes** : `foret` (clair, défaut : crème #F5F1E8, vert forêt #1B4332, sauge #E3EADF) et `nuit` (« vert nuit »,
     fond #0F1A15, accent sauge #A7C4A0) ; anciens thèmes Nuit néon / Sombre classique / Clair gardés dans les Réglages ;
     échiquier `foret` (#EFEBDD / #7A9A6C) et `foret-nuit`. Réglages d'avant la refonte : passage unique au thème Forêt
     (`migrerDesign`, champ `design: 2` dans `reglages:v1` ; même règle dans le script de tête d'index.html). Polices
     Inter + Playfair Display en local (`site/fonts/`, OFL), titres h1–h3 à empattements ; boutons principaux en pilule.
  2. **Icônes** : `js/icones.js` dessine ~100 émojis en icônes au trait (SVG, couleur du texte) au moment de
     l'affichage (MutationObserver lancé après la traduction) ; l'émoji reste dans le DOM, masqué (tests, traduction,
     lecteurs d'écran inchangés). Pas d'icône dans les `<option>` (menus natifs).
  3. **Navigation** : 5 onglets Accueil · Apprendre (#/repertoire) · S'entraîner · Mes parties · Profil (#/progression),
     en haut sur ordinateur, **barre fixe en bas sur téléphone (≤ 720 px)** ; plus d'onglet Moteur (action « Jouer »
     de l'Accueil, lien de la présentation, analyse depuis Mes parties). Nouvel **écran Accueil `#/maison`** (`maison.js`) :
     page par défaut (adresse sans page, appli installée : `start_url ./#/maison`), arrivée après le choix des
     ouvertures ; « Bonjour » + date, série de jours, problèmes réussis, maîtrise moyenne, carte « Ta prochaine étape »
     (= `prochaineAction()` de l'Entraînement, avec `titre` / `sous`), actions Jouer (Moteur) · Apprendre (zone
     Apprendre de l'Entraînement) · Rush · Répertoire, « Tes ouvertures » avec maîtrise. Nouvelles demandes
     d'entraînement `{ type: 'rush' }` et `{ type: 'zone', zone }`. Page vue « maison » comptée (stats.js + Worker).
  4. **Écran de démarrage** : le haut de la présentation (#/accueil, 1re visite) devient le plein écran vert de la
     maquette (Cavalier, « Maîtrise tes ouvertures. Punis les pièges. », Commencer gratuitement / Jouer contre
     l'ordinateur / Analyser une position). Pas de diaporama « 01 / 03 » (une seule page, rien qui bloque).
  5. Tests : `tests/unit/design.test.mjs` ; e2e : `goto('./')` → `./#/moteur`, onglet Moteur → adresse, nouveau test
     @mobile « écran Accueil et barre d'onglets en bas » ; captures de la présentation refaites. 196 unitaires +
     111 e2e au vert (local, Chromium) ; débordement de « Ma progression » sur téléphone corrigé au passage.
  **Mis en ligne le 2026-12-01** (une seule fois, choix de l'utilisatrice). À faire ensuite : avis de l'utilisatrice
  sur téléphone, retouches ; puis chantier 2 (désencombrer, Entraînement d'abord).
- **Chantier 2 « désencombrer » (démarré le 2026-12-01)** — choix de l'utilisatrice : XP / niveau / objectif du jour /
  badges / petits chiffres **déplacés de S'entraîner vers Profil** ; routine du jour en **liste courte** (case, titre,
  durée, Commencer ; explication et réglages au toucher ; « Le soir : mes 3 chiffres » replié) ; écrans : S'entraîner,
  puis Moteur et bilan de Mes parties (« Voir plus ») ; **une seule mise en ligne à la fin**, puis point avec elle.
  **FAIT (2026-12-01)** :
  - S'entraîner (≈ 3 250 → 2 200 px sur téléphone) : carte verte « Continuer » (même style que l'Accueil, `titre` /
    `sous` de `prochaineAction`) + lien « Mes points et badges » ; bloc XP / objectif / badges / chiffres retiré
    (`.hub-head` = simple conteneur des messages de résultat) ; routine : une ligne par bloc (case, titre, durée,
    action principale), « Détails » repliés (`data-routine-detail="<bloc>"` : texte, niveau / chrono, révision,
    variantes apprises), « Le soir : mes 3 chiffres » replié (`data-routine-soir`) ; ouvertures gardées pendant la visite.
  - Profil (#/progression) : nouvelle carte en tête « ⭐ Mes points et badges » (`data-prog-points` : niveau, objectif
    du jour réglable, chiffres `data-prog-chiffres`, badges) ; la maîtrise vient de repertoire.json (ouvertures choisies).
  - Moteur (≈ 3 550 → 2 000 px sur téléphone, **≤ 720 px seulement**, tout reste ouvert sur ordinateur) : détail du
    conseil (évaluation, suite, 3 meilleurs coups, détails du calcul) dans « Voir plus » (`voirPlus()` de main.js,
    choix gardé d'un conseil à l'autre) ; « Coup optimal » caché derrière « Voir les statistiques » (`#btn-stats`) ;
    outils secondaires (Brouillon, Analyser davantage, Expliquer, Bilan, Importer, Exporter : classe `outil-plus`)
    derrière « Plus d'outils » (`#btn-outils`) ; bandeau « Trait aux Noirs » sans barre orange.
  - Bilan de Mes parties : rapport détaillé, mon temps et la liste des coups dans « Voir plus » (`data-bilan-plus`,
    ouvert d'office sur ordinateur) ; restent visibles : ouverture, courbe, échiquier, bilan, moments clés, erreurs, pistes.
  - Tests : e2e adaptés (détails à ouvrir, points dans Profil) + test @mobile « Moteur allégé » ; parties exemples
    Élite : la liste reste ouverte quand le panneau se redessine. 196 unitaires + 112 e2e au vert. **Mis en ligne (commit 7ad604f, Pages OK)** ; contrôle du site publié : 22 tests
    OK, seul « @online import Chess.com réel » en échec (« Chess.com injoignable (réseau) », 2 essais à 14 h 13 et 14 h 18 UTC) :
    problème de réseau Chess.com ↔ GitHub, pas du code ; à revérifier au prochain déploiement.
  Suite : point avec l’utilisatrice (ses retours sur le téléphone), puis chantier 3 (explorateur « Je découvre »).
- **Chantier 3 « Je découvre » FAIT (2026-12-01)** — choix de l'utilisatrice : couleur au choix (Blancs : on choisit
  son 1er coup ; Noirs : on choisit le coup de l'adversaire puis sa réponse) ; boutons sur l'Accueil de l'appli (5e
  action ronde « Découvrir ») et sur la présentation (« Je découvre les ouvertures, coup par coup ») ; au nom d'une
  ouverture : continuer, « Apprendre : <ouverture> » (leçon de la 1re fiche gratuite, si déjà choisie), « Ajouter
  « … » à mes ouvertures » (puis Accueil) ou, nouveau visiteur, « Choisir mes ouvertures → ».
  Réalisation : page `#/decouvrir` (`decouvrir.js`, ouverte même à la 1re visite, page vue « decouvrir » comptée),
  cœur `decouvrir-core.js` : index des 29 fichiers « Pourquoi » (position + coup UCI → explication ; celle du camp
  qui joue d'abord), coups triés par nombre de répertoires qui l'expliquent puis nombre de fiches qui passent par la
  position suivante (lignes principales d'abord), 4 coups montrés puis « Voir les autres coups » ; nom officiel ECO
  (ouvertures.json) traduit par `nomFr` (25 noms ajoutés : les 179 noms atteignables jusqu'à 6 demi-coups sont en
  français) ; « Revenir d'un coup », « Recommencer », « Changer de couleur ». Aucun chiffre, aucune IA en direct.
  Tests : `tests/unit/decouvrir.test.mjs` (coups légaux, ordre, noms), 2 e2e grand-public.
  **Mis en ligne (commit 1ee6c1e, Pages OK).** Contrôle du site publié : même échec « @online import Chess.com réel »
  (« Chess.com injoignable (réseau) », 3e déploiement d'affilée depuis 14 h UTC) : à faire vérifier par l'utilisatrice
  (import Chess.com dans Mes parties sur son téléphone) → **vérifié le 2026-12-01 : l'import Chess.com marche chez elle** ;
  l'échec vient donc du réseau entre GitHub et Chess.com, pas de l'appli.
  Suite : point avec l'utilisatrice, puis chantier 4 (leçons plus ludiques).
- **Retours de l'utilisatrice (2026-12-01, après le chantier 3)** — FAIT :
  - **Blitz ET Rapide** : textes de positionnement corrigés (titre de page, sous-titre de la marque « Ouvertures &
    pièges · Blitz et Rapide », accroche « …détruire les pièges, en Blitz comme en Rapide », « Pour les joueurs de
    club, en Blitz et en Rapide », présentation, fenêtre Pro, manifeste), FR + EN. Le nom BlitzRefute reste.
    Gardés tels quels : noms de cadence, « rythme Blitz », « Piège Blitz », « Anti-trash Blitz », suivi « Blitz perdus au temps ».
  - **Qui ne connaît pas les règles** : au premier lancement, 1er écran du questionnaire « Tu connais déjà les
    règles des échecs ? » (choix.js `renderRegles`, état en mémoire, pas de nouvelle clé) ; Non → message bienveillant
    + lien lichess.org/learn + « Je connais les règles, continuer » (on ne bloque personne).
  - En attente : retour de la personne qui testera le parcours débutant ; idées si trop dur : 3 problèmes au lieu
    de 5, exemple résolu avant chaque étape, indice dès le 1er essai raté.
- **Nouvel Accueil unique (2026-12-01, demande de l'utilisatrice avec une image de référence « esprit Apple »)** — FAIT :
  choix : un seul accueil pour tout le monde (`#/maison` ; l'ancienne présentation `#/accueil` renvoie dessus, 1re
  visite comprise ; accueil.js, captures et scripts/captures-accueil.mjs supprimés) ; fond vert forêt `--maison-bg`
  (#1B4332 ; vert nuit : #0F1A15) ; en-tête propre (logo Cavalier, « BlitzRefute », slogan « Ouvertures & pièges · Blitz
  et Rapide », panier 48 px → `openPaywall({ boutique: true })` : fenêtre Pro avec le tableau des forfaits déplié, le
  tarif et le bouton d'achat) ; l'en-tête global est masqué sur l'Accueil sauf la barre d'onglets (langue et ⚙ : depuis
  les autres pages ; pied de page masqué) ; encadré « Mes ouvertures » (liste des ouvertures choisies, bouton « Modifier
  mes ouvertures » ou « Choisir mes ouvertures » pour un nouveau visiteur, fine bordure) ; 4 boutons crème : Commencer
  (72 px, nouveau visiteur → questionnaire, sinon `demanderEntrainement({ type: 'continuer' })`), Jouer contre
  l'ordinateur (#/entrainement/jouer), Résoudre ce problème (`#/defi/vie-fc4-cxe4/p`), Parcourir les ouvertures
  (#/decouvrir) ; onglet actif : pastille sauge derrière l'icône. Tout tient sur un téléphone 390 × 844 sans défiler.
  **Animations de « Commencer » à choisir** (`transitions.js`, `?anim=a|b|c`, « a » par défaut, aucune si « réduire les
  animations ») : A appui discret + fondu ; B vague diagonale de cases crème / vert depuis le bouton ; C expansion de la
  surface crème. Aperçu hors appli : `site/apercu/animations.html` (non pré-caché, ignoré par sw.js) + 3 GIF envoyés.
  **Choix de l'utilisatrice : variante B (échiquier)** → seule gardée (`transitionEchiquier`), A, C, `?anim=` et la page
  d'aperçu retirés. Rappel de sa demande : garder la structure de base (questionnaire des nouveaux joueurs via « Commencer »).
- **Chantier 4 « leçons plus ludiques » FAIT (2026-12-01)** — choix de l'utilisatrice : 3 choix + l'échiquier ;
  seulement MES coups à deviner ; étoiles + sons et petite animation ; une idée par écran, le reste replié.
  Réalisation (cours.js, étape « Les coups ») : à chacun de mes coups de la fiche (pas la suite Stockfish, pas en
  comparaison avec une partie), « À ton avis, quel coup ici ? » sur la position d'avant : 3 boutons (`choixDevinette`
  de lesson-core.js : le coup de la ligne + 2 coups légaux crédibles — d'abord ceux qui ont un « Pourquoi » à cette
  position, puis développement / pion central / roque vers le centre ; ordre mélangé mais stable ; jamais jugés :
  « ce n'est pas celui de cette ligne ») ou le coup joué sur l'échiquier ; 1re erreur : choix barré + « Pas tout à
  fait… » ; 2e erreur, « Passer » ou « Montre-moi le coup » : coup montré (compte comme non trouvé). Trouvé : son de
  réussite + « Bien vu ! » (1er essai) / « C'est ça ! » animé ; erreur : son d'erreur. Lecture auto : s'arrête sur
  une devinette. Fin de ligne : 1 à 3 étoiles (≥ 80 % trouvés du 1er coup → 3, ≥ 50 % → 2), meilleur résultat gardé
  dans `progression-v1.etoiles` (champ à part : ne marque pas la leçon suivie), affichées dans la liste des leçons.
  Textes : présentation = l'idée seule (structure dans « En savoir plus ») ; chaque coup = « Pourquoi ce coup ? »,
  commentaires factuels dans « En savoir plus ». Tests : unitaire (design.test), e2e training (leçon ludique).
  Pistes suivantes possibles : petits défis courts, « Les règles en 10 minutes » (plus tard).
- **Nouveau style « grande feuille + boutons en relief » (2026-12-01, choisi par l'utilisatrice)** — FAIT : elle trouvait
  la police et les encadrés « bureautique / Wikipédia » ; planches de comparaison (artifact
  https://claude.ai/artifact/63tdWTLpV9jthdTCGQVBPo : polices, sans encadrés — jugé « bizarre » —, compromis, puis le
  mélange B + C validé). Appliqué (thèmes Forêt et Vert nuit ; anciens thèmes inchangés) : polices Nunito + Bricolage
  Grotesque (Inter et Playfair retirés) ; boutons d'action en relief (`button.primary`, `.btn-like.primary`, `.pro-cta`,
  `.m-bouton`, `.devine-btn`, `.m-etape`) ; plus de bordures grises (cartes, champs, puces) ; téléphone : Accueil
  (vert + feuille `.m-feuille` avec les 4 boutons), leçons (`.lesson` vert, feuille à partir de `.lesson-under`),
  exercices (`.train-layout.drill` : échiquier sur le vert, panneau en feuille), Je découvre (`.dec-feuille`).
- **Direction « Carnet tactique » (2026-12-01, choisie par l'utilisatrice)** — FAIT : elle trouvait encore l'appli
  « générée par IA / Wikipédia » ; maquettes A « Carnet tactique » / B « Club de tournoi »
  (https://claude.ai/artifact/JWMyise87LX1LesVuTePUP) puis Accueil en A (https://claude.ai/artifact/Qmr7aHCKRMPSuP8HZTV2Kf).
  Choix : A, en gardant l'appli telle quelle (mêmes écrans et parcours) ; **bloc « Mes ouvertures » retiré de l'Accueil**
  (les débutants n'en ont pas encore ; reste dans ⚙ Réglages et le Répertoire ; « Commencer » mène toujours au
  questionnaire pour un nouveau joueur). Appliqué : polices Fraunces + Instrument Sans + JetBrains Mono (Bricolage et
  Nunito retirés) ; notation, chiffres, chronos en chasse fixe ; cartes en fiches de carnet (repère à gauche, angles
  4 / 20 px), notes (« Pourquoi ce coup ? », « Tu entres dans », règle de la routine) en trait de marge ; boutons d'action
  à angle bas gauche resserré ; Accueil : « Que veux-tu faire ? » en petites capitales mono, flèches à droite des boutons.
  Les mêmes règles s'appliquent partout (thèmes Forêt et Vert nuit) ; dans les grandes feuilles, pas de repère.
- **Prochaines étapes du design** : voir « En bref » en tête de ce fichier (retours de l'utilisatrice sur le style
  « Carnet tactique », puis retouches). Règles de design stables : CLAUDE.md.

### Plan « vu par un débutant » (2026-11-28, validé : « on fait tout », un par un)

Ordre : 1. accueil plus clair et visuel ✅ ; 2. conseiller d'ouvertures (« Je ne sais pas quoi jouer ») ; 3. pages
publiques par ouverture (SEO) ; 4. parcours débutant 0 → 1200 (mats de base, fourchette, clouage, pièce en prise,
puis ouvertures) ; 5. objectif de cote + rappels (notifications ; iPhone : seulement appli installée) ; 6. social :
partager un piège (sans serveur), classement du Rush plus tard (pseudos : vie privée, modération). Le texte
« qui est derrière » sera écrit par l'utilisatrice ; aucun avis inventé (bouton « donne ton avis » possible).
**Étape 1 faite** : « tu » partout (convertisseur de phrases explicites appliqué au site, aux clés FR de
i18n-en.js et aux tests ; les pages légales gardent « vous ») ; **3 fiches gratuites par ouverture** (meta.js :
fiche d'origine + 2 plus jouées hors « loufoque » ; textes pro.js / aide.js ; test unitaire « 3 par ouverture ») ;
barre du haut sur une ligne au téléphone (« ⚡ Pro », `.pro-long` masqué ≤ 520 px) ; accueil : sous-titre clair,
« Commencer gratuitement », phrase Stockfish sans jargon, **piège jouable** (`DEFI` : Partie viennoise 6…Cxb5 ?
7.Dxf7#, fiche gratuite vie-fc4-cxe4 ; indice au 1er essai raté, solution au 2e), **3 captures** de l'appli
(`site/img/accueil/*.jpg`, script `scripts/captures-accueil.mjs` à relancer quand l'interface change),
fonctionnalités réécrites sans jargon, encadré **« Pas de compte à créer »** (données sur l'appareil, sauvegarde
et synchro).
**Étape 2 faite (2026-11-30)** : conseiller d'ouvertures dans l'écran de choix (bouton « 🤔 Je ne sais pas quoi
jouer » à chaque étape d'ouvertures). 3 questions (style : attaquer / solide / je ne sais pas ; théorie : peu /
j'aime apprendre ; cote : mêmes choix que `COTES`) → une proposition par situation (`conseiller-core.js` :
`PROPOSITIONS` par groupe avec style / théorie / niveau minimum, `note`, `conseiller` ; textes FR + EN sans
chiffre, qui disent ce que couvrent les fiches). Ex. : débutant solide peu de théorie → Londres · Scandinave ·
GD refusé/Slave + Contre le Londres · Contre l'Anglaise + Contre 1.Cf3 ; attaquant → Italienne + Smith-Morra.
« Prendre ces ouvertures » coche les conseils (remplace le choix en cours), revient à l'étape 1 avec un message,
et reprend la cote dans l'étape « Mon temps » du premier lancement. Tests : `tests/unit/conseiller.test.mjs`,
e2e grand-public (parcours + téléphone). Texte « Comment ça marche » de l'accueil mis à jour.
**Étape 3 RETIRÉE du site le 2026-11-30 (choix de l'utilisatrice)** : elle a demandé sa micro-entreprise et va
passer le site chez Cloudflare sous un nouveau nom de domaine « BlitzRefute » (en cours de création) ; les pages
publiques seront remises sur ce domaine. Le générateur reste dans le dépôt, débranché : build.mjs ne l'appelle
plus (sauf `PAGES_PUBLIQUES=1`), liens de l'accueil et du pied de page retirés, test e2e retiré (le test unitaire
du générateur reste). Pour rebrancher : changer `SITE_URL` dans scripts/pages-publiques.mjs, remettre l'appel
dans build.mjs, les liens (accueil, pied de page, classes lien-fr / lien-en) et le test e2e (voir le commit 8c7d566).
Ce qui avait été fait : pages publiques par ouverture, HTML statique lisible sans JavaScript, générées
à chaque build par `scripts/pages-publiques.mjs` (appelé par build.mjs, rien de généré dans le dépôt) :
`ouvertures/<slug>/` (FR) et `en/openings/<slug>/` (EN) pour les 29 répertoires, deux index, `sitemap.xml`
(61 adresses). Choix de l'utilisatrice : les 3 fiches gratuites EN ENTIER (ligne, plan, structure, cases,
échanger / garder, piège ou punition avec la mention « vérifié par Stockfish », vidéos confirmées, diagramme
statique de la position après l'erreur), les fiches Pro par leur nom seulement (🔒) ; FR + EN. Balises title,
description, canonical, hreflang, Open Graph. Slugs : `site/js/pages-publiques-core.js` (aussi utilisé par l'accueil,
dont la liste des ouvertures mène maintenant à ces pages). Pied de page de l'appli : liens « Les ouvertures
expliquées / Openings explained ». `?lang=en` dans l'adresse de l'appli = interface anglaise (lien des pages EN).
**sw.js ignore ces pages et le sitemap** (sinon une navigation écrasait la copie d'index.html) ; build.mjs les
exclut du pré-cache. Tests : `tests/unit/pages-publiques.test.mjs` (aucun plan de fiche Pro, liens internes,
sitemap), e2e grand-public. À faire par l'utilisatrice si elle veut : Google Search Console (propriété « préfixe
d'URL » du site, puis envoyer `sitemap.xml`) ; pour la vérification, la balise meta fournie par Google peut être
ajoutée dans index.html.
**Étape 4 faite (2026-11-30)** : parcours débutant 0 → 1200, entièrement gratuit (`parcours-core.js`, clé
`coach-echecs:parcours-v1` { propose, etapes: { id: { ok, n } } }). 9 étapes dans l'ordre, chacune débloquée par la
précédente : Pièce en prise · Mat en 1 · Mat du couloir · Fourchette · Clouage · Enfilade (problèmes Lichess du thème,
niveau « easiest », 5 réussis du premier coup, pas forcément d'affilée ; comptent aussi pour le classement problèmes) ·
Mats de base (finales escalier, Dame, Tour contre Stockfish) · Mat en 2 · Tes ouvertures (ouvertures choisies + une
1re leçon). Chaque étape : explication + « À retenir » FR + EN (définitions, sans chiffre sauf la valeur des pièces).
Carte « 🌱 Parcours débutant » en haut de l'Entraînement si proposée (premier lancement avec la cote « moins de
1000 » ou « je ne sais pas » → `propose: true` et arrivée sur #/entrainement), sinon dans la section « Plus ».
Tests : `tests/unit/parcours.test.mjs`, e2e training (étape réussie) et grand-public (débutant au 1er lancement).
Règle rappelée par l'utilisatrice (2026-11-30) : **tout existe toujours en français ET en anglais** (pied de page :
liens des pages publiques propres à chaque langue, classes `lien-fr` / `lien-en`).
**Étape 5 faite (2026-11-30)** — page Ma progression :
- 🎯 Objectif de cote (`objectif-core.js`, clé `objectif-v1`, exportée) : site (Lichess / Chess.com, ceux dont le
  pseudo est connu dans Mes parties) + cadence (blitz / rapid / bullet) + cible > cote actuelle ; la cote actuelle
  devient le départ ; affichage départ / aujourd'hui / objectif, barre, écart restant, « objectif atteint ». Cote
  lue sur l'historique public Lichess ou le classement Chess.com (statsChessCom renvoie maintenant un `id`). Aucune prévision.
- 🔔 Rappel quotidien, version simple sans serveur (choix de l'utilisatrice) : `rappels-core.js` + `rappels.js`, clé
  `rappels-v1` (propre à l'appareil, exclue de l'export). Heure choisie ; pas de rappel si entraînement du jour
  (progression-v1.jours) ni deux fois par jour. Appli ouverte : bandeau `.rappel-bandeau` (vérifié à l'ouverture
  puis chaque minute). Appli fermée : sw.js (`periodicsync` « rappel », Chrome Android appli installée, moment choisi
  par le système) lit sa copie des réglages dans le Cache Storage `coach-echecs-rappels` et envoie la notification ;
  `notificationclick` ouvre #/entrainement. iPhone hors appli installée : pas de notification, bandeau seulement.
  Rappels « à l'heure pile » (Web Push via le Worker) : plus tard, après le passage chez Cloudflare.

**Étape 6 faite (2026-11-30)** :
- 🔗 Défi partagé : bouton « Partager en défi » sur chaque punition / piège des fiches (Répertoire), y compris Pro
  (choix de l'utilisatrice : le lien ne montre que la position et le coup). Lien `#/defi/<fiche>/<p|g>` (+ `?lang=en`
  si l'expéditeur est en anglais) ; page `#/defi` (`defi.js`, `defi-core.js`) ouverte même à la 1re visite : position
  après l'erreur, trouver le coup suivant de la ligne vérifiée (un mat immédiat compte aussi), indice puis solution,
  puis « Découvrir BlitzRefute » (nouveau) ou « Voir la fiche ». Partage : feuille de partage du téléphone, sinon
  copie, sinon lien affiché (`partage.js`). Test unitaire : chaque punition et piège publiés donnent un défi jouable.
  Le lien suit l'adresse du site en cours : après le changement de domaine, les nouveaux liens suivront.
- ⭐ « Donne ton avis » (Aide + bouton en pied de page) : note 1–5 + texte, envoyé par e-mail à l'adresse de support
  (ou copié) ; jamais publié sur le site.

**Retour « vu par un nouveau joueur ou une nouvelle joueuse » (2026-11-30)** : visite complète simulée sur iPhone (accueil, piège,
conseiller, routine, visite guidée, parcours, Répertoire, leçons, Moteur). 7 points relevés ; **1 à 6 corrigés** :
1. débutant : visite guidée qui commence par « 🌱 Ton parcours débutant » (7 étapes, `etapesVisite()` de tour.js,
   seulement si le parcours est proposé et pas fini) ; routine repliée avec la phrase « Commence par l'étape en cours
   du parcours débutant » ; 2. carte du parcours : « Étape n / 9 » + explication + bouton d'abord, liste des 9 étapes
   repliée (`data-parcours-tout`) ; 3. conseiller : 3 ouvertures pour un débutant (`groupesPour` : pas de
   « contre 1.c4 / 1.Cf3 » au niveau 0, phrase « 3 ouvertures suffisent ») ; 4. « (Noirs) » plus écrit deux fois
   (titre qui contient déjà le camp : repLabel de training.js, puces du Répertoire) ; 5. état du moteur masqué sur
   l'accueil, le choix et les défis (`body[data-page]` posé par router.js) ; 6. Lichess injoignable : échiquier masqué,
   message clair, « ↻ Réessayer » et lien vers le thème sur Lichess (`data-puz-indispo`, puzzles.js).
Mots gardés (choix de l'utilisatrice, 2026-11-30) avec une courte explication : « 🗑 Anti-trash Blitz · les coups
douteux à punir », « Coup loufoque · coup bizarre » (classe `.chip-aide`), tuile « Rush et anti-trash (coups douteux
à punir) » ; plus de « fréquent sous 1200 » (non adapté au niveau de la personne). « Pour les joueurs de club et de
Blitz » reste tel quel sur l'accueil.
**Retour « futur client » (2026-11-30)** — visite en personne qui hésite à acheter ; points 1, 2, 4 à 9 faits
(le 3, pages légales « à compléter », attend le SIRET). Décisions de l'utilisatrice : « donner des choses gratuites
pour donner envie d'acheter », le plus clair possible pour les nouveaux :
- Fenêtre Pro courte (pro.js `corpsHtml`) : raison, « Pour tes ouvertures (…) : X fiches gratuites → Y avec Pro »
  (chiffres réels, `chargerComptes` / `fichesDeMesOuvertures`), 3 avantages, « 29 € une seule fois », « Satisfait ou
  remboursé : 14 jours » (LEGAL.rembourse14j), « 🔔 Préviens-moi à l'ouverture » (mailto vers supportEmail, aussi sur
  l'accueil ; `setSupportEmail`), comparatif complet replié (« Voir le comparatif Gratuit / Pro »). S'ouvre en haut
  (scrollTop 0, focus sur le titre) : avant, sur téléphone, elle s'ouvrait en bas.
- Formule gratuite élargie : S'entraîner et Réflexes anti-trash sur les fiches gratuites (Pro : toutes) ; Rush sur
  toutes les réfutations de mes ouvertures, `RUSH_GRATUITS` = 3 parties par jour (`partiesDuJour`, rush-core) ;
  « Coup défensif » gratuit dans Problèmes par thème (cohérent avec la routine) ; comparatif mis à jour (parcours
  débutant, nombre de thèmes calculé). « Positions de mes parties » reste Pro.
**Correction (2026-12-01, signalée par l'utilisatrice en navigation privée)** : un nouveau visiteur arrivé sur une
adresse de page (ex. « #/moteur » complétée par le navigateur) restait sur le Moteur, et l'onglet Entraînement lui
posait les questions de la routine. Maintenant : première visite → accueil, sauf défi partagé, pages légales et choix
des ouvertures (main.js) ; sans ouvertures choisies, Entraînement montre « 👋 Bienvenue ! Commençons par tes
ouvertures » et le Répertoire un bandeau « ouvertures d'exemple » avec « Choisir mes ouvertures → » (`data-choix-dabord`).
Pour tester en nouveau client : fenêtre de navigation privée (rien de l'appareil n'est vu).
**Revue « avant sortie » (2026-12-01, 2 passages : débutant qui connaît les règles, joueur occasionnel ~1200)** —
TOUT FAIT le 2026-12-01 (feu vert de l'utilisatrice), vérifié par un second passage. Détail : bug du bilan (« ✅ Réfutation jouée » affiché quand c'est l'ADVERSAIRE qui
punit mon erreur ; ligneOuvertureHtml sans notion de camp) ; S'entraîner s'ouvre en bas de page sur téléphone (pas de
scrollTo) ; leçons : 9 Pro avant la 1re gratuite (ordre « plus jouées ») ; un seul point de départ (« Continuer » → Test
de départ contredit parcours / routine) ; bouton « Jouer contre l'ordinateur » visible + Moteur expliqué ; « Je ne joue
pas encore en ligne » dans « Où je joue » ; titre du Rush (nom de fiche ≠ position). Ensuite : Moteur simplifié niveau
Débutant (V/N/D, « au lieu du coup conseillé »), entrée de leçon allégée, noms officiels traduits sur les fiches
(nomFr), progression de l'import, vérifier si la connexion Lichess est vraiment nécessaire pour importer.
Réalisation : bilan (`ligneOuvertureHtml(..., { camp })`, « ⚠ Ton coup X est une erreur connue, et l'adversaire l'a
punie ») ; `runDrill` → scrollTo(0,0) ; leçons gratuites d'abord en formule gratuite (`ordreCours` → `ordreCoursBrut`,
fiche d'origine en tête) ; « ▶ Continuer » d'un débutant → étape en cours du parcours, XP / badges / compteurs masqués tant
que 0 XP, réglage d'explications « Débutant » posé au 1er lancement ; visite (non débutant) : « Continuer » mentionné, plus
de « Commence toujours ici » ; « ♟ Jouer contre l'ordinateur » : accueil, carte Continuer, Moteur (`#moteur-aide`, partie
vide), routine hors ligne, lien `#/entrainement/jouer` (`jouerOrdi` : niveau mémorisé, sinon 1 débutant / 3) ; « 🙋 Je ne
joue pas encore en ligne » (choix + ⚙ routine ; profil `horsLigne` : partie contre l'ordinateur, pas de bloc analyse ni
Blitz) ; Rush : en-tête « ouverture · famille » ; Moteur : « (le moteur proposait X) », V/N/D masqué au niveau Débutant ;
entrée de leçon : nom anglais masqué en français, « (N coups, Blancs et Noirs) » ; Répertoire : `nomFr(ecoNom)`. Connexion
Lichess : bien nécessaire (l'export des parties répond 404 sans jeton) → message gardé ; import : progression déjà affichée.
**Choix des ouvertures en 2 étapes (2026-12-01, idée de l'utilisatrice)** : « Avec les Blancs » puis « Avec les
Noirs » (au lieu de 4 étapes « contre 1.e4 / 1.d4 / 1.c4 »). Étape Noirs (choix.js) : un bloc par premier coup
adverse, expliqué sans notation (« Si l'adversaire avance le pion devant son roi / sa dame », mini-échiquier du coup
`miniPlateau`, notation entre parenthèses), phrase « Choisis une défense dans chacun des deux premiers blocs »,
débuts rares (1.c4, 1.Cf3) repliés (`data-bloc="autres"`, ouvert si une ouverture y est cochée). Premier lancement :
4 étapes (Blancs, Noirs, Où je joue, Mon temps). Résultats du conseiller avec des libellés simples (`SITUATIONS`).
**Point 7 fait (2026-11-30)** : Répertoire et leçons compacts sur téléphone (≤ 720 px) : l'ouverture dans un menu
déroulant (`data-view-select`, `data-crep-select` ; les puces `.rep-ouvertures` restent sur grand écran), filtres de
type + tri + export PGN rangés dans « ⚙ Filtrer et trier » (`data-rep-plus`, replié sur téléphone, ouvert sur grand
écran, résumé des filtres actifs), recherche toujours visible ; leçons : explication du classement repliée
(« ℹ️ Comment sont classées les leçons ? »), carte « Importe tes parties » allégée ; état du moteur affiché seulement
sur la page Moteur au téléphone. La première fiche apparaît sur le premier écran (test e2e @mobile).

- Pistes notées pour plus tard : classement du Rush entre joueurs (serveur, pseudos, modération : après Cloudflare),
  texte « Qui est derrière BlitzRefute » (à écrire par l'utilisatrice), rappels à l'heure pile (Web Push),
  pages publiques sur le nouveau domaine.

### Accueil unique du premier lancement (2026-11-28) — chantier 3/3 (plan terminé)

`choix.js` : au premier lancement (aucune ouverture encore choisie ET routine sans profil), deux étapes après
les 4 étapes d'ouvertures : « 5. Où je joue » (sites Lichess / Chess.com + cadences Bullet / Blitz / Rapide, au
moins un de chaque) et « 6. Mon temps » (20 / 45 / 90 min + cote approximative `COTES` → difficulté des problèmes
`routine-v1.niveau` : < 1000 et « je ne sais pas » → easiest, 1000–1400 → easier, > 1400 → normal), récapitulatif
« Ta routine sera bâtie sur : ouvertures · temps · sites · cadences », bouton « Créer ma routine et commencer » :
enregistre les ouvertures (`mon-repertoire`) et le profil (`routine-v1.profil`, `normaliserProfil`). La routine
du jour est prête dès l'Entraînement (plus de questions) ; sa théorie suit déjà les ouvertures choisies
(`planTheorie`). « Modifier mes ouvertures » ensuite : 4 étapes d'ouvertures seules ; routine modifiable dans
Entraînement → Ma routine → ⚙ Modifier. Pas de compte (choix confirmé par l'utilisatrice) : tout reste sur
l'appareil. Texte « Comment ça marche » de l'accueil mis à jour.

### « Qui prend l'avantage » dans le bilan (2026-11-28) — chantier 2/3

`games-core.js` : `avantage(cp)` (équilibré < 0,5 · léger < 1,5 · net < 3 · décisif ≥ 3 ou mat, côté Blancs),
`avantageTxt`, `evalTxt` (« +0,3 », « −2,1 »), `momentsCles(game, plies)` : ⚠ avantage donné (mon coup, perte
≥ 1,2, adversaire ≥ +0,5 après, pas déjà ≤ −1,5 avant) · 💡 occasion manquée (j'avais ≥ +1, perte ≥ 1,2, pas
d'avantage donné) · 🎁 erreur de l'adversaire (perte ≥ 1,5 ; exploitée ou non par mon coup suivant) ; 5 au plus,
chronologiques ; explication factuelle (mat forcé, pièce laissée sans défense / prenable par moins cher,
meilleur coup). Bilan (Mes parties) : section « Moments clés : qui prend l'avantage » (remplace « Moments
décisifs »), chiffres Stockfish avant → après. « 🎯 Rejouer ce moment » (Pro) : `positionMoment` →
`recordMoment` (progress.js, id `${gameId}#${ply}`, kind 'moment') → Positions de mes parties (attendu = meilleur
coup Stockfish). Corrigé au passage : dans Positions de mes parties, le type de position était perdu (kind
écrasé en 'pos') → `posKind` ; texte du statut dans un seul <span> (la boîte flex coupait le texte en colonnes).

### Ouverture reconnue en direct (2026-11-28) — chantier 1/3 du plan validé

Plan validé avec l'utilisatrice (2026-11-28) : 1. ouverture reconnue en direct ✅ ; 2. « qui prend l'avantage »
dans le bilan (moments clés : occasion manquée / avantage donné, ampleur équilibré / léger / net / décisif AVEC
le chiffre Stockfish, bouton « Rejouer ce moment » vers Positions de mes parties) ; 3. accueil unique du premier
lancement (ouvertures + où/cadence + temps ; pas de compte, tout reste sur l'appareil). Point 7 : abandonné.
Fait : `scripts/ouvertures-site.mjs` → `site/data/ouvertures.json` (≈ 430 Ko, 120 Ko compressé : 3 864 noms ECO,
positions des fiches, 249 erreurs connues = punitions, pièges et coups « ?! » des lignes principales) ;
`ouverture-core.js` (empreinte de position 48 bits, `reconnaitre`) et `ouverture.js` (ligne HTML FR/EN, nom
traduit par `nomFr`). Moteur : ligne `#opening-line` sous l'échiquier (suit la position affichée et le
brouillon) : 📖 nom (ECO) ; gris « Hors des lignes connues depuis X » (aucun jugement) ; orange « ⚠ Erreur connue /
coup douteux connu » + réfutation (masquée si fiche Pro verrouillée) ; vert « ✅ Réfutation jouée » ; liens « Voir
la fiche » (Répertoire, fiche dépliée en surbrillance, `RepertoirePage.ouvrirFiche`) et « S'entraîner ». Bilan de
partie (Mes parties) : même ligne + chaque erreur connue rencontrée. Contrôle CI `ouvertures-site.mjs --check`.

### Vidéos des fiches (2026-11-28)

342 fiches sans vidéo → **21** (variantes trop rares : gd-g5/fg4/h5/dd6, ck-dh5/fd3/df3, ita-df6, sic-dame, sic-b3,
naj/drg-cc3, -c3, -fc4, -dxd4, gdrn-c3/fg5/cf3-g3). `scripts/ajout-videos-2026-11-28.mjs` : (1) vidéos déjà
confirmées d'autres fiches reprises quand elles traitent de l'ouverture ou de la variante ; (2) 41 vidéos trouvées
par recherche web (`scripts/videos-2026-11-28.mjs`), confirmées par oEmbed via le workflow « Chapitres » lancé sur
la branche (`scripts/videos-confirmees-2026-11-28.json` : vrai titre, vraie chaîne) ; 1 retirée (restreinte :
Chekhover vT4FQsKzX2A). Le test unitaire refuse toute vidéo `verifie: false` : confirmer AVANT de publier.

### Hollandaise, Smith-Morra, Grünfeld (2026-11-28) — fin du chantier

Hollandaise +9 (139 « Pourquoi »), Smith-Morra +10 (166), Grünfeld +7 (152). Aucune ancienne fiche à corriger,
sm-siberien (7.De2, écart Stockfish 84 cp) laissé tel quel par décision de l'utilisatrice (2026-11-28).

### Dragon et Benoni / Benko (2026-11-28)

Dragon +15 fiches (dont 9 reprises de la Najdorf), 219 « Pourquoi » ; Benoni / Benko +12, 170 « Pourquoi ».
Correction d'une ancienne fiche : dragon-levenfish 6…Cbd7 / 7…Dc7 (≥ 50 cp) → 6…Cc6 7.Cxc6 bxc6 8.e5 Cd7
9.exd6 exd6 10.Fe3 Fe7 11.Df3 d5 (le piège 6…Fg7 7.e5 reste). Dans le gambit du Dragon (drg-10cxc6), le plan dit
que la Tour a8 est offerte (14.Dxa8 Ff5, vérifié). Contre le Londres (ben-ff4-dc1) : 4…cxd4 avant …Cc6.

### Alekhine (2026-11-28)

+12 fiches (dont 6 punitions), 196 « Pourquoi » (27 repris d'autres répertoires). Contrôle des 8 anciennes
fiches : aucun coup noir à ≥ 50 cp, rien à corriger. Données Élite minces ici (105 parties) : lignes choisies d'après
les coups Élite + suites classiques vérifiées par check.mjs.

### Session des 27–28/11/2026 (15 ouvertures complétées, tout en ligne)

Ouvertures faites (fiches ajoutées / « Pourquoi ») : 1…e5 (+14 / 256), Française (+13 / 211), GD refusé / Slave
(+16 / 236), Contre 1.Cf3 (+13 / 160), Indienne du Roi (+17 / 194), Anglaise (+17 / 237), Catalane (+10 / 159),
Scandinave (+13 / 150), Pirc (+9 / 142), Contre l'Anglaise (+7 / 109), Contre le Londres (+8 / 127),
Bogo-indienne (+7 / 110), Écossaise (+12 / 196), Philidor (+11 / 133), Viennoise (+8 / 113). Total : 334 → 509 fiches.

**Méthode (à réutiliser telle quelle pour les 6 restants)** — outils dans `scripts/outils-fiches/` (README) :
1. Télécharger `elite.json` (branche donnees-elite) ; `trous.mjs <rep>` liste les coups adverses Élite non couverts
   (MIN=3 à 8 selon le volume) ; `pos.mjs` donne les réponses Élite dans une position.
2. Choisir ≈ 7 à 17 lignes : suivre les coups des meilleurs joueurs, transpositions comprises. Les coups joués
   AVANT la racine du répertoire (ex. 2…Cf6 contre l'Écossaise, 2.Cc3 contre la Philidor, 2.Cf3 g6 contre l'Indienne
   du Roi) sont traités en reprenant les fiches d'un autre répertoire (`reuse.py`, nouveaux ids) : autorisé
   (« une fiche peut commencer avant la racine »).
3. `check.mjs <w|b>` : chaque coup « à nous » doit perdre < 50 cp ; corriger la ligne sinon.
4. `greedy.mjs` puis `probe-line.mjs` : punitions ≥ +1,5 (ou `minCp` explicite, ex. 140 pour cl-cbd2-db6).
5. Écrire FR + EN avec `gen.py` (familles EN = celles déjà utilisées dans `en/<rep>.js`) ; vérifier chaque
   affirmation du plan sur la position (une Dame « qui attaque d4 » derrière son propre pion c5 = faux).
6. verify:repertoire, repertoire.mjs, verifie-en, prolonge-lignes, frequences, puis `pourquoi-faits.mjs <rep>` :
   reprendre les textes existants par clé (même position + même coup, tous répertoires), rédiger le reste
   (phrases courtes, sans chiffre), `verifie-pourquoi.mjs`.
7. **Contrôle des anciennes fiches** : dans la sortie de pourquoi-faits, tout coup « à nous » avec un écart
   Stockfish ≥ 50 cp est une erreur à corriger (voir ci-dessous).
8. npm test + Playwright, commit en français, push branche + main, une seule vérification de deploy.yml
   (tâche programmée ≈ 16 min plus tard), STATE.md.

**Erreurs trouvées et corrigées dans d'anciennes fiches** (grâce à l'étape 7) :
- gdrn-londres et cl-c5-db6 : 6…Ff5 ?? laissait 7.Dxf5 (la Dame c2 voit f5) → remplacé par 6…e5 ! 7.dxe5 Ff5
  8.Dc1 f6 (plan corrigé : « pas …Ff5 tout de suite, …e5 d'abord »).
- pirc-e5 : 6…Cc6 → 6…Cxe5 (gagne un pion) 7.Cf3 Cxf3+ 8.gxf3 Cc6.
- vie-fc5 : 5.f4 (−0,7) → 5.Ca4 Fb6 6.Cxb6 axb6 7.Cf3 O-O 8.O-O (paire de Fous).
- Dans mes propres fiches, avant publication : Française (6.h4 : Stockfish accepte …Fxg5 ; Dame b6 « attaquant d4 »
  à travers c5), Anglaise (quatre Cavaliers : plus de pion d après dxc3 → « f3 attaquera e4 »), Catalane
  (cat-a5 : 9.a3 au lieu de 9.e4), Philidor / Écossaise (textes « Pourquoi » ajustés).

**Pièges rencontrés (techniques)** :
- `verifie-pourquoi` refuse un coup de pièce cité s'il n'est légal ni avant ni après le coup (ex. « prépare …Fb7 »
  juste après …b6, « empêche …Fb4 » si le pion c5 bloque, « Fg2 » juste après g3) → reformuler sans notation
  (« libère la case b7 pour le Fou c8 », « prépare le fianchetto du Fou f1 »).
- `repertoire.mjs` refuse les ids en double (scan-cf3 existait → scan-2cf3) ; vérifier avec grep avant d'écrire.
- Le serveur local `scripts/serve.mjs` s'arrête souvent entre deux lancements → `curl` (000) puis relancer avec nohup.
- Lien Chromium : `PLAYWRIGHT_BROWSERS_PATH=<scratchpad>/pw` avec `chromium_headless_shell-1194/chrome-linux/headless_shell`
  → `/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.
- Un test e2e Élite reste parfois instable en suite complète locale (98 au lieu de 99) : il passe au second lancement.

## 0. Contenu actuel (compteurs)

Application web **en français** d'entraînement aux ouvertures, **grand public** (joueurs de club /
blitz ~1000–1400 Elo). Chaque visiteur choisit ses ouvertures parmi **29 répertoires** : avec les
Blancs (Gambit Dame, Italienne, Espagnole, Londres, Écossaise, Catalane, Viennoise, Smith-Morra,
Anglaise), contre 1.e4 (Caro-Kann, 1…e5, Sicilienne, Française, Scandinave, Pirc, Alekhine, Philidor,
Najdorf, Dragon), contre 1.c4 / 1.Cf3 (Contre l'Anglaise 1.c4 e5, Contre 1.Cf3 Réti), contre 1.d4
(+ Grünfeld, Benoni / Benko, Bogo-indienne) (Indienne du Roi, GD refusé / Slave, Contre le
Londres, Hollandaise, Nimzo / Indienne de la Dame). **574 fiches** (2026-11-28) : Gambit Dame 31,
Caro-Kann 27 (répertoire historique du créateur), Italienne 21 (9 ajoutées le 2026-11-27 : Petrov, Philidor,
éléphant, letton — avant la racine 3.Fc4 —, 4.d3 Fc5, 4.d3 h6, Pianissimo …a5, 6.Fb5+ Fd7, 4.c3 d6), Espagnole 26 (13 ajoutées le 2026-11-27 : Petrov, Philidor, éléphant, letton
— reprises de l'Italienne —, Arkhangelsk, Møller, Cozio différée, 5…d6 6.c3 Fg4, échange …Df6, anti-Marshall …b4,
norvégienne, Smyslov, Cozio), Londres 21 (9 ajoutées le 2026-11-27 :
1…e6, 1…g6, 1…d6, 1…c6, 1…b6, 3…c5 direct, …Fd6, …Ch5, …cxd4), Écossaise 22 (12 ajoutées le 2026-11-28 : quatre Cavaliers 7…O-O / 8…O-O / 5…Fc5 / 5…Cxe4 / 10…Fe6, 4…Df6,
5.Cxc6 dxc6, gambit 4.Fc4 Cf6 5.O-O, et avant 3.d4 : Petrov, Philidor, éléphant, letton),
Anglaise 25 (17 ajoutées le 2026-11-27 : après 4.d4 Ragozine / Semi-slave / …Cbd7 / Semi-Tarrasch / …dxc4, contre 1…e6
…Fe7 / …c6 (gambit Marshall) / …c5 / …a6 / …Cxd5, 1…c6, 1…g6, 1…b6, 1…f5, 2…Fb4, 2…Cc6, 2…e5), 1…e5 22 (14 ajoutées le 2026-11-27 : quatre Cavaliers 4.Fb5 et 4.d4, Deux Cavaliers 4.d3,
Italienne 4.d3 et 5.d4, partie du Fou, Berlinoise 4.d3 et 5.Te1, échange 4.Fxc6, 6.d3, partie du centre, viennoise 3.Fc4,
gambit écossais, Göring), Sicilienne 20 (système Taimanov ; 11 fiches ajoutées le 2026-11-27 d'après les coups adverses
les plus fréquents des données Élite), Française 21 (13 ajoutées le 2026-11-27 : 2.Cf3 (3 suites), 2.Cc3, échange 4.Fd3 / 4.c4, Tarrasch 4.Cgf3,
Steinitz 5.Cce2 / 6.dxc5, avance 6.Fe2, Alekhine-Chatard 6.h4, 2.b3, 2.d3 d5 3.De2), Scandinave 21 (13 ajoutées le 2026-11-27 : 4.Cf3 / 4.g3 / 5.Fc4 / 5.Fd2 / 6.Fd2 / 6.Ce5 / 7.Ce5, 3…Dd6 4.Cf3,
2…Cf6 3.Fb5+ / 3.Cf3 / 3.Cc3, 2.Cf3, 2.d3), Indienne du Roi 25 (17 ajoutées le 2026-11-27 : Makogonov, 6.h3, Gligoric 7.Fe3, Petrosian, baïonnette, 6.Fe3, 3.g3,
3.f3, fianchetto 6.Cc3, Sämisch 6.Fg5, et sans 2.c4 : 2.Cf3 g6 3.c4 / 3.Ff4 / 3.g3, Trompowsky, 2.Ff4 Cc3 e4 Dd2),
GD refusé / Slave 26 (16 ajoutées le 2026-11-27 : ordres 3.Cf3 / 2.Cf3, 5.Ff4, Catalane, Londres et Jobava, Semi-slave,
slave 4.e3 / 4.g3 / 4.Dc2 / 4.cxd5, 3.c3, 2.Fg5, Torre, 3.g3), Contre le Londres 16 (8 ajoutées le 2026-11-28 : 5.Cbd2, 4.Cf3 Cc6 5.c3 / 5.Cbd2 Db6, 4.Cd2, 3.Cf3, 4.dxc5, 2.Cf3 Cf6 3.Ff4, Jobava), Hollandaise 14 (9 ajoutées le 2026-11-28 : Leningrad 8.d5 / 8.b3 / 2.Cf3 … 6.b3 / 2.c4 Cc3 Cf3 / 4.Fg5, Londres 2.Ff4, 2.Cc3 Cf6 3.Fg5 d5, Staunton 4.f3 d5, 2.Cf3 Cf6 3.Fg5 e6), Nimzo / Indienne de la Dame 20 (12 ajoutées le 2026-11-27 : sans 2.c4 —
Trompowsky, Londres, Torre, Jobava, Colle — et 4.f3, 5.Fd2, 6.a3, 5.e4, Catalane 8.a4 / 7.Da4 / 7.Ce5), Pirc 16 (9 ajoutées le 2026-11-28 : 2.Cf3, 2.Cc3, 3.Fd3, 5.Fb5+, 3.f3, 5.Fe3, 4.f3, 5.h3, 2.Fc4), Alekhine 20 (12 ajoutées le 2026-11-28 : 2.Cc3 d5 3.e5 Cfd7 4.d4 e6 5.f4 / 5.Cce2, 3.exd5 Cxd5 4.Fc4 / 4.Cf3, chasse 3.c4 Cb6 4.c5, 3.Cf3 d6 4.Fc4, 4.Fc4 Cb6 5.Fb3 dxe5 6.Dh5 / 6.dxe5, 4.exd6, échange 7.Cf3, 4.Cf3 Fg4 5.h3, 4.c4 Cb6 5.Cf3 Fg4), Catalane 18 (10 ajoutées le 2026-11-27 : fermée 6…c6 / 6…a5 / 7…a5, 6…c5, 4…Fb4+, ouverte 5…Fb4+ / 5…Fd7 / 5…Cc6 /
5…Cbd7 / 7…b5), Grünfeld 15 (7 ajoutées le 2026-11-28 : échange par 4.Cf3 avec 8.Fe3 Da5, 8.Fb5+, 8.Fe2 Cc6 9.d5, 5.Fg5 Ce4, 6.Fd2, fianchetto par 3.Cf3, 5.e3), Najdorf 18 (11 ajoutées le 2026-11-27 : Grand Prix, fermée,
Alapin, Morra refusé, 3.Cc3, 3.c3, 4.Dxd4, 3.Fc4, 6.f3, 6.g3, 6.Fe3 e5 7.Cf3),
Dragon 22 (15 ajoutées le 2026-11-28 : 9 reprises de la Najdorf avant la racine — Moscou, Grand Prix, fermée, Alapin, Morra, 3.Cc3, 3.c3, 4.Dxd4, 3.Fc4 — et 7.Dd2 Cg4, 10.Cxc6, 5.f3 e5 6.Fb5+ / 6.Cb3, 5.Fd3, 6.Fd3), Contre l'Anglaise 12 (7 ajoutées le 2026-11-28 : quatre Cavaliers 4.e4 / 4.d3 / 4.e3 et par 2…Cc6, 2.d3, 3.e3, 2.b3), Contre 1.Cf3 19 (13 ajoutées le 2026-11-27 : slave par 2.d4 Cf6 3.c4 c6 et ses suites, Londres, Torre, 3.c3, 3.g3,
2.e3, Réti 3.g3 et 3.e3 4.b3), Benoni / Benko 18 (12 ajoutées le 2026-11-28 : Benko 5.b6 / 4.Cd2 / 4.Cf3 / 4.a4, Benoni 7.Cd2 / 7.h3 b5 / 7.e4, et sans 2.c4 : 2.Cf3 c5 3.d5 b5, Trompowsky 3.d5 Ce4 / 3.Fxf6, Londres 3.e3 Db6 4.Dc1 / 4.Cc3),
Bogo-indienne 12 (7 ajoutées le 2026-11-28 : 7.a3, 4.Cc3, 4…De7 5.Cc3 / 5.e3, 4…Fe7 5.Dc2, 3.g3 Fb4+, 3.Cc3 Fb4), Philidor 16 (11 ajoutées le 2026-11-28 : Hanham 7.a4 / 5.h3 / 6.a4, échange 6.g3 / 6.Fc4 (coup de fourchette) / 6.Fe2,
3.Cc3 Cf6 4.Fc4, et avant 2…d6 : viennoise, partie du Fou, gambit du Roi, partie du centre), Viennoise 14 (8 ajoutées le 2026-11-28 : 2…Cc6 3.Fc4 Cf6, 4…Fc5 5.Cf3, 4…Ca5, 2…Fc5 avec …c6 / …O-O, 3…Fc5, 3…Fb4,
6.Fxf6 Dxf6), Smith-Morra 16 (10 ajoutées le 2026-11-28 : 4…d6 5.Fc4 Cf6 6.e5, 6…Cf6 7.e5, 4…e6 …b5, 4…a6, 4…g6 6.Db3, refus 3…e5 / 3…g6 / 3…e6, 2…d5, 2…e6) ; toutes
vérifiées par Stockfish (profondeur 18). Objectif de l'utilisateur : le plus de répertoires et de
variantes possible (concurrencer les grands sites d'entraînement, prix plus bas, options en plus).
Utilisable sur téléphone (installable, hors connexion) et sur ordinateur, sans rien installer.

- Site publié : https://miguelcerqueira1-cmyk.github.io/-coach-echecs/
- Dépôt : github.com/miguelcerqueira1-cmyk/-coach-echecs (branche `main` ; branche de données
  `donnees-elite` gérée par un workflow).
- Pseudos de l'utilisateur : Lichess **LeugiMC**, Chess.com **QG_Miguel**.

## ★ Où on en est (2026-11-28) et prochaines étapes

**Tout est publié sur `main`** (site en ligne à jour au 2026-11-28, dernier deploy.yml réussi ; branche de
travail de la session des 27–28/11 : `claude/intelligent-noether-xvt971`, celle des 26–27/11 :
`claude/hopeful-davinci-99nq74`). Plus rien « en attente de publication ».
Avancement détaillé du chantier fiches + « Pourquoi » : voir « En bref » et « Session des 27–28/11 » en tête de fichier
(les paragraphes ci-dessous datent du 2026-11-27).

**Résumé de la session des 26–27/11 (tout en ligne)** : outil d'empreinte de code Pro ; badge « Claude :
erreur » corrigé ; « les plus jouées d'abord » pour toutes les ouvertures ; plan V1 étapes 1 à 5 (réglages
simplifiés, comparatif Gratuit/Pro, « 1 clic » + Continuer, Rush réfutations, pages légales + FAQ acheteur) ;
peaufinage (Entraînement en 4 tuiles, fiches repliées, sons/vibrations, bouton Lichess) ; meilleur coup
provisoire pendant le calcul ; test de départ ; XP / niveaux / objectif du jour / badges ; « 💡 Pourquoi ce
coup ? » Caro-Kann (ton et longueur VALIDÉS par l'utilisatrice le 2026-11-27 : « très propre »).

**Prochaine étape convenue** : compléter les fiches puis « 💡 Pourquoi ce coup ? » des 26 répertoires restants (gd, sicilienne, londres, nimzo-qid, najdorf, italienne, espagnole faits le 2026-11-27),
par lots, des plus jouées aux moins jouées (ordre conseillé : gd, sicilienne, londres, nimzo-qid, najdorf,
italienne, espagnole, e5-noirs, francaise, gdr-noirs…), même méthode que ck (voir le paragraphe dédié),
un répertoire = un fichier `site/data/pourquoi/<rep>.json`, contrôle `verifie-pourquoi.mjs`, tests, publication.
Ensuite au choix de l'utilisatrice : variantes perso, coups adverses non couverts, accueil plus vendeur +
pages publiques par ouverture (SEO). Puis partie B du plan (après la micro-entreprise).

**Fait et en ligne :**
- Contenu : 29 répertoires, 269 fiches vérifiées par Stockfish (profondeur 18), site bilingue FR/EN.
  Vidéos ≈ 210 fiches (160 ajoutées le 24/11, confirmées oEmbed) ; ≈ 50 fiches sans vidéo.
- Données Élite pour les 29 ouvertures (13 153 parties, deux camps pour la règle de couleur).
- Entraînement : routine du jour (profil 3 questions), leçons, S'entraîner (révision espacée),
  anti-trash, problèmes par thème (classement propre), partie contre Stockfish (10 niveaux), finales,
  positions de mes parties, Ma progression, Mes variantes apprises.
- Moteur : conseils Stockfish, 3 candidats, coup optimal, brouillon d'analyse, bilan, import/export.
- Appli installable (PWA, pas d'App Store pour l'instant), guide d'installation + encadré iPhone
  « emporte tes données », copier/coller des données, sauvegardes, visite guidée, aide/FAQ.
- Serveur Cloudflare (compte de l'utilisateur) : synchronisation chiffrée entre appareils (active ;
  l'utilisateur n'a qu'un appareil et ne s'en sert pas), compteur de pages vues. Statistiques :
  Cloudflare Web Analytics + ⚙ Avancé « Visites par page ». Explications Claude NON activées
  (payantes ; il faudrait ANTHROPIC_API_KEY + COACH_ACCESS_CODE dans les secrets GitHub).

**En attente / à régler :**
- **Code Pro : réglé (2026-11-26)** : l'utilisateur a retrouvé son code (empreinte déjà dans
  `CODE_HASHES`), à saisir sur chaque appareil (« J'ai un code d'accès »). Outil ajouté et publié :
  ⚙ Avancé « 🔑 Calculer l'empreinte d'un code » (code jamais enregistré ni envoyé) pour un futur
  nouveau code → l'utilisateur envoie SEULEMENT l'empreinte, à ajouter à `CODE_HASHES`.
- **Badge « Claude : erreur » (corrigé 2026-11-26)** : un code saisi dans ⚙ « Code Claude » + serveur
  en ligne sans ACCESS_CODE/ANTHROPIC_API_KEY (503 ou `claudeConfigured: false`) → `coach.serverOff`,
  badge masqué, explication gratuite (pas une panne).
- Réponse de Lichess à l'e-mail de l'utilisateur sur l'usage commercial (à intégrer quand reçue).
- « Les plus jouées d'abord » : publié pour toutes les ouvertures (2026-11-26).
- Bilan de la routine d'échecs de l'utilisateur vers le **2026-12-14** (4 semaines).

**Plan V1 vendable validé par l'utilisateur (2026-11-26), une étape à la fois, attendre son feu vert :**
A (sans entreprise) : 1. Réglages simplifiés ✅ ; 2. Gratuit vs Pro clair ✅ (`comparatif()` /
`comparatifHtml()` de pro.js, à garder fidèles aux verrous réels ; accueil + fenêtre Pro ; `teaser(e)` des
fiches verrouillées : piège/punition/leçon/vidéo/fréquence sans la solution ; offre unique 29 € à vie) ; 3. « 1 clic » et état
visible ✅ (`demande-entrainement.js` : demande {fiche|reelle|continuer} déposée puis prise par
TrainingPage.show / `executerDemande` ; `etatFiche` de progress.js → badge Nouvelle / En cours / ✅ Maîtrisée /
⚠ À revoir + « 📖 Apprendre » / « 🎯 S'entraîner » sur chaque fiche ; Mes parties « 🎯 Travailler mon
erreur » (Pro) ; Entraînement : carte « ▶ Continuer » en tête, `prochaineAction` = positions de mes
parties → positions dues → prochaine leçon → variantes faibles → Pro) ; 4. « Rush réfutations » ✅ (`rush-core.js` : record `coach-echecs:rush-v1`,
chrono 20 s − 1 s par réussite, 8 s min ; DrillRunner `rush` (kind trash) : 3 vies, positions mélangées
sans fin, réussite → suivante, erreur → punition montrée ; carte « ⚡ Rush » de l'Entraînement ; gratuit
sur les punitions des fiches gratuites, Pro sur toutes ; ligne dans le comparatif) ; 5. pages légales + FAQ acheteur ✅ (page `#/legal/{mentions|cgv|confidentialite}`,
`legal.js` ; infos éditeur dans `site/data/legal.js` : editeur, siret, adresse, mediateur VIDES → bandeau
« Version provisoire » tant que pas de SIRET ; rembourse14j: true = garantie 14 jours, CONFIRMÉE par
l'utilisateur le 2026-11-26 ; liens en pied de page et fenêtre Pro ; FAQ 13 questions dont abonnement, remboursement,
changement de téléphone, paiement sécurisé). À FAIRE RELIRE avant la vente. Après création de l'entreprise :
remplir data/legal.js, choisir un médiateur de la consommation. B (avec entreprise) : 6. Cloudflare Pages +
domaine + dépôt privé + licences ; 7. Lemon Squeezy + clé de licence + verrou serveur (mode test) ;
8. achat test, lancement. C (après) : choix du niveau au 1er lancement, contenus, Claude bonus Pro à quota,
langues. Écartés d'un commun accord : refonte i18n (tant que 2 langues), packs, contenu grand débutant
(cible ≈ 800 Elo et plus), Claude en V1.

**Peaufinage « priorité 1 » (2026-11-27, après comparaison aux concurrents : Chessable, Chessbook,
Chess.com/Chessly, Lichess/Listudy, Aimchess)** ✅ : 1. Entraînement en 4 tuiles (`data-tuile` /
`data-zone`, `prefs.zone` mémorisé, une section à la fois : apprendre / entrainer (S'entraîner, positions de
mes parties, progression) / reflexes (Rush, anti-trash) / plus (problèmes, finales, Stockfish, autres
modes)) ; numéros 1–6 retirés ; visite guidée → `.tuiles`. 2. Fiches du Répertoire repliées sur téléphone
(`tr.replie`, bouton `data-deplier`, boutons en ligne) ; sources dans « ℹ️ D'où viennent les chiffres ? ».
3. Sons et vibrations `sons.js` (Web Audio, sans fichier ; Board : son au nouveau coup, erreur sur
flashError ; réussite : ligne, anti-trash, Rush, problème, finale ; ⚙ `sons` / `vibrations`). 4. Plus de
« jeton requis » : `lien-lichess.js` → bouton « ♞ Se connecter avec Lichess pour voir les statistiques »
(Moteur, fiches, arbre, classement), clic global dans main.js. Prochaines idées proposées : badges/XP +
objectif quotidien, notifications de rappel (Web Push via Worker), test de départ en 2 min, « pourquoi ce
coup ? » rédigé une fois par coup, variantes perso, coups adverses non couverts, accueil avec captures,
pages publiques par ouverture (SEO).

**Priorité 2 (2026-11-27)** ✅ : **Test de départ** (`depart-core.js` : 5 positions « à nous de jouer » tirées
des fiches théorie les plus jouées (`entry.freq`), réparties entre ouvertures, autour du coup qui définit
la variante ; DrillRunner kind `examen` (un essai, bon coup montré) ; `coach-echecs:depart-v1` ; proposé
par « Continuer » tant qu'aucune leçon n'est suivie ; carte dans la tuile Plus ; bilan avec « 📖 Apprendre »
des variantes ratées). **XP / niveaux / objectif / badges** (`succes-core.js`, `coach-echecs:xp-v1` :
gains dans progress.js (ligne 10/2, drill 10/2, 1re leçon 20, erreur corrigée 15), problème 5, finale 15,
test 5 ; niveau n dès 50 × (n − 1)² XP ; objectif du jour 30/50/100 ; 15 badges calculés sur les vraies
données ; points de départ des anciens utilisateurs calculés une fois ; message passager `toast`).
Rappels par notification (Web Push) REPORTÉS : clés VAPID secrètes + tâche planifiée du Worker, iPhone
seulement appli installée — à faire avec le déménagement Cloudflare. Test e2e « Élite : bloc du Coup
optimal » parfois instable en suite complète locale (passe seul ; la CI relance une fois).

**« 💡 Pourquoi ce coup ? » (2026-11-27, essai Caro-Kann validé par l'utilisateur)** : explication courte (FR + EN)
de chaque coup des fiches, rédigée une fois (aucun coût à la lecture). Méthode : `node scripts/pourquoi-faits.mjs
<rep> > faits.json` (faits chess.js + Stockfish profondeur 16 : meilleur coup, écart ; un coup partagé par
plusieurs fiches = une seule clé `cleCoup(fen, uci)`), rédaction à partir de ces faits et du plan de la fiche,
fichier `site/data/pourquoi/<rep>.json` ({ clé: [fr, en] }), contrôle `node scripts/verifie-pourquoi.mjs` (en CI :
clé reliée à une fiche, ≤ 240 caractères, aucune évaluation chiffrée, coups de pièce cités légaux avant/après ou
présents dans une fiche de la position ; « Stockfish préférait X » seulement si c'est le meilleur coup calculé).
Affichage : leçon étape « Les coups » (`data-pourquoi`, `pourquoi.js`) et erreur dans S'entraîner (remplace le plan).
Fait : **ck 242 / 242** (ton validé), **gd 283 / 283**, **sicilienne 208 / 208**, **londres 209 / 209**, **nimzo-qid 220 / 220**, **najdorf 170 / 170**, **italienne 185 / 185**, **espagnole 224 / 224** (2026-11-27 ; 42 textes repris de
l'Italienne pour les coups communs), **e5-noirs 256 / 256** (81 textes repris de l'Italienne / Espagnole), **francaise 211 / 211**, **gdr-noirs 236 / 236**, **contre-reti 160 / 160**, **indienne-roi 194 / 194**, **anglaise 237 / 237**, **catalane 159 / 159**, **scandinave 150 / 150**, **pirc 142 / 142**, **contre-anglaise 109 / 109**, **contre-londres 127 / 127**, **bogo 110 / 110**, **ecossaise 196 / 196**, **philidor 133 / 133**, **viennoise 113 / 113**. À faire : les 6 autres répertoires (suivant : alekhine). Des fiches peuvent commencer
avant la racine du répertoire (ex. ita-petrov : 2…Cf6) : accepté par l'appli et les contrôles.
**Autorisation de l'utilisatrice (2026-11-27)** : pour ce chantier « fiches + Pourquoi », enchaîner liste des trous →
fiches → Pourquoi → tests → publication SANS attendre sa validation de la liste (lui résumer ensuite). Identifiants : repertoire.mjs
refuse désormais les doublons (cat-da4 existait déjà dans catalane : les fiches Catalane de nimzo-qid sont nq-cat-*). Le test e2e grand-public compte
les fiches du Londres (21, dont 20 verrouillées) : à mettre à jour si on en ajoute.
**Méthode convenue (2026-11-27) : compléter les fiches PUIS écrire les « Pourquoi », une ouverture à la fois.** Trous :
coups adverses fréquents des données Élite non couverts (script d'analyse de elite.json par position de l'arbre :
coups adverses absents des fiches, triés par nombre de parties), liste validée par l'utilisatrice avant d'écrire.
Pour chaque nouvelle fiche : lignes testées par probe-line, chaque coup « à nous » contrôlé (perte < 0,5 pion à
profondeur 14), pièges/punitions cherchés parmi les prises et échecs « gourmands » puis vérifiés (profondeur 18) ;
verify-repertoire, repertoire.mjs, verifie-en, prolonge-lignes, frequences (données Élite du jour), pourquoi.
Le jeton Lichess (statistiques au niveau 1000–1400) n'est pas disponible dans l'environnement cloud.
**Signalé le 2026-11-27, gardé tel quel par décision de l'utilisatrice le 2026-11-28** : sic-morra 6…Dc7 permet 7.Cb5 ! Db8 8.Ff4 (avantage blanc net
selon Stockfish) ; 6…a6 est meilleur, mais le piège sibérien de la fiche suppose …Dc7 : à revoir avec l'utilisatrice. Le Gambit Dame ayant ses textes, le test e2e « Lignes » attend
« 💡 Pourquoi c4 ? » (et non plus le plan) après l'erreur volontaire. Conseils de rédaction : 1 phrase courte, le « pourquoi » (centre, développement, gain de temps,
clouage, rupture, plan de la fiche), jamais de chiffre ; vérifier chaque affirmation (une case « défendue »,
une pièce « attaquée ») sur la position ; le contrôle refuse les coups cités impossibles.

**Anciennes prochaines étapes (intégrées au plan ci-dessus) :**
1. Brouillons des pages légales (mentions, CGV, confidentialité), à compléter avec l'entreprise.
2. Vidéos pour une partie des ≈ 50 fiches restantes (méthode : § 9).
3. Plus de fiches pour les petits répertoires (Hollandaise, Bogo, Philidor, Contre l'Anglaise : 5) et
   commentaires coup par coup dans les leçons.
4. Vente : déménagement sur Cloudflare Pages + dépôt privé, vrai verrou Pro (licences Lemon Squeezy
   via le Worker ; branche `licences-pro` écrite avant le grand public, à adapter aux 29 répertoires),
   achat test. Idées plus tard : statistiques par fiche, Android (TWA) si les ventes suivent.

**Côté utilisateur :** micro-entreprise (pas encore créée ; guide pas à pas donné le 2026-11-26 :
formalites.entreprises.gouv.fr, gratuit, micro-entrepreneur ; si une micro-entreprise existe déjà, AJOUTER une
activité au lieu d'en créer une 2e ; ensuite envoyer nom, SIRET, adresse → `site/data/legal.js`, choisir un
médiateur de la consommation), nom officiel (« BlitzRefute » changera),
nom de domaine, compte Lemon Squeezy. Comptes déjà créés : Cloudflare (blitzrefute@gmail.com,
sous-domaine blitzrefute.workers.dev), GitHub miguelcerqueira1-cmyk (mot de passe à retrouver /
noter : l'utilisateur ne s'en souvenait plus le 24/11).

**Coaching de l'utilisateur :** routine depuis le 2026-11-16 ; Lichess Blitz ~1040, Chess.com rapide
~750 ; rapide > 90 % de précision ; problème principal = Blitz perdus au temps (conseils : budget de
temps, simplifier quand on est mieux, essayer le 5+3).

## 1. Ce que fait l'application aujourd'hui (4 pages, navigation par hash)

| Page | Contenu |
|---|---|
| `#/accueil` | Page publique (1re visite, logo) : marque, fonctions, ouvertures (fiches publiées / « bientôt »), formules Gratuit / Pro 29 €, « Choisir mes ouvertures ». |
| `#/ouvertures` | Choix en 4 étapes (Blancs, contre 1.e4, contre 1.d4, contre 1.c4 / 1.Cf3 — groupe `autres`), plusieurs ou aucun par étape, au moins un au total ; enregistré puis rechargement sur `#/repertoire`. Aussi depuis ⚙ « Mes ouvertures ». |
| `#/moteur` | Échiquier ; conseil Stockfish après chaque coup réellement joué (confirmer pour l'enregistrer) ; panneau « Coup optimal » (Stockfish local, Lichess Cloud Eval, meilleur % de victoire à mon niveau, coup des maîtres, coup de l'Élite) ; navigation ⏮◀▶⏭ et analyse des positions passées ; explication gratuite sans IA (ou Claude si configuré) ; mode « Indice d'abord » ; noms/Elo des joueurs au-dessus de l'échiquier ; « Jouer la suite jusqu'à la fin » (théorie des maîtres puis Stockfish) ; « Bilan de la partie » ; import/export PGN/FEN. |
| `#/repertoire` | Fiches des ouvertures choisies (269 au total) : ECO + nom, séquence, évaluation (Cloud Eval + vérif Stockfish), statistiques (mon niveau / maîtres / Élite), plan & structure, punition, piège, cases clés, vidéos. Filtres rapides, recherche (nom, coup FR/EN « 3…Fg4 », code ECO, **nom de joueur** → ses parties), « Classer » (plus jouées, meilleur score, meilleure éval), section « Anti-trash Blitz », « ▶ Tester cette ligne », arbre des coups (niveau/maîtres/Élite), « 🔴 Nouvelles parties du top », export PGN (étude Lichess / Chess.com). |
| `#/entrainement` | Accueil en parcours : **📖 1. Apprendre** (cours par fiche : présentation → coups un par un avec le nom officiel atteint et des commentaires factuels → à retenir, piège et punition **jouables coup par coup** sur l'échiquier → pratique guidée avec indices), **📚 2. S'entraîner** (lignes en répétition espacée : l'app joue l'adversaire, erreur → plan + bon coup, position remise en boucle), **⏱ 3. Réflexes anti-trash** (punition chronométrée 10/20/30 s ; un autre coup gagnant vérifié par Stockfish est accepté), **🎯 Positions de mes parties** (ex-« Mes vraies erreurs » : sorties de répertoire et punitions manquées de mes parties Lichess/Chess.com, à rejouer jusqu'à validation), **📊 progression** par variante, repliée (maîtrise %, série 🔥, sorties réelles ⚠). Point d'entrée : **📅 Ma routine du jour** en haut (a remplacé « Séance du jour »). « Autres modes » : partie contre l'adversaire (coups tirés de Lichess), positions isolées. |
| `#/progression` | « Ma progression » (hors onglets, liens depuis Entraînement et Mes parties) : courbes Lichess, classements Chess.com, routine sur 4 semaines, chiffres de l'entraînement. |
| `#/parties` | Import des dernières parties Lichess/Chess.com (automatique à l'ouverture si pseudos enregistrés, badge « Nouveau »), sortie du répertoire, analyse Stockfish coup par coup, courbe, bilan, **rapport détaillé écrit** (note, déroulement, bons coups, erreurs expliquées avec la suite du moteur, occasions manquées, à retenir, exercices). |

⚙ Réglages (simplifiés le 2026-11-26, étape 1 du plan V1) : en haut langue, aide, mes ouvertures,
conseils (niveau, mode d'aide), connexion Lichess, apparence, Mes données / synchro / installation ;
replié dans `#set-avance` « Avancé » : budget moteur, flèche adverse, règle de couleur Élite, jeton
Lichess, clé YouTube, code Claude (+ explication auto), visites, empreinte de code, API, restauration.


## 2. Détail des fonctionnalités et choix techniques (par date)


- **Stockfish 18 lite monothread** (stockfish.js 18.0.8, WASM 7,3 Mo), pleine force. WASM mis en
  cache (Cache Storage) et passé au Worker par `stockfish.js#<blob-url>` (le service worker reconstruit
  la réponse du script pour garder ce fragment). Multithread non activé (pas de COOP/COEP sur Pages).
- **3 coups candidats** (page Moteur) : MultiPV 3 sur le budget habituel (1 pendant la suite
  automatique, menaces et analyses de parties) ; lignes rejouées par chess.js, meilleur coup en tête,
  écart en pions ; flèches discrètes (`alt`) ; masqués en mode « Indice d'abord ».
- **Affichage progressif (2026-11-27)** : pendant le calcul (page Moteur), dès la profondeur 8 la ligne
  principale de Stockfish (multipv 1, hors bornes) est validée par `buildAdvice` → `state.analysis.provisoire`
  → flèche du meilleur coup provisoire + texte « meilleur coup provisoire X » ; le conseil final remplace.
  Budget par défaut inchangé (Standard 3 s) ; Rapide 1 s dans ⚙ Avancé. Multithread possible plus tard
  sur Cloudflare Pages (en-têtes COOP/COEP).
- **Jetons** `{gameId, branchId, revision, ply}` pour ignorer les résultats périmés ; moteur partagé
  entre pages (une page peut interrompre le calcul d'une autre, la page Moteur relance au retour).
- Fins de partie FIDE : triple répétition / 50 coups = nulles réclamables ; fins automatiques :
  mat, pat, matériel insuffisant, quintuple répétition, 75 coups.
- **Lichess** : Cloud Eval public ; Opening Explorer et base des maîtres exigent un jeton (jeton
  personnel sans permission, ou relais Worker). Une requête à la fois, 60 s de pause après un 429.
  Chess.com n'a pas de statistiques d'ouvertures agrégées.
- **Répertoire** : ECO et noms par la base CC0 (position la plus profonde) ; `noms` = nom atteint à
  chaque coup (pour les cours, traduit par `nomFr`). Punition ≥ +1,5 (ou `minCp` explicite), piège
  ≤ −1,5, vérifiés à profondeur 18 ; CI : `verify-repertoire --all --dry`.
- **Vidéos** : seulement des vidéos trouvées telles quelles (vidéothèque Lichess, recherche web),
  jamais d'identifiant deviné ; `&t=` seulement si l'auteur a publié ce chapitre ; français affiché
  en premier ; contrôle oEmbed en CI (une annotation unique « Vidéos à vérifier »), non bloquant.
  Chapitres : `scripts/video-chapters.mjs` (workflow à la demande `chapitres.yml`, youtube.com bloqué
  en développement) lit les horodatages des descriptions ; résultat dans le journal du job.
- **Élite** : top 50 blitz/rapide Lichess + Chess.com, 16 grands maîtres suivis (comptes vérifiés à
  chaque collecte : titre GM, nom réel), tournois retransmis sur Lichess (2600+ ou joueur suivi).
  Parties gardées si elles atteignent **par position** l'arbre du répertoire dans les 16 premiers
  demi-coups (transpositions comprises), agrégées par FEN. Collecte incrémentale (≈ horaire, cron
  GitHub retardé) et complète le lundi ; publication sur la branche `donnees-elite` (un seul commit
  remplacé) ; le site lit `raw.githubusercontent.com` (cache 5 min), copie de secours dans le site.
  Chiffres au 2026-10-23 : Lichess 1 127, Chess.com 812, tournois 235 parties gardées.
  **Règle de couleur** (⚙ « Élite : seulement les parties où le joueur du top a mon camp ») :
  partie marquée `c` si notre camp (Blancs GD / Noirs CK) est tenu par un propriétaire de la partie
  (joueur du top ou suivi) ou, en tournoi, par un joueur suivi ou à 2600+ (`campDuTop`) ; colonnes
  blancs/nulles/noirs supplémentaires par coup (omises si nulles) ; sans répartition par plateforme.
  Fichier antérieur à l'option → message « Règle de couleur indisponible », rien d'extrapolé.
- **Exercices (cours, lignes, anti-trash)** : coup refusé → la pièce ne bouge pas, case rouge,
  secousse, bulle (`raisonErreur` : piège de la fiche, sinon pièce en prise selon chess.js, sinon
  rappel du coup ; jamais d'évaluation inventée ; en pratique guidée, coup non révélé à la 1re
  erreur). Série « 🔥 Série : X » (réussites du premier coup). Fin de séance : bilan « X réussies,
  Y ratées » puis « 🎯 Revoir uniquement mes erreurs » (file des positions ratées, une ratée
  repasse en fin de file, jusqu'à validation de toutes).
- **Mes vraies erreurs** : à l'import (Mes parties), `positionARevoir` (games-core) tire de chaque
  partie la position de sortie des fiches (attendu : coups des fiches) ou de punition manquée
  (attendu : 1er coup de la punition) ; stockée dans `progression-v1.sorties` (moves/expected UCI,
  une par partie, ancien enregistrement complété) ; validée → `corrige` (sort de la liste) ;
  la position compte aussi en révision espacée si elle est dans l'arbre. Parties de l'échiquier
  Moteur exclues ; une punition manquée ne compte pas comme « sortie » au tableau de bord.
- **Lignes complètes** : `scripts/prolonge-lignes.mjs` (Stockfish profondeur 16, jusqu'au 30e
  demi-coup) → `data/prolongations.json` (par empreinte) → `entry.suite` ; affichée « 🤖 suite
  Stockfish » (cours, S'entraîner ; réglage Longueur). S'entraîner : temps par coup (trop lent =
  raté), bilan des temps, répétitions jusqu'à N fois d'affilée sans faute. À relancer après ajout
  ou modification de fiches.
- **Cours « les plus jouées d'abord »** : `scripts/frequences.mjs` → `data/frequences.json` (nombre
  de parties Élite où le coup qui définit la fiche a été joué) → `entry.freq` ; ordre par défaut
  quand le répertoire a des données, bascule « Ordre conseillé ». **Toutes les ouvertures depuis le
  2026-11-26** (291 fiches / 334 ont une fréquence ; données Élite rafraîchies le 27/11).
  Données figées : relancer `node scripts/frequences.mjs` pour les rafraîchir.
- **Ma routine du jour** (`routine-core.js`, carte en haut de l'Entraînement) : 6 blocs lun–sam
  (tactique anti-tunnel sur thèmes Lichess « Pièce en prise » / « Coup défensif » en alternance,
  Puzzle Rush, théorie lancée en ligne complète 5 s/coup, 1 partie rapide 10 min, analyse moteur
  coupé, Blitz 5 max), dimanche théorie seule ; cases cochées et suivi du soir (menaces ratées,
  Blitz joués, problèmes /10) dans `coach-echecs:routine-v1` ; historique 7 jours, série.
  **Tactique dans l'appli** (2026-11-16, `puzzles.js` / `puzzles-core.js`) : 10 problèmes de l'API
  publique Lichess `GET /api/puzzle/next?angle=<thème>&difficulty=easier` (anonyme, base CC0),
  joués sur l'échiquier de l'appli : dernier coup adverse rejoué, coup faux refusé (règle Lichess :
  tout mat accepté), « Voir la solution » ; réussi = sans erreur ni solution ; 10 faits → suivi du
  soir « problèmes /10 » rempli et bloc coché ; lien « ou sur Lichess » gardé (iframe impossible :
  X-Frame-Options). **Théorie progressive** (`planTheorie`, progress.js) : bouton « 📖 Apprendre :
  <prochaine leçon> » (répertoire le moins avancé) + révision des seules variantes déjà apprises
  (leçon suivie), sans chrono et fiche seule ; rythme Blitz (ligne complète, 5 s) seulement si
  toutes sont maîtrisées (≥ 80 %). **Même longueur partout (2026-11-17)** : la leçon, sa pratique
  guidée et la théorie de la routine (révision et rythme Blitz) n'utilisent que la ligne de la fiche ;
  la suite Stockfish (« Longueur : complète ») reste un choix de S'entraîner. Révision avant de jouer (option `apercu` de DrillRunner,
  `relire`) : la ligne défile coup par coup (flèches, coups écrits, plan), puis « À moi de jouer ».
  **📒 Mes variantes apprises** (bloc Théorie, repliable) : leçons suivies, la plus récente d'abord
  (ECO, nom, ouverture, date, coups de la fiche en notation française, maîtrise), « Revoir la
  leçon », « 📋 Copier la liste » (presse-papiers, pour les notes de l'utilisateur).
  Niveau des problèmes réglable (`NIVEAUX` : très facile ≈ 700–850 par défaut, facile ≈ 950–1250,
  moyen ≈ 1500 ; fourchettes observées sur l'API sans compte) dans `routine-v1.niveau`.
  **Routine pour chacun (2026-11-22)** : profil `routine-v1.profil` {temps 20/45/90, sites
  lichess/chesscom, cadences bullet/blitz/rapide}, demandé par 3 questions au premier lancement
  (« ⚙ Modifier » ensuite) ; sans profil mais avec un historique → `PROFIL_HISTORIQUE` (routine
  d'origine, 6 blocs, inchangée). `blocsDuJour(date, profil)` : 20 min = 5 problèmes + théorie ;
  ≥ 45 min = vitesse (Puzzle Rush si Chess.com, sinon Puzzle Storm Lichess), partie rapide + analyse
  si Rapide, parties courtes (3 ou 5 max) si Bullet/Blitz ; liens vers le 1er site choisi.
  Méthode convenue avec l'utilisateur (Lichess Blitz ~1040, Chess.com rapide ~750) : habitude
  « Son coup d'abord » contre la vision tunnel ; bilan prévu après 4 semaines (vers le 2026-12-14).
- **Bilan par variante (mes vraies parties)** : à l'import, chaque partie terminée est reliée à
  une fiche (`ficheJouee` : fiche choisie de ma couleur suivie le plus loin, ≥ 4 demi-coups ; en cas
  de sortie, la fiche attendue) → `progression-v1.parties` (une par partie) → `bilanFiches` : V/N/D,
  sorties, punitions ratées ; état « à revoir » (sortie, punition ratée, ou < 40 % des points sur 2+
  parties) / « solide » (2+ parties, ≥ 60 %, sans sortie). Affiché dans Apprendre (résumé, ligne par
  variante, ordre « ⚠ À revoir d'abord »).
  Sous chaque variante : « 🎮 Mes parties dans cette variante » (date, adversaire, résultat, coup où
  la partie quitte la fiche) et « ▶ Rejouer ma partie » (coups gardés, 120 demi-coups max, ouverts
  sur l'échiquier Moteur via `openGame` de TrainingPage).
  Dans la leçon (étape « Les coups ») : « 🎮 Comparer avec ma partie » (choix d'une de mes parties
  de la variante, bascule 📖 Théorie / 🎮 Ma partie sur le même échiquier, 1er écart entouré, ligne
  « Ma partie : X · théorie : Y » sous l'échiquier).
- **Simplification de l'Entraînement (2026-11-16)** : une seule porte d'entrée (routine du jour),
  « Séance du jour » supprimée ; réglages de S'entraîner / anti-trash repliés sous « Commencer » ;
  progression et autres modes repliés ; « Mes vraies erreurs » → « Positions de mes parties » ; « À
  revoir d'abord » → « Mes points faibles d'abord » ; fin de séance : « Refaire mes erreurs de la
  séance » ; une partie de la liste « Mes parties dans cette variante » ouvre la comparaison dans la
  leçon (plus de relecture sur la page Moteur depuis Apprendre).
- **Gestion du temps (2026-11-22)** : import Lichess avec `clocks=true` (centièmes, une entrée en
  trop pour le joueur tombé, ignorée), Chess.com et PGN collé par `[%clk]` + `TimeControl` ;
  `finTemps` ('moi'/'adversaire') d'après `status: outoftime`, `result: timeout` ou `Termination`.
  games-core : `tempsParCoup`, `analyseTemps` (moyenne par phase, 3 plus longues réflexions
  ≥ max(10 s, 8 % du temps initial), « coup simple » si perte Stockfish < 0,5, « perdue au temps
  avec l'avantage » si dernière éval ≥ +1), `bilanTempsParties`. Mes parties : résumé « ⏱ Mon
  temps sur ces N parties », badge « ⌛ au temps », section « ⏱ Mon temps » dans l'analyse ; « ♟ Voir » une
  longue réflexion : position avant le coup sur l'échiquier d'analyse (ramené à l'écran), temps passé et
  pendule avant le coup, « ▶ Analyser cette position sur l'échiquier » (Moteur, `openLine`).
  Routine : suivi du soir « Blitz perdus au temps » (`temps`, rempli à l'import s'il est vide) ;
  chrono des problèmes (`CHRONOS` 0/30/15 s, `routine-v1.chrono` ; temps écoulé = raté).
- **Se connecter avec Lichess (2026-11-22, `lichess-auth.js`)** : depuis fin 2026, l'export des
  parties Lichess répond 404 sans jeton. Connexion OAuth2 PKCE officielle (client_id `blitzrefute`,
  sans inscription ni secret, aucune permission demandée) : départ `connecter(retour)` (vérificateur
  dans `coach-echecs:lichess-oauth`, 15 min), retour `?code=&state=` traité au démarrage de main.js
  (`terminerConnexion` : POST /api/token, GET /api/account), jeton rangé dans `jeton-lichess` (secret,
  jamais exporté), pseudo + `lichessConnecte` dans `mes-parties`, adresse nettoyée → `#/parties`.
  Bandeau dans Mes parties (connecté / « Se déconnecter » = DELETE /api/token) et bouton dans ⚙.
- **Visite guidée (2026-11-22, `tour.js`)** : 6 étapes (routine, Apprendre, Répertoire, Mes parties,
  échiquier, ⚙), bulle fixée en bas, élément entouré (`.tour-cible`) et amené à l'écran, page changée
  par le hash. Lancée une fois après le PREMIER choix d'ouvertures (`coach-echecs:visite` =
  'a-faire' posé par choix.js, 'faite' à la fin ou « Passer ») ; les utilisateurs existants ne la
  voient pas ; « Revoir la visite guidée » dans ⚙.
- **Aide et contact (2026-11-22, `aide.js`)** : fenêtre `#dlg-aide` ouverte par ⚙ « ❓ Aide… » :
  8 questions fréquentes, contact, « 🐞 Signaler un problème » (message + diagnostic sans donnée
  personnelle : page, version, navigateur, écran, état du moteur) envoyé par `mailto:` si
  `config.json.supportEmail` existe (par défaut blitzrefute@gmail.com, boîte dédiée créée par
  l'utilisateur le 2026-11-23 ; variable de dépôt `SUPPORT_EMAIL` pour la changer), sinon copié.
- **Marques tierces (2026-11-23)** : Lichess / Chess.com cités seulement comme sources de données ou
  sites où jouer (jamais dans le nom, l'icône, le logo) ; aucune image de leurs marques. Mention
  « application indépendante, ni affiliée ni approuvée par Lichess ou Chess.com » en pied de page,
  sur l'accueil et dans la FAQ (9 questions). La page de contact de Lichess autorise l'usage
  commercial (« You are welcome to use Lichess for your activity, even commercial ») ; e-mail de
  confirmation envoyé par l'utilisateur (réponse à intégrer ici).
- **Finales essentielles (2026-11-23)** : `site/data/finales.js` (8 positions : escalier, R+D, R+T,
  opposition gagnante, carré, défense par l'opposition, Lucena, Philidor ; but mat / promotion /
  nulle, limite de coups, méthode écrite ; 3 gratuites) vérifiées par `scripts/verify-finales.mjs`
  (Stockfish profondeur 20 → `data/finales-verif.json`, `--check` en CI). `finales.js` (FinaleRunner,
  carte « ♚ 4. Finales essentielles » de l'Entraînement) : Stockfish joue l'adversaire (500 ms) ;
  après chaque coup, `finales-core.apresMonCoup` (seuils : gain ≥ +3 pour mat/promotion, ≥ −1,5
  pour nulle ; pat = raté) ; échec → coup conseillé ; indice = flèche ; progression
  `coach-echecs:finales-v1` (✔ réussie, ⭐ sans indice). Piège : Stockfish lite répond
  « bestmove (none) » sur R+D avec le roi noir en d5 (position remplacée ; le coup est annulé si
  le moteur ne répond pas).
- **Ma progression (2026-11-23, `#/progression`, `progression-page.js` / `progression-core.js`)** :
  page hors onglets (liens depuis l'Entraînement et Mes parties). Lichess : historique public
  `/api/user/{u}/rating-history` (sans jeton ; séries Blitz/Rapide/Bullet/Classique, évolution 30 et
  90 jours, record, courbe SVG sur 6 mois / 1 an / tout). Chess.com : `/pub/player/{u}/stats`
  (actuel, record, bilan) + courbe construite à partir des parties importées
  (`coach-echecs:classements-v1`, 600 max, rempli à chaque import). Routine sur 4 semaines (jours
  actifs, complets, moyennes problèmes / menaces / au temps, tendances) ; entraînement (variantes
  apprises, finales, positions corrigées).
- **Installation et sauvegardes (2026-11-23, `installation.js` / `installation-core.js`)** :
  état propre à l'appareil `coach-echecs:installation-v1` (jours de visite, premiereDonnee,
  derniereSauvegarde, refus ; jamais exporté, écrit seulement une fois des ouvertures choisies pour
  ne pas fausser la 1re visite). Bandeau en bas (jamais pendant la visite guidée ni sur une
  fenêtre ouverte), un seul à la fois : « 📲 Installe BlitzRefute » à partir du 2e jour de visite
  si non installée (téléphone, ou ordinateur avec invitation du navigateur), « Plus tard » = 14 j
  de calme, 3 refus max ; sinon « 💾 Pense à sauvegarder » (données depuis 7 j sans sauvegarde,
  puis tous les 30 j, 14 j sur iPhone non installé ; « Plus tard » = 7 j). Guide `#dlg-installer`
  (aussi ⚙ « 📲 Comment installer l'appli ») : étapes illustrées (icônes SVG dessinées) pour iPhone
  Safari, iPhone autre navigateur (copier l'adresse pour Safari), Android (bouton direct si
  `beforeinstallprompt`), ordinateur ; « Sauvegarder maintenant ». `navigator.storage.persist()`
  demandé si installée, après installation et à chaque sauvegarde. Fichier `blitzrefute-donnees-
  AAAA-MM-JJ.json` ; date de la dernière sauvegarde dans ⚙ Mes données.
- **iPhone : appli installée ≠ navigateur (2026-11-24, vécu par l'utilisateur)** : l'appli ajoutée à
  l'écran d'accueil a sa propre mémoire et démarre vide. Corrections : import sans filtre `accept`
  (le fichier téléchargé par Chrome était grisé) ; « 📋 Copier mes données » / « 📥 Coller des
  données » dans ⚙ Mes données (`copierDonnees` d'installation.js, zone de collage si le
  presse-papiers est refusé) ; guide iPhone avec encadré « Avant d'installer : emporte tes données »
  (si données, non installée) ; appli installée ouverte sans ouvertures choisies → bandeau
  « Tu utilisais BlitzRefute dans ton navigateur ? » (mémorisé en sessionStorage seulement, pour ne
  pas créer de clé `coach-echecs:*`). deploy.yml : second essai de deploy-pages après 30 s
  (« No artifacts named github-pages » deux fois le 2026-11-24).
- **Problèmes par thème (2026-11-23, `problemes-core.js`, carte « 🧩 5. » de l'Entraînement)** : 26
  thèmes Lichess (`angle` de /api/puzzle/next ; mix, pièce en prise et mat en 1 gratuits), joués
  avec PuzzleRunner (`onResultat`, `difficulty` fonction, `vus`). Classement propre à l'appli
  (`coach-echecs:problemes-v1` : départ 1200, Elo K=40 sur 20 problèmes puis 20, à partir de la
  difficulté publiée par Lichess ; jamais présenté comme un classement Lichess), difficulté demandée
  selon le classement (`difficultePour`), réussite par thème, thèmes faibles, historique par jour.
- **Partie contre Stockfish (2026-11-23, `partie-stockfish(-core).js`, carte « 🤖 6. »)** : 10
  niveaux — 1–6 « Skill Level » 0–12, 7–9 « UCI_LimitStrength + UCI_Elo » 1500/1900/2400 (échelle
  officielle Stockfish, PAS Lichess/Chess.com : ne jamais l'affirmer), 10 pleine force ; option
  `force` de `engine.analyze` (setoption seulement si changement, tout autre calcul repasse à pleine
  force). Couleur au choix/hasard, départ depuis la fin d'une fiche, reprendre, abandonner, fin de
  partie par chess.js, bilan par niveau (`coach-echecs:stockfish-v1`), analyse sur la page Moteur
  (`openSan` passé à TrainingPage). Niveaux 1–4 gratuits.
- **Synchronisation entre appareils (2026-11-23, `sync.js` / `sync-core.js`, Worker)** : code secret
  32 caractères (base32 Crockford, `coach-echecs:sync-cle`, secret jamais exporté) ; identifiant
  serveur = SHA-256(« blitzrefute-sync-id: » + code), contenu = « Mes données » chiffré AES-GCM
  (clé = SHA-256(« blitzrefute-sync-cle: » + code)), gzip si disponible. Worker : `/v1/sync/<id>`
  GET/PUT/DELETE sans code d'accès, Durable Object `SyncStore` (un par code, morceaux de 100 Ko,
  2 Mo max, version → 409 si périmée), limite `SYNC_PER_HOUR` par IP ; migration `v2` dans
  wrangler.toml. Client : état `coach-echecs:sync-v1` (version, empreinte, auto), décision au
  démarrage (rien/envoyer/recevoir/conflit), envoi au passage en arrière-plan, bandeau de conflit.
  **Active depuis le 2026-11-24** : Worker déployé sur le compte Cloudflare de l'utilisateur
  (`https://coach-echecs-api.blitzrefute.workers.dev`, sous-domaine `blitzrefute.workers.dev`) par
  deploy.yml avec les seuls secrets GitHub CLOUDFLARE_API_TOKEN (modèle « Modifier Cloudflare
  Workers », sans expiration, renouvelé une fois car affiché dans une capture) et
  CLOUDFLARE_ACCOUNT_ID ; ANTHROPIC_API_KEY / COACH_ACCESS_CODE absents → explications Claude
  désactivées (503), choix de l'utilisateur. Contrôle « Serveur en ligne » après publication.
- **Version anglaise (2026-11-23, `i18n.js` / `i18n-en.js`)** : `coach-echecs:langue` ('fr' par
  défaut ; bouton EN/FR dans l'en-tête, ⚙ « Langue / Language »). En anglais : traduction à
  l'affichage (MutationObserver sur les textes et placeholder/aria-label/title ; `EXACT` ≈ 640
  textes + `MOTIFS` regex ; `[data-no-i18n]` pour exclure), `window.confirm` traduit, `sanFr` rend
  la notation anglaise, `nomFr` le nom ECO anglais. **Site entièrement bilingue (2026-11-24)** :
  textes des 269 fiches dans `site/data/repertoires/en/<id>.js` (famille, nom, plan, structure,
  cases, echanger, conserver, punition/piege = texte ; notation anglaise), contrôlés par
  `node scripts/verifie-en.mjs` (à lancer après tout ajout de fiche : une fiche sans traduction
  reste affichée en français), joints par repertoire.mjs (champ `en`) et appliqués par
  `donnees-langue.js` (filtrerData, accueil, choix, games) ; titres des répertoires et groupes :
  bloc EN de meta.js ; finales : champ `en` ; modules JS : `const L = (fr, en) => …` partout
  (texte français identique en 1er argument : les tests vérifient le français) ; formats de date
  'en-GB'/'en-US'. En anglais, la page est masquée jusqu'à la traduction (classe `i18n-attente`,
  sécurité 2,5 s). Restent en français volontairement : diagnostic envoyé au support, en-têtes
  PGN, payload de l'API Claude, chapitres de vidéos. La langue ne compte pas comme
  « utilisateur existant » ; une partie vide et les caches non plus.
- **Brouillon d'analyse (2026-11-24, `variante-core.js`, page Moteur)** : depuis une position
  consultée (◀), un coup joué sur l'échiquier ouvre un brouillon (`state.variante`, viewPly = sa
  base) ; bouton « 🧪 Brouillon » pour partir de la position affichée, même actuelle. Les deux camps
  jouent ; Stockfish analyse chaque position (MultiPV, jeton `brouillon-<id>`), « Essayer <coup> » ;
  ⏮◀▶⏭ et flèches du clavier naviguent dans le brouillon ; « Annuler » retire un coup du brouillon ;
  « Quitter le brouillon » / toute navigation dans la partie / changement de la partie le ferment.
  Jamais enregistré (mémoire seulement) ; `Game` jamais modifié. La nulle/l'abandon sur la page
  Moteur ont été écartés par l'utilisateur (pas d'adversaire réel).
- **Statistiques de visite (2026-11-24, `stats.js`)** : Cloudflare Web Analytics (compte Cloudflare
  de l'utilisateur, sans cookies) ; jeton public `analyticsToken` + `analyticsHost` dans config.json
  (build.mjs, variables `ANALYTICS_TOKEN` / `ANALYTICS_HOST` ; à changer lors du passage à un nom de
  domaine). Script chargé seulement sur ce nom d'hôte, jamais en local, sous Playwright
  (`navigator.webdriver`) ni avec Do-Not-Track / GPC. FAQ « Où sont enregistrées mes données ? »
  mentionne le compteur. Tableau de bord : Cloudflare → Web Analytics.
  **Pages vues par page (2026-11-24)** : Cloudflare ne gère pas le routage par « # » → comptage par
  notre Worker : `suivrePages` (stats.js) envoie `POST /v1/vue {p}` (sendBeacon) à chaque page,
  mêmes conditions ; Worker : `Gate.compterVue` (compteur `vues:AAAA-MM-JJ` par page, limite
  `VUES_PER_HOUR` par IP effacée chaque heure, 90 jours gardés), `GET /v1/vues?jours=N` (totaux
  publics, CORS du site). Affichage : ⚙ Réglages → Avancé → « 📊 Visites par page ».
- **Révision espacée** : carte = position du répertoire où c'est à nous de jouer ; réussie 1 j, 3 j,
  puis × facilité ; ratée → 10 min. Maîtrise d'une fiche = 70 % positions révisées + 30 % exercices.
- **Rapport de partie** (sans IA) : erreurs classées par perte (≥ 0,5 / 1,2 / 3 pions), variantes
  Stockfish du coup joué et du meilleur coup, motifs détectés par chess.js (mat, fourchette,
  matériel, pièce en prise).
- **Hors connexion** : précache de dist/ (sauf WASM, données Élite) ; réseau d'abord pour la
  navigation, config et manifeste moteur ; jamais d'interception d'une autre origine ; mise à jour
  sur action de l'utilisateur (bandeau « Recharger »).
- **Worker Claude** : code d'accès (SHA-256, comparaison à temps constant), limites par IP et par
  jour, CORS limité au site, Durable Object pour les compteurs. Modèle par défaut configurable
  (variable `CLAUDE_MODEL`).


## 3. Grand public : choix des ouvertures, Élite


- `mon-repertoire.js` : `initChoix()` au démarrage, **avant toute écriture** : aucun choix + aucune
  clé `coach-echecs:*` → première visite → `#/accueil` (sauf lien direct vers une page) ; données
  existantes → Gambit Dame + Caro-Kann enregistrés (`auto: true`), rien ne change. Exporté par
  « Mes données ». Les pages filtrent `repertoire.json` (`filtrerData` : `entries`, `repertoires`,
  `choisis` = choix ; `tous` = toutes les fiches).
- Répertoire choisi sans fiche : onglet « bientôt » + carte « en préparation » (Répertoire), carte
  « bientôt » (Entraînement) ; si aucune ouverture choisie n'a de fiche, l'Entraînement le dit.
- Sorties de répertoire (`repertoireDeviation(game, entries, reps)`) : candidats = répertoires
  choisis de la couleur jouée (Blancs : 1er coup du répertoire ; Noirs : réponse prévue au 1er coup
  adverse) ; le répertoire suivi le plus loin l'emporte (ex. Gambit Dame et Londres après 1.d4).
- Élite : **toutes les ouvertures depuis le 2026-11-24** (`elite: true` partout dans meta.js).
  Format 3 de elite.json : une position peut appartenir à plusieurs ouvertures (index FEN → liste) ;
  ouverture d'une partie = la plus précise atteinte dans les 16 premiers demi-coups (racine la plus
  longue) ; règle de couleur pour les DEUX camps (`c` = bits 1 Blancs / 2 Noirs tenus par le top,
  colonnes [cw,cd,cb,kw,kd,kb]) ; `lookupElite(..., { camp, side })` avec la couleur du répertoire
  (fiche / arbre) ou de la partie (Moteur) ; fichiers v2 encore lus (un seul camp). maxBytes 3 Mo.
  Tests unitaires anciens restreints à gd + ck (`configurerRepertoires`). Après publication :
  collecte complète (`elite.yml`, mode complet) pour remplir les nouvelles ouvertures. Résultat de
  la 1re collecte complète (2026-11-24) : 13 153 parties (Lichess 5 863, Chess.com 5 947, tournois
  1 343), 2,7 Mo, `minPositionGames` relevé à 7 pour tenir sous 3 Mo ; peu de parties pour Grünfeld
  (6), Smith-Morra (51), Hollandaise (72), Dragon et Benoni (80) ; beaucoup pour Sicilienne (1 570),
  Londres (1 197), GD (1 181), Nimzo (947), Caro-Kann (865), Najdorf (843).
- **Ajouter des fiches à un répertoire** : écrire dans `site/data/repertoires/<id>.js` (même format
  que gd.js : id unique préfixé, `rep: '<id>'`, famille, nom, badge, ligne SAN anglaise, plan,
  structure, punition/piège `{ ligne avec « ? » sur le coup fautif, texte }`, cases, echanger,
  conserver, video), désigner une fiche gratuite dans `meta.js` (`gratuites`), puis
  `npm run verify:repertoire` (Stockfish profondeur 18, met à jour data/verification.json),
  `node scripts/repertoire.mjs`, `npm test`.


## 4. Formule Gratuit / Pro et décisions de vente


- Gratuit : Moteur, Mes parties (dont PGN collé), une variante de base par ouverture `FREE_FICHES`
  (tirée de `gratuites` dans repertoires/meta.js ; aujourd'hui gd-orthodoxe, ck-classique,
  ck-avance-short : fiche + leçon). Pro : autres fiches (lignes
  verrouillées, contenu flouté, aucune requête), anti-trash, S'entraîner / révision espacée, séance du
  jour, Mes vraies erreurs, autres modes, leçons Pro. Fenêtre `#dlg-pro` (`openPaywall`).
- Paiement : `config.json.paymentUrl` (variable `PAYMENT_URL` au build) ; vide → « Le paiement en
  ligne ouvre bientôt ». Aucune délivrance de licence après paiement pour l'instant.
- Code d'accès (admin) : seule son empreinte SHA-256 est dans le code (`CODE_HASHES`) ; drapeau
  `coach-echecs:pro` (jamais exporté par « Mes données »). Les tests e2e tournent en Pro
  (`pro.spec.mjs` couvre la formule gratuite).
- **Limites à dire à l'utilisateur** : protection purement côté navigateur (contenu dans le dépôt
  public et le JS, drapeau modifiable) ; GitHub Pages interdit un usage principalement commercial
  (SaaS) → avant de vendre : hébergement (ex. Cloudflare Pages), dépôt privé, vérification de
  licence côté serveur (Worker) + paiement (Stripe) ; conditions d'usage commercial des API
  Lichess / Chess.com et licences (Stockfish GPLv3 ; pièces « Celtic » MIT depuis le 2026-11-23, auparavant cburnett GPL) à vérifier.

- **Décisions de vente (2026-10-26)** : prix **29 € accès à vie** ; paiement **Lemon Squeezy**
  (revendeur officiel : TVA, factures, clés de licence) ; statut micro-entreprise **en cours de
  création** par l'utilisateur → tout est préparé en mode test, la vente n'ouvre qu'une fois le
  statut obtenu. Plan : 1. comptes Cloudflare + Lemon Squeezy (utilisateur) ; 2. hébergement
  Cloudflare Pages + dépôt privé ; 3. vrai verrou (contenu Pro servi par le Worker contre une clé de
  licence Lemon Squeezy validée) — branche `licences-pro` ; 4. pages légales ; 5. achat test.


## 5. Reste à faire / idées

- **Vidéos** : chaînes toutes renseignées (rapport oEmbed de la CI du 2026-10-23). 9 fiches sans
  vidéo (gd-g5, gd-fg4, gd-h5, gd-dd6, ck-avance-fd3, ck-avance-fe3, ck-dh5, ck-fd3, ck-df3) :
  aucune vidéo trouvée dans la vidéothèque Lichess ni par recherche web (lignes trop rares).
  Horodatages : 40 liens sur 95 ont un `&t=` tiré d'un chapitre publié ; les 21 vidéos à chapitres
  ont été exploitées (workflow « Chapitres des vidéos », 2026-10-24) ; les autres n'en publient pas
  → s'ouvrent au début, signalé dans le cours. Contenu à confirmer en regardant la vidéo :
  gd-marshall-gambit (« Marshall Gambit Madness » : Gambit Marshall du GD ou attaque Marshall de
  l'Espagnole ?).
- **À vérifier par l'utilisateur** : installation sur iPhone (icône, hors connexion après une
  visite), bouton d'installation sur Android.
- **Explications Claude** : inactives tant que ANTHROPIC_API_KEY et COACH_ACCESS_CODE ne sont pas
  ajoutés aux secrets GitHub (les secrets Cloudflare existent déjà) — payant à l'usage, décision de
  l'utilisateur ; l'explication gratuite fonctionne sans.
- Élite : le workflow planifié est désactivé par GitHub après 60 jours sans commit sur `main`.
- Plus de fiches (269 aujourd'hui) ; commentaires de coups rédigés et vérifiés pour les cours.
- **Vidéos des nouveaux répertoires (2026-11-24)** : 160 fiches de 27 répertoires complétées par
  recherche web (`scripts/ajout-videos-2026-11-24.mjs`, vidéos de présentation par ouverture + vidéos
  ciblées par famille), confirmées par oEmbed en CI (workflow « Chapitres » lancé sur la branche,
  `verify-videos.mjs --json` → `scripts/videos-confirmees-2026-11-24.json` : vrai titre et vraie
  chaîne, 0 morte) avant de passer `verifie: true`. Méthode à réutiliser : ajouter avec
  `chaine: null, verifie: false`, lancer le workflow sur la branche, reporter, puis publier.
  La vidéothèque Lichess est derrière une protection anti-robots (inaccessible d'ici).
  Restent sans vidéo ≈ 50 fiches (déviations, coups loufoques, Slave/systèmes sans c4 des Noirs,
  Indienne de la Dame, anti-siciliennes rares, Deux Cavaliers, Steinitz…).
- Branche `licences-pro` (vrai verrou) écrite AVANT le grand public : à adapter aux 16 répertoires
  (fiches gratuites de meta.js) au moment de la vente.
- Analyse : variantes d'analyse (`analysisBranches`)
  séparées de la partie réelle ; réclamation de nulle / abandon dans l'interface.
- Option multithread (coi-serviceworker) seulement après test réussi sur le site publié et Safari iOS.
- Projet futur séparé (nouveau dépôt) : boutique en ligne de créations faites main (crochet,
  pulls, attrape-rêves, sacs) — site vitrine + paiement Stripe, éventuellement Etsy en parallèle.

## 6. Détails conservés de l'ancien CLAUDE.md (marque, design, historique)

**Marque : BlitzRefute** (depuis le 2026-10-26) — « L'encyclopédie interactive et l'arme fatale pour
maîtriser tes ouvertures et détruire les pièges en Blitz. » Les clés localStorage gardent le préfixe
`coach-echecs:` (données des utilisateurs conservées).

Design détaillé :
- **Thème par défaut « Nuit néon »** choisi par l'utilisateur : fond `#0b0d1e`, surfaces
  `#15183a`, accent violet `#9d8cff`, police **Space Grotesk** (Google Fonts), échiquier lavande /
  indigo (`#c7caf0` / `#5c61b8`) avec halo, dernier coup turquoise. Autres thèmes : Sombre classique,
  Clair. 9 styles d'échiquier (Néon, Érable, Noyer, Marbre, Ardoise bleue, Sapin, Corail, Encre et
  papier, Classique) ; couleur principale personnalisable (contraste calculé). Maquettes d'origine :
  canvas Design « Coach Échecs — propositions de design » (claude.ai/artifact/FVadLdy7QBZ4Gj1ZvpcJDx).
- Couleurs = variables CSS sur `:root[data-theme]` et `:root[data-board]` ; flèches : vert = meilleur
  coup, orange = réponse, rouge = menace/coup fautif, bleu = statistique.
- **Téléphone d'abord** : aucun défilement horizontal (testé en Chromium et WebKit/iPhone). Pièges
  connus : Safari ne laisse pas un `<select>` rétrécir dans une grille (sur téléphone, menus en
  pleine largeur sous leur libellé) ; ne jamais recréer la case de recherche pendant la frappe
  (Safari perd la saisie) ; listes de suggestions courtes (≤ 12) ; tableaux larges → cartes.
- Textes : français, notation française (C, F, T, D, R), ton direct ; chiffres toujours sourcés
  (« fréquence observée, pas une évaluation »).

Historique de la règle de publication :
- **PUBLICATION (décision du 2026-11-24, remplace celle du 2026-11-23)** : un push sur `main` met le
  site en ligne (deploy.yml). L'utilisateur autorise désormais à **publier dès qu'un chantier est
  terminé**, à condition que `npm test` et tous les tests Playwright soient au vert : travailler sur
  la branche de travail, puis pousser sur `main` (avance rapide), vérifier une fois le résultat de
  deploy.yml et le dire à l'utilisateur. Rien de non testé ou d'à moitié fini sur `main`.
  Publications du 2026-11-24 : site bilingue 29 répertoires, brouillon d'analyse, vidéos,
  statistiques, corrections iPhone, serveur Cloudflare (synchro), pages vues, Élite toutes ouvertures. Le nom « BlitzRefute » changera quand l'utilisateur aura déposé son nom

## Déplacé de STATE.md le 2026-12-06 (1er–3 déc.)

- **1er–2 déc. — refonte** : thèmes Forêt (clair, défaut) / Vert nuit ; icônes au trait ; barre d'onglets en bas ;
  désencombrement (« Voir plus ») ; Accueil unique `#/maison` (4 boutons + panier → boutique) avec animation
  « échiquier » ; explorateur « Je découvre » (`#/decouvrir`) ; leçons ludiques (« À ton avis, quel coup ici ? »,
  étoiles, sons) ; style « grande feuille + boutons en relief » ; direction « Carnet tactique » (Fraunces, Instrument
  Sans, JetBrains Mono ; bloc « Mes ouvertures » retiré de l'Accueil).
- **2 déc. — nouveaux joueurs** : temps par jour libre (`routine-core.js`) ; visite guidée finie sur la 1re leçon ;
  carte « Ta prochaine étape » (`TrainingPage.prochaineEtape()`) ; écran « Bravo » après chaque leçon ; « Tes premiers
  pas » (5 pas, `demarrage-core.js`) ; pratique gratuite après les 3 leçons gratuites.
- **2 déc. soir — « tour en nouveau client »** (10 points faits) : leçons « théorie » d'abord (`ordreCours`) ;
  alternance des ouvertures (`premiereLecon`) ; visite guidée pour débutants ; « À retenir » allégé ; problème du jour
  tiré de mes ouvertures (`problemeDuJour`) ; ordinateur Facile / Moyen / Difficile (niveaux 1 / 3 / 4, `nomSimple`) ;
  nom anglais au clic ; Mes parties simplifié ; « Problèmes du jour » ; badge « Conseillé pour débuter » (`conseillesDebut`).
- **3 déc. — retours du test sur téléphone** : 1er choix = 1 ouverture Blancs + 1 Noirs (`choix.js`, `this.unique`) ;
  leçons « regarder, puis rejouer » à la 1re fois (`cours.js`, `this.passe`) ; **banque locale de problèmes**
  (`site/data/problemes/<thème>.json`, base Lichess CC0, workflow `problemes.yml`) : plus de panne Lichess.
- **3 déc. — niveaux réglables** (retour : « des exos super simples, d'autres super durs ») : problèmes du parcours
  débutant en 5 niveaux (Très facile → Très difficile, réglables avant et pendant la séance) ; mats en Facile / Moyen /
  Difficile (autres positions de départ, vérifiées par Stockfish, `verify-finales.mjs` clés `id:niveau`) ; clé
  `niveaux-v1` (`js/niveaux-core.js`) ; **mat Roi + Tour en bonus** (plus obligatoire, `FINALES_BONUS`).
- **3 déc. — parcours sans blocage** : une étape « problèmes » passe après 5 problèmes **terminés**, même avec erreur ou
  solution affichée (`parcours-core` compte `n` ; `ok` = du premier coup, pour info) ; messages adaptés (`parcours: true`).
- **3 déc. — leçons courtes + aide** (retour : « partie 4 pas claire, leçons trop longues ») : leçon simple sur un seul
  écran (`js/lecon-simple.js`, maquette https://claude.ai/artifact/8hdGHpcx4B1iEKVhfuNkSY) : on joue la ligne tout de
  suite, 3 choix par coup, l'appli joue l'adversaire, 1 phrase par coup, 2 erreurs → coup montré ; « Bravo » avec le
  piège à retenir ; la leçon détaillée (`cours.js`, 3 étapes) reste via « En savoir plus ». Aide « Bien démarrer »
  (7 questions + « Y aller », `aide.js`), bouton « ? » sur l'Accueil et dans Profil.
- **3 déc. — routine sur mesure** (maquette https://claude.ai/artifact/58BS8fLD2xnevfrsD5CpQy) : 2 questions de plus au
  1er lancement (objectif ; ce qui fait perdre) → blocs adaptés (`routine-core` `blocsSurMesure`, « ton besoin »,
  « Faite pour toi : … », bouton Continuer, blocs `piege` et `finale`) ; routine en haut de S'entraîner ; anciens profils
  inchangés. Visite guidée automatique remplacée par une bulle à la 1re visite de chaque page (`bulles-pages.js`, clé
  `bulles-v1`). Débutants : mots techniques soulignés + définition au toucher (`lexique.js`, textes vérifiés inchangés).
- **3 déc. — appli allégée** (maquette https://claude.ai/artifact/Dp19xwa7M9dvriTnzQCQmd) : leçon = bandeau d'une
  ligne puis échiquier + 3 choix visibles, texte en dessous, retour en haut à l'ouverture ; S'entraîner = routine
  compacte (cases à cocher, 1 seul « Continuer », détails et réglages repliés dans « Pourquoi ces exercices ? ») + 4
  tuiles fermées par défaut ; Apprendre = variantes par groupe (famille) repliable, 1 ligne par variante ; croix ✕ sur
  toutes les fenêtres (`croix.js`) ; Profil vide → carte « Tes progrès apparaîtront ici » ; pied de page sur 1 ligne.
- **3 déc. — liens, niveau, animations** (maquette https://claude.ai/artifact/HXzuLNeA6wPEDT2mU7wZYb) : liens visibles
  sous chaque exercice de la routine (`routine-core` `liensDe` : sites cochés, les deux si les deux ; routine d'origine
  = problèmes, Puzzle Rush, partie rapide sur Chess.com, Blitz sur Lichess) ; la cote du questionnaire règle aussi le
  parcours et les problèmes par thème (`problemes-core` `partirDe`) ; animations douces (`router.js` `animerEntree`,
  CSS « Animations douces » en fin d'app.css, bandeau « Bravo » de routine finie), coupées si moins d'animations demandé.
- **3 déc. — UX nouveau joueur, écran d'analyse** (maquettes https://claude.ai/artifact/Nn1eCbNy9UKMjDBhcAGfPK et
  https://claude.ai/artifact/Ce6oA9Tn4maWu1MB4QmPeB) : un seul repère en haut (Préparation / Prêt / Prêt · IA / Analyse
  indisponible · Relancer) ; **barre d'avantage** sous l'échiquier (`analysis.js` `barreAvantage`) ; conseil sur une
  ligne + « Je joue X » ; 4 boutons (Nouvelle, Annuler, Retourner, Outils) ; téléphone : saisie au clavier dans Outils,
  « Pourquoi ce coup ? » et « Coups joués » repliés, carte détaillée dans « Détail du calcul et statistiques » ;
  phrase d'accueil d'une ligne refermable (`aide-moteur-v1`) ; messages techniques simplifiés ; Apparence remontée
  dans les réglages.
- **3 déc. — Mes progrès** (Profil, maquette https://claude.ai/artifact/KDebM7WBQcb3bbChLFRKJ9) : « Ta semaine » + onglets
  Problèmes / Ouvertures / Parties / Vitesse / Régularité (courbe, record, palier, badges) ; `progres-core.js` /
  `progres.js`, journal `suivi-v1` (problèmes, leçons, parties, victoires) ; tous les problèmes (routine comprise)
  font bouger le classement de problèmes. Bugs corrigés : puce choisie invisible sur le thème vert (vidéos…),
  message rouge « Clé API YouTube refusée » remplacé par la recherche YouTube + explication simple.
- **3 déc. — STATE.md allégé** (ce fichier) ; ancien contenu dans `docs/STATE-historique.md`.


## 4 décembre 2026 (déplacé de STATE.md le 2026-12-06)

- **4 déc. — UX étape 3, verdict du coup** (maquette https://claude.ai/artifact/NuAVDj9YdkxSrHiraqvzTM) : sous l'ouverture,
  encadré « Bon coup / Imprécision / Erreur / Gaffe » + une phrase « qui prend l'avantage » + « Mieux : X »
  (`verdict-core.js`, seuils du bilan, évaluations Stockfish avant / après ; `state.coupJoue` dans main.js) ;
  nom d'ouverture sur une ligne (coupé, complet au toucher).
- **4 déc. — retours après le questionnaire** : Entraînement → routine en premier, parcours débutant dessous ; parcours
  réordonné (choix de l'utilisatrice) : **Tes ouvertures** d'abord (« Continuer » ouvre la 1re leçon), Mat en 1, Mats de
  base, Pièce en prise, Couloir, Fourchette, Clouage, Enfilade, Mat en 2 (une étape déjà commencée reste ouverte) ;
  barre d'avantage aussi contre l'ordinateur (calcul court à pleine force quand c'est ton tour) ; Accueil :
  « Parcourir les ouvertures » en 2e bouton avec « Joue un coup : l'appli te dit son nom ».
  Puis (retour) une SEULE entrée vers la 1re leçon : le parcours ; pas de « Continuer » quand le parcours est en
  haut ; pendant l'étape « Tes ouvertures », le bloc Théorie de la routine envoie vers « Je découvre ».
- **4 déc. — plus simple pour les nouveaux** : « Je découvre » → l'ordinateur joue les coups de l'adversaire (en
  suivant d'abord mes ouvertures ; case pour les choisir soi-même), mes coups d'ouverture en premier (« Ton
  ouverture ») ; séquences piège / punition (cours.js) : je ne joue que mon camp, l'adversaire joue seul ; leçon
  simple : encadré « Tu ne connais pas encore cette ouverture ? Regarde d'abord la leçon détaillée ».
- **4 déc. — audit + formule gratuite « par jour » + journée faite** : tour complet du questionnaire (7 profils FR/EN,
  2 560 routines calculées). Gratuit = limites PAR JOUR (`js/quota-core.js`, clé `quota-v1`) : 15 problèmes (tous les
  thèmes ouverts), 3 finales (les 8 ouvertes ; parcours débutant non compté), 3 séries de Réflexes anti-trash, Rush 3 ;
  sans limite : leçons des 3 variantes, rejouer de mémoire, partie contre l'ordinateur (niveaux 1–4). Message « tu as
  fait ta dose, reviens demain » (`openPaywall({ message })`). Routine du jour finie → carte « Ta journée est faite ✔ »
  (S'entraîner `journeeHtml`, Accueil) : Je découvre / problèmes / Rush / partie + « Rejouer » en petit ; pratique
  gratuite de secours étiquetée « ↺ Rejouer » au lieu de « Continuer ».
- **4 déc. — routine juste (chantier B)** : `routine-core` `blocsSurMesure` refait : total ≤ temps choisi (exact
  jusqu'à 60 min ; blocs sautés par ordre d'utilité si le temps manque), plafonds `DUREES` (problèmes 15, leçon 20 / 30
  tournoi, piège 8, mat 10), partie selon la cadence (`PARTIE` : Rapide 25, Blitz 10, Bullet 5, ordinateur 15 ;
  plusieurs parties + Analyse si beaucoup de temps), reliquat < 15 min à la leçon, sinon « temps libre » affiché ;
  « je perds au temps » → toujours un bloc Vitesse (hors ligne : Rush dans l'appli, coché à la fin).
- **4 déc. — une seule prochaine étape + petits réglages (chantiers C et E)** : `prochaineAction` = parcours
  débutant (s'il est proposé), sinon le prochain exercice de la routine du jour (`routineSuivante`, lancé par
  `lancerBlocRoutine` comme son bouton ›), sinon « journée faite » ; même chose sur l'Accueil, S'entraîner et
  l'écran « Bravo » ; liste « Tes premiers pas » plus affichée (code gardé pour les profils sans routine) ; la leçon
  de la routine = `premiereLecon`. Après le questionnaire, tout le monde arrive sur l'Accueil ; « apprendre les
  bases » + plus de 1400 → pas de parcours débutant. Audit du 4 déc. entièrement traité. Profil : elle l'adore, ne
  rien changer.
- **4 déc. — retour à l'Accueil** : exercice lancé par « Ta prochaine étape » de l'Accueil (problèmes, parcours, mats,
  Rush, partie, drills) → à la fin, retour à l'Accueil + petit message (`TrainingPage.retourAccueil`, drapeau
  `depuisAccueil` posé par `executerDemande({ type: 'continuer' })`, pas par le « Continuer » de S'entraîner).
