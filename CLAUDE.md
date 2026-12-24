# CLAUDE.md — BlitzRefute (ex-Coach Échecs) : règles stables du projet

À lire en premier. Ce fichier ne contient que les règles stables (stack, architecture, conventions,
commandes, comportement). **L'avancement, les tâches en cours, la prochaine étape, les choix récents et les
bugs connus sont dans `STATE.md`.** Ne pas recopier de code ici.

## Deux règles permanentes

1. **Au début d'une session ou après un `/clear`, lire toujours `STATE.md` avant de coder ou de proposer
   la suite.**
2. **À chaque nouvelle fonctionnalité, étape terminée ou nouveau projet, mettre à jour `STATE.md`**
   (avancement + suite prévue). Ici, ne garder qu'une courte mention vers `STATE.md`, sans détailler.
   `STATE.md` reste court (≈ 100 lignes) ; l'historique détaillé est dans `docs/STATE-historique.md` (à lire
   seulement si besoin).

## Chantier en cours (détail et prochaine étape : `STATE.md`)

Refonte du design (vert + crème, clair par défaut), puis désencombrement, explorateur « Je découvre », leçons plus
ludiques : détail, décisions et étape en cours dans `STATE.md`. Ton du site : « tu » partout
(pages légales exceptées). **Tout existe toujours en français ET en anglais.**

## Le projet en deux lignes

Application web d'entraînement aux ouvertures d'échecs (marque **BlitzRefute**), en français et en anglais,
grand public (club / Blitz ≈ 1000–1400 Elo), utilisable sur téléphone (installable, hors connexion) et sur
ordinateur. Site : **https://blitzrefute.com** (Cloudflare, Worker de fichiers statiques `site-cf/`) ; l'ancienne adresse github.io ne sert plus qu'une page de déménagement (`site-demenagement/`) — dépôt
github.com/miguelcerqueira1-cmyk/-coach-echecs (`main` = en ligne ; `donnees-elite` = données gérées par un
workflow). Les clés localStorage gardent le préfixe `coach-echecs:`.

## Principes non négociables

1. **Stockfish calcule, chess.js valide, Claude explique.** Aucune évaluation, variante, mat, statistique ou
   pourcentage ne vient d'un modèle de langage. Rien d'inventé : vidéos, comptes de joueurs, lignes
   tactiques, noms d'ouverture → toujours issus d'une source vérifiable ; si une donnée manque, l'afficher
   comme absente.
2. **Secrets** : la clé API Anthropic n'existe que dans les secrets du Worker Cloudflare (jamais dans le
   dépôt, le HTML ou le bundle). Jeton Lichess, code d'accès, clé YouTube, code de synchro restent sur
   l'appareil et ne sont jamais exportés. Ne jamais demander un secret en clair dans la conversation.
3. **Continuité de la partie** : le modèle `Game` est la source de vérité ; tout résultat moteur ou Claude
   obsolète (jeton `{gameId, branchId, revision, ply}` périmé) est ignoré.
4. Toute ligne tactique (punition, piège) est **vérifiée par Stockfish** (profondeur 18) avant publication.

## Stack technique

- Site **statique** (GitHub Pages), modules ES natifs, **aucun bundler** ; `scripts/build.mjs` produit `dist/`.
- **Stockfish 18 lite monothread** (paquet `stockfish`, WASM) dans un Web Worker ; **chess.js** pour les règles.
  Copiés dans `site/vendor/` et `site/engine/` par `npm ci` (postinstall).
- Appli installable (PWA : `sw.js`, `manifest.webmanifest`).
- **Cloudflare Worker** (`worker/`) : API Claude (désactivée sans clé), relais Opening Explorer, synchro
  chiffrée entre appareils, compteur de pages vues ; Durable Objects.
- Données : base ECO CC0 (lichess-org/chess-openings), API publiques Lichess / Chess.com, données « Élite »
  collectées par `.github/workflows/elite.yml`.
- Tests : `node:test` (unitaires) et **Playwright** avec vrai Stockfish (e2e) ; CI `deploy.yml` : vérification
  (revérification Stockfish seulement si les fiches changent) → Worker → Cloudflare + page de déménagement → contrôle
  du site publié ; e2e complets en CI seulement sur pull request / lancement manuel (dépôt privé : 2 000 min/mois).

## Architecture des dossiers

```
site/                         Site statique (GitHub Pages), modules ES, aucun bundler
  index.html                  Coquille + dialogues ; petit script de tête qui applique l'apparence avant affichage
  css/app.css                 Thèmes (variables CSS), styles d'échiquier, toutes les pages
  sw.js, manifest.webmanifest, icons/   Appli installable / hors connexion (sw.js complété par build.mjs)
  js/main.js        Contrôleur page Moteur : cycle coup → calcul → conseil → explication,
                              réglages, routeur, ouverture de lignes/parties, suite automatique, bilan, export/import
  js/game.js                  Modèle de partie (rejeu, fins de partie FIDE, PGN/FEN tolérants, jetons)
  js/engine.js                Client UCI Stockfish (Web Worker, une tâche à la fois, annulation, chien de garde)
  js/analysis.js              Conseils : validation des variantes, scores, notation française (sanFr)
  js/board.js                 Échiquier DOM (clic/glisser, flèches SVG, promotion, setHint) ; option `expliquer` :
                              coup refusé expliqué (js/interdit-core.js)
  js/coach.js                 Client API Claude (Worker) + vérification des coups cités
  js/explain-free.js          Explication gratuite sans IA (faits chess.js + calculs Stockfish)
  js/hints.js                 Indices progressifs (mode « Indice d'abord »)
  js/optimal.js               Panneau « Coup optimal »
  js/lichess.js               Cloud Eval, Opening Explorer (niveau/maîtres), file série, pause 429,
                              cache mémoire + PersistCache (localStorage, 12 h)
  js/repertoire-page.js Apprendre : #/repertoire = cartes des ouvertures, #/repertoire/o/<id> = page d’une ouverture (variantes groupées par famille, repliées ; recherche, classement, arbre, vidéos, export)
  js/repertoire-pgn.js        Export PGN (variantes, $2, commentaires)
  js/lines.js                 Lecture des lignes, index ECO, empreintes de fiche
  js/ouverture.js / ouverture-core.js  Ouverture reconnue coup par coup (local) ; data/ouvertures.json GÉNÉRÉ
  js/youtube.js               Recherche YouTube Data v3 (clé perso facultative, cache 7 j)
  js/elite.js                 Données Élite : chargement (blitzrefute.com/data → copie locale), lecture par FEN
  js/joueurs.js, joueurs-ui.js  Recherche par nom de joueur (index joueurs.json) et affichage en cartes
  js/training.js             Page Entraînement : accueil, cours, modules, tableau de progression, anciens modes
  js/training-core.js         Arbre du répertoire, tirage pondéré, verdicts, révision espacée (SM-2 simplifié)
  js/drills.js / drills-core.js  Modules Lignes (+ mode guidé) et Anti-trash ; seuilAutreCoup
  js/prof.js                  « Miguel », le petit prof (dessin SVG, 10 expressions, petits mouvements) : bulle au-dessus de l'échiquier
  js/miguel-core.js           Miguel adversaire : 6 versions (niveaux Stockfish 0 à 10), déblocage quand la précédente est « tenue », pièces données, phrases
  js/amis-core.js             Amis en personnages (adversaires au visage d'amis, avec leur accord) : Dimitry (Gambit dame / Sicilienne,
                              niveau 0), Vincent (ses vrais coups, niveau 3) ; dessin = prof.js option `perso` ; rangée « Tes amis » de « Contre Miguel » (prefs sfAmi)
                              js/amis-livres.js GÉNÉRÉ (scripts/amis-livre.mjs : ses vrais coups d'ouverture, comptes seulement,
                              depuis ses parties publiques Chess.com récupérées par .github/workflows/amis.yml + scripts/amis-chesscom.mjs)
  js/ton-core.js              Ton positif : phrases encourageantes variées, indice vrai (chess.js), séries de bons coups
  js/lecon-simple.js          Leçon simple (par défaut) : 1re fois « Regarde » (démonstration, lecture auto), puis 3 choix par coup, 1 phrase par coup
  js/cours.js / lesson-core.js   Leçon détaillée (« En savoir plus ») : étapes, nomFr (noms ECO), commentaires factuels, ordre du cours
  js/progress.js              Progression (lignes, drills, jours, sorties, cours), maîtrise, tableau de bord
  js/quota-core.js            Formule gratuite : limites PAR JOUR (15 problèmes, 3 finales, 3 séries de Réflexes, 3 Puzzle Rush) ; écran « journée faite » dans training.js
  js/verdict-core.js          Verdict du dernier coup (Moteur) : bon coup / imprécision / erreur, qui prend l'avantage
  js/coup-partie-core.js      Partie contre l'ordinateur : verdict + pourquoi de chacun de mes coups, bilan de fin
  js/progres-core.js / progres.js  « Mes progrès » du Profil : bilan de la semaine, courbes par catégorie, paliers, badges
  js/games.js / games-core.js Mes parties : formats, sortie de répertoire, analyse, bilan, rapport détaillé
  js/teste.js / teste-core.js « Teste ton ouverture » (adversaire = coups de ton niveau dans tes leçons, erreur expliquée)
  js/ajouts.js / ajouts-core.js  « Ajouter à ma routine » (même bouton partout) → groupe « Ajouté par toi » de l'Accueil
  js/puzzle-rush.js / puzzle-rush-core.js  Puzzle Rush (S'entraîner) : 3 min / 5 min / Survie, de plus en plus dur, 3 erreurs ;
                              data/problemes-rush.json GÉNÉRÉ (scripts/problemes-rush.mjs, depuis les banques Lichess CC0)
  js/probleme-jour-core.js    Problème du jour (onglet Problèmes) : même problème pour tous, Miguel annonce le thème ;
                              data/problemes-jour.json GÉNÉRÉ (scripts/problemes-jour.mjs) ; « Analyser » → événement ouvrir-position
  js/voix.js                  Miguel lit sa bulle (speechSynthesis) : haut-parleur + réglage voixMiguel
  js/preuve-core.js           « Ta théorie dans tes vraies parties » (Mes parties) : pièges évités, sortie de théorie, trous
  js/licence.js / repertoire-data.js  Verrou Pro : clé de licence, jeton ; répertoire public + contenu Pro du Worker (fusion)
  js/storage.js               localStorage (partie, réglages, secrets locaux)
  js/theme.js                 Thèmes / styles d'échiquier / couleur principale
  js/transfer.js              Export/import des données (sans secrets)
  js/pwa.js                   Service worker, bandeau de mise à jour
  js/installation.js / installation-core.js  Guide d'installation, rappels de sauvegarde, stockage persistant
  js/router.js                Navigation par hash ; animerEntree (animation d'arrivée des pages et zones)
  js/croix.js                 Croix ✕ ajoutée à toutes les fenêtres (dialog), même ouvertes plus tard ; retour Android = fermer
  js/barre-jeu.js             Barre d'onglets du bas cachée sur téléphone quand un échiquier jouable est affiché (html.en-jeu)
  data/repertoires/meta.js    Les 35 répertoires (id, titre, couleur, groupe, racine SAN, gratuites, elite) ; groupe
                              `surprise` = 6 « Ouvertures surprises » (rangée à part d'Apprendre, jamais dans `choisis`)
  data/repertoires/<id>.js    **Fiches d'un répertoire** (à éditer : `export default [ …fiches ]`)
  data/repertoire.js          Agrège (REPERTOIRES, GROUPES, BADGES, LIGNES) + conventions des fiches ;
                              repertoire.json, elite.json, joueurs.json GÉNÉRÉS
  js/mon-repertoire.js        Ouvertures choisies (`coach-echecs:mon-repertoire`), filtrerData
  js/choix.js                 Choix des ouvertures (1er lancement : niveau, objectif, ouvertures → 1re leçon tout de suite)
  js/questions-core.js / questions.js  Questions posées plus tard, une à la fois (temps, besoins, lieu de jeu)
  js/maison.js                Accueil unique (#/maison ; #/accueil y renvoie) : fond vert, logo + slogan + panier (boutique =
                              fenêtre Pro), « Que veux-tu faire ? », 4 boutons ; js/transitions.js (animation « échiquier »)
  js/rangs.js / rangs-core.js  Rangs du Pion au Roi (6 pièces × 3 marches, points XP de succes-core) : carte Accueil, échelle Profil, écran « Tu passes … »
  js/drapeau.js / drapeau-core.js  « Avant le drapeau » (S'entraîner, Contre la montre) : gagner avant la chute de la pendule ;
                              data/drapeau.json GÉNÉRÉ (scripts/drapeau-positions.mjs, Stockfish)
  js/erreurs.js / erreurs-core.js  « Corrige tes erreurs » (Problèmes) : moments de mes parties analysées → exercices, quota `erreurs`
  js/revanche.js / revanche-core.js  « Ta revanche » (Problèmes, méthode Woodpecker) : ratés rejoués en tours chronométrés, bulle 1re fois
  js/mondes.js / mondes-core.js  « Apprendre à jouer » (#/regles) : 5 mondes pour qui ne connaît pas les règles (marche du pion,
                              cours + exercices chess.js, étoiles, révisions conseillées, examen + épreuve par monde : pions, mat dame, 12 coups sans rien donner, bon début, mat de l'escalier) ;
                              js/mondes-mats.js GÉNÉRÉ (scripts/mondes-mats.mjs : mats en 1, banque Lichess CC0)
  js/notation-core.js         Coup écrit en mots pour les débutants : avecMots('Qe7') = « De7 (la dame va en e7) »
  js/seul.js                  « Entraîne-toi en solo » (#/seul, Accueil) : les deux camps, nom ouverture + variante, 3 coups Stockfish
  js/decouvrir.js / decouvrir-core.js  Explorateur « Je découvre » (#/decouvrir) : coups expliqués (Pourquoi) + noms ECO
  js/legendes.js / legendes-core.js  « Parties légendaires » (#/legendes, Apprendre → Nouveau) : devine le coup du champion (3 choix) ;
                              data/legendes.json GÉNÉRÉ (scripts/legendes.mjs : 30 parties de data/legendes/parties.pgn, tirées des
                              études Lichess des championnats du monde ; moments et autres choix = Stockfish profondeur 18)
  js/maitre.js / maitre-core.js  « Pense comme un maître » (#/maitre, Apprendre → Nouveau) : séries de 5 positions, 3 plans ;
                              thèmes reconnus par chess.js (maitre-core), data/maitre.json GÉNÉRÉ (scripts/maitre.mjs : 40 positions
                              de data/maitre/positions.json ; coup du maître ≤ 0,4 pion du meilleur, mauvais plans ≥ 1 pion de moins, prof. 18)
  js/blitz.js / blitz-core.js  « Gagner en Blitz » (#/blitz, Apprendre → Nouveau) : 5 leçons + exercices chronométrés (je réfléchis /
                              je joue vite / coup sûr) ; data/blitz.json GÉNÉRÉ (scripts/blitz.mjs, mêmes parties que les légendes, prof. 18)
  js/icones.js                Icônes au trait (SVG) : remplace à l'affichage les émojis des textes (émoji gardé, masqué)
  fonts/                      Fraunces (titres) + Instrument Sans (interface) + JetBrains Mono (coups, chiffres), woff2 locaux, OFL
  js/demarrage-core.js        « Tes premiers pas » (5 pas des nouveaux joueurs) ; écran « Bravo » de fin de leçon dans training.js
  js/bulles-pages.js          Bulle à la 1re visite de chaque page (nouveaux joueurs) ; js/lexique.js : mots simples (débutants)
  js/prefs-core.js            Niveau 0–4 du questionnaire (0–400 … 1200–1500+) et objectif ; règles d'affichage (PGN/FEN/ECO,
                              chiffres, longueur des variantes) : <html data-tech="off"> masque [data-tech] sous 1200
  js/titre-mots-core.js       Sous 800 : titres des leçons et familles écrits en mots (doublons : coup d'avant), via prefs-core
  js/routine-core.js          Ma routine du jour ; routine sur mesure (objectif + ce qui fait perdre → blocs) ; « Monde N sans faute » en tête après les 5 mondes
  js/conseiller-core.js       Conseiller « Je ne sais pas quoi jouer » (3 réponses → 1 ouverture par situation)
  js/parcours-core.js         Parcours débutant : proposé ou non (questionnaire), niveau des explications
  js/parcours.js / debutant-core.js  Parcours débutant (#/parcours, 21 déc.) : 9 étapes × 3 temps (l'idée avec Miguel, 5 problèmes,
                              match contre Miguel différent par étape — js/match-parcours-core.js : menaces, plan, vraie position —,
                              bilan étoiles + 2 moments) ;
                              data/parcours-problemes.json GÉNÉRÉ (scripts/parcours-problemes.mjs, banques Lichess CC0)
  js/testeur.js               Page cachée « Testeur » (#/testeur, aucun lien) : efface la progression (secrets et Pro gardés)
                              et place directement dans un monde, une étape du parcours, un joueur confirmé, Miguel débloqué ; jamais Pro
  js/objectif-core.js, js/rappels-core.js / rappels.js  Objectif de cote et rappel quotidien (Ma progression ; sw.js : periodicsync)
  js/defi.js / defi-core.js, js/partage.js  Défi partagé par lien (#/defi/<fiche>/<p|g>), partage ; aide.js : « Bien démarrer » (événement `ouvrir-aide`), FAQ, avis
  pieces/                     SVG « Celtic » (Maurizio Monge, MIT, LICENSE.txt) ; vendor/ et engine/ GÉNÉRÉS (postinstall)
worker/src/                   Cloudflare Worker (API Claude, relais explorer, licences Pro) : index.js, prompt.js, licences.js,
                              pro-content.json GÉNÉRÉ (scripts/pro-content.mjs ; build : FULL_CONTENT=1 = répertoire complet)
scripts/                      audit-niveaux.mjs (captures par niveau pour .claude/skills/audit-niveaux), vendor, build (→ dist/), pages-publiques (débranché, voir STATE.md), serve, icons, repertoire (ECO + noms par coup → JSON),
                              verify-repertoire (+ uci-node, Stockfish Node), probe-line,
                              outils-fiches/ (trous Élite, contrôle des coups, punitions, écriture FR + EN),
                              elite.mjs / elite-core.mjs / elite-suivis.mjs (collecte Élite), verify-videos
data/chess-openings/          Base ECO CC0 (lichess-org/chess-openings)
data/verification.json        Résultats Stockfish (profondeur 18) par empreinte de fiche
tests/unit/ (38 fichiers)     node:test — npm test
tests/e2e/                    Playwright, vrai Stockfish : app, lichess, elite, games, training, pwa, pro, grand-public
.github/workflows/deploy.yml  vérification → tests e2e (image Playwright) → Worker → Pages → contrôle du site publié
.github/workflows/elite.yml   collecte Élite (2 fois par jour, complète le lundi) → branche donnees-elite → relance deploy.yml
site/data/pourquoi/<rep>.json  « 💡 Pourquoi ce coup ? » d'un répertoire ({ cleCoup: [fr, en] })
site/data/problemes/<thème>.json  Banque locale de problèmes (base Lichess CC0) : problemes.yml + scripts/problemes-locaux.mjs
site/data/repertoires/en/<id>.js  Textes anglais des fiches (mêmes ids)
```

## Conventions de code et de contenu

- **Langue** : textes en français d'abord, notation française (C, F, T, D, R), ton direct, chiffres toujours
  sourcés (« fréquence observée, pas une évaluation »). Anglais : `const L = (fr, en) => …` dans les modules
  (le français en 1er argument : les tests vérifient le français) ; textes des fiches dans
  `site/data/repertoires/en/<id>.js` (contrôle `node scripts/verifie-en.mjs`).
- **Design** : variables CSS sur `:root[data-theme]` / `:root[data-board]`. **Refonte appliquée (maquette validée
  https://claude.ai/artifact/9fMa2qdcZcyPx5aojHQYKv)** — thèmes `foret` (défaut) et `nuit` (vert nuit), anciens thèmes
  `neon` / `sombre` / `clair` au choix ; `reglages:v1.design = 2` (sinon passage unique au thème Forêt) ; **clair par défaut**, fond crème
  `#F5F1E8`, **vert forêt `#1B4332` seule couleur d'action** (tout en vert, pas d'orange), sauge clair `#E3EADF` pour le
  secondaire, texte `#1F2A24` / `#5E6B63`, bordures `#E4DED2` ; échiquier par défaut crème `#EFEBDD` / vert `#7A9A6C` ;
  direction « **Carnet tactique** » (2026-12) : titres **Fraunces**, interface **Instrument Sans**, coups / chiffres / chronos
  **JetBrains Mono** (tabular-nums) ; blocs en fiches de carnet (repère de couleur sur le bord gauche, angles asymétriques
  4 px à gauche) ; style « **grande feuille + boutons en relief** »
  (2026-12) : boutons d'ACTION en relief (socle `--vert-ombre` qui s'écrase à l'appui), **aucune bordure grise** (blocs
  doux : fond plein, grands arrondis, ombre légère), écrans principaux (Accueil, leçons, exercices, Je découvre) en bande
  verte en haut + grande feuille crème arrondie qui monte du bas (téléphone) ; pages de consultation sur fond crème ; **icônes au trait (SVG locales), jamais d'émojis** dans
  l'interface ; **barre d'onglets en bas sur téléphone** (Accueil · Apprendre · S'entraîner · Mes parties · Profil) ;
  Accueil unique très simple (fond vert forêt, sans bloc « Mes ouvertures », 4 boutons empilés : Commencer · Parcourir
  les ouvertures · Entraîne-toi en solo · Jouer contre l'ordinateur ; le problème du jour est seulement dans S'entraîner → Problèmes ; panier en haut à droite → boutique) ; **mode sombre en
  option** (« vert nuit »). Dans le code, on peut garder des émojis dans les textes : js/icones.js les dessine (ajouter
  tout nouvel émoji à `EMOJIS`). À éviter (« fait appli IA ») : néon violet, dégradés, émojis partout, cartes
  identiques empilées, trop de texte affiché. Principe : peu d'informations à l'écran, le détail apparaît au clic.
  Flèches : vert = meilleur coup, orange = réponse, rouge = menace / coup fautif, bleu = statistique.
- **Téléphone d'abord** : aucun défilement horizontal (Chromium et WebKit/iPhone). Pièges Safari : un `<select>`
  ne rétrécit pas dans une grille (menus en pleine largeur) ; ne jamais recréer une case de recherche pendant
  la frappe ; listes de suggestions ≤ 12 ; tableaux larges → cartes.
- **Fiches de répertoire** (`site/data/repertoires/<id>.js`) : id unique préfixé (`repertoire.mjs` refuse les
  doublons), `rep`, famille, nom, badge (`theorie` / `piege` / `loufoque`), ligne SAN anglaise, plan, structure,
  punition / piège `{ ligne avec « ? » sur le coup fautif, texte, minCp? }`, cases, echanger, conserver, video.
  Seuils : punition ≥ +1,5 (ou `minCp`), piège ≤ −1,5, à profondeur 18. Une fiche peut commencer avant la
  racine du répertoire.
- **Après tout ajout / modification de fiche** : `npm run verify:repertoire`, `node scripts/repertoire.mjs`,
  `node scripts/verifie-en.mjs`, `node scripts/prolonge-lignes.mjs`, `node scripts/frequences.mjs`,
  `node scripts/ouvertures-site.mjs` (ouverture reconnue en direct ; contrôlé en CI), puis les « Pourquoi » du répertoire.
- **« 💡 Pourquoi ce coup ? »** : `node scripts/pourquoi-faits.mjs <rep>` (faits chess.js + Stockfish), une
  phrase courte FR + EN par coup, sans aucun chiffre, chaque affirmation vérifiée sur la position ;
  « Stockfish préférait X » seulement si X est le meilleur coup calculé ; contrôle
  `node scripts/verifie-pourquoi.mjs` (en CI).
- **Vidéos** : seulement des vidéos trouvées telles quelles, jamais d'identifiant deviné ; `verifie: true`
  seulement après contrôle oEmbed (en CI) ; `&t=` seulement si l'auteur a publié ce chapitre.
- Marques tierces : Lichess / Chess.com cités seulement comme sources ou sites où jouer (jamais dans le nom,
  l'icône ou le logo).

## Stockage local (clés `coach-echecs:*`)

`partie:v1`, `partie-precedente:v1`, `reglages:v1` (dont theme/board/accent, eliteCamp), `entrainement`,
`revision-v1`, `revision-jour-v1` (révisions du jour, plafond 10), `progression-v1`, `mes-parties`, `analyses-v1`, `videos-perso`, `lichess-cache-v1`,
`youtube-v1`, `rush-v1`, `xp-v1`, `depart-v1`, `pro` (formule, propre à l'appareil), `installation-v1` (propre à l'appareil), `problemes-v1`, `stockfish-v1`, `langue`, `sync-v1` (propre à l'appareil), `mon-repertoire` (ouvertures choisies), `parcours-v1` (parcours débutant proposé) ; `debutant-v1` (nouveau parcours débutant : idées vues, problèmes faits, matchs, `js/debutant-core.js`), `objectif-v1` (objectif de cote), `rappels-v1` (rappel quotidien, propre à l'appareil) ; `demarrage-v1` (« Tes premiers pas » des nouveaux joueurs) ; `niveaux-v1` (niveau choisi des problèmes du parcours et des mats, `js/niveaux-core.js`) ; `bulles-v1` (bulles de 1re visite des pages) ; `suivi-v1` (journal de « Mes progrès ») ; `aide-moteur-v1` (phrase d'accueil de l'analyse refermée) ; `quota-v1` (limites par jour de la formule gratuite, `js/quota-core.js`) ; `milieu-v1` (« Milieu de partie : jouer le plan », `js/milieu-core.js`) ; `choix-brouillon-v1` (questionnaire de départ en cours) ; `questions-v1` (questions posées après le départ : temps, besoins, lieu de jeu, `js/questions-core.js`) ; `parties-collees-v1` (parties PGN collées, Mes parties) ; `apprendre-v1` (onglet Leçons / Pièges / Variantes de la page d'une ouverture) ; `appareil` (identifiant pour les 3 appareils d'une licence, propre à l'appareil) ; `essai-v1` (essai Pro de 7 jours, propre à l'appareil, `js/essai-core.js`) ; `prefs-v1` (niveau 0–4, objectif, détails techniques, `js/prefs-core.js`) ; `ajouts-v1` (« Ajouté par toi » : ajouts à la routine, `js/ajouts-core.js`) ; `rang-v1` (dernière marche de rang vue, écran « Tu passes … », `js/rangs-core.js`) ; `revanche-v1` (« Ta revanche » : problèmes ratés, série en cours, tours, bulle lue) ; `puzzle-rush-v1` (records et dernières parties du Puzzle Rush) ; `probleme-jour-v1` (Problème du jour : fait / réussi aujourd'hui) ; `drapeau-v1` (« Avant le drapeau » : records, positions ratées) ; `erreurs-v1` (« Corrige tes erreurs » : exercices tirés de mes parties, faits, parties notées) ; `miguel-v1` (versions de Miguel tenues + pièces données des dernières parties, `js/miguel-core.js`) ; `legendes-v1` (« Parties légendaires » : étoiles et meilleur score par partie) ; `maitre-v1` (« Pense comme un maître » : positions faites / réussies) ; `blitz-v1` (« Gagner en Blitz » : meilleur score et essais par leçon) ; `3d-cache-v1` (moments 3D déjà mis en cache sur l'appli installée, propre à l'appareil) ; `mondes-v1` (« Apprendre à jouer » : parcours actif, arrivée vue, rangée du pion vue, cours, étoiles, révisions, examens, mondes réussis sans faute dans la routine) ; **secrets** (jamais exportés) : `licence` (clé + jeton Pro), `jeton-lichess`, `code-acces`, `cle-youtube`, `sync-cle`.
Ajouter ici toute nouvelle clé ; un secret n'est jamais exporté par « Mes données ».

## Commandes utiles

```
npm ci                         # dépendances + copie chess.js / Stockfish dans site/
npm test                       # tests unitaires (≈ 192)
npm run build                  # dist/ (COACH_API_URL=... pour l'API Claude)
node scripts/serve.mjs 4180 dist /coach-echecs/            # serveur local (port libre)
FULL_CONTENT=1 npm run build && BASE_URL=http://localhost:4180/coach-echecs/ npx playwright test   # e2e (répertoire complet) (≈ 116), WITH_WEBKIT=1 en CI
npm run verify:repertoire      # après modification d'une fiche (recalcule data/verification.json)
node scripts/verify-repertoire.mjs --check
cd worker && npm ci && npm test
node scripts/elite.mjs --fixture tests/fixtures/elite --top 2 --now 2026-10-22T12:00:00Z --out /tmp/elite.json
gh workflow run elite.yml -R miguelcerqueira1-cmyk/-coach-echecs --ref main -f mode=complet
```

## Règles de comportement (pour Claude)

- Toujours lancer `npm test` **et** tous les tests Playwright avant de pousser (la CI ne les refait plus sur `main`).
- **Publication** : un push sur `main` met le site en ligne. Publier dès qu'un chantier est terminé et que tous
  les tests sont au vert : travailler sur la branche de travail, pousser sur `main` en avance rapide, vérifier
  **une fois** le résultat de deploy.yml et le dire à l'utilisateur. Rien de non testé ou d'à moitié fini sur `main`.
- Messages de commit en français, terminés par les lignes d'attribution demandées par la session ; ne jamais
  écrire de nom ou d'identifiant de modèle ailleurs dans le dépôt.
- L'utilisateur est un **homme** (accords au masculin quand on parle de lui) ; il est sur téléphone, non développeur : expliquer simplement, en français ; un chantier à la
  fois ; économiser les tokens (pas de surveillance CI continue, agents parallèles seulement pour les gros
  chantiers).
- GitHub n'affiche que 10 annotations par étape : regrouper les rapports en une annotation.
- Environnement cloud : youtube.com, api.chess.com, github.io, blitzrefute.com et le Worker *.workers.dev sont bloqués (vérifier
  via la CI) ; lichess.org et raw.githubusercontent.com sont joignables ; l'Opening Explorer Lichess demande un
  jeton (absent ici). Si un port est pris, servir `dist/` sur un autre port et utiliser `BASE_URL`.
- Pinterest (pin.it, api.pinterest.com, pinterest.com, www/fr.pinterest.com, i.pinimg.com) est autorisé dans
  l'environnement (2026-12-01) pour lire les modèles de design envoyés par l'utilisateur (images en 736x).
- Playwright local : si le Chromium attendu manque dans /opt/pw-browsers, pointer `PLAYWRIGHT_BROWSERS_PATH`
  vers un dossier où `chromium_headless_shell-<version attendue>/chrome-linux/headless_shell` est un lien vers le
  chrome-headless-shell installé (ne jamais lancer `playwright install`).

## Pièges connus (leçons des sessions)

- Lire un fichier dans une variable avant de le réécrire (un fichier de test a été vidé par
  `open(p,'w').write(open(p).read()…)`).
- L'environnement redémarre parfois sans node_modules : `npm ci` (+ `cd worker && npm ci`) et
  recréer le lien PLAYWRIGHT_BROWSERS_PATH (chromium 1194 → chrome-headless-shell 1243) ; le
  serveur local de test (`scripts/serve.mjs`) s'arrête parfois : 83 échecs d'un coup = le relancer.
- Tests WebKit/iPhone seulement en CI : pas de `grantPermissions` presse-papiers (casse WebKit) ;
  les tests « Android » doivent créer un contexte Android explicite.
- deploy-pages échoue parfois (« No artifacts named github-pages ») : second essai automatique.
- iPhone : appli installée et navigateur n'ont PAS la même mémoire ; navigateur intégré de l'appli
  Claude ≠ Chrome (pas connecté à GitHub) : faire ouvrir les liens dans Chrome.
- Ne jamais marquer `verifie: true` une vidéo non contrôlée par oEmbed (refusé à juste titre).
- Jeton Cloudflare affiché par erreur dans une capture → renouvelé ; rappeler de ne pas photographier
  les secrets.
