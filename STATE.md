# STATE.md — BlitzRefute : état actuel et suite prévue

Lu au début de chaque session (voir CLAUDE.md). **Fichier volontairement court** (≈ 100 lignes) pour économiser la
mémoire de conversation : ne garder ici que l'état actuel, les décisions encore valables et la suite prévue.
Une étape terminée → la résumer en 1 à 3 lignes ici ; le détail ancien va dans `docs/STATE-historique.md`
(historique complet jusqu'au 2026-12-03, à lire seulement pour retrouver une date, une raison ou un détail technique).

## Où on en est (2026-12-10)

- **Tout est sur `main` et en ligne** (dernier chantier publié : « partie contre l'ordinateur ludique », 2026-12-05).
  Tests locaux : 230 unitaires + 125 e2e au vert. Seul échec connu du déploiement : le contrôle du site publié
  « @online import Chess.com réel » (réseau GitHub ↔ Chess.com) ; **l'import marche chez l'utilisateur**.
- **Contenu** : 29 répertoires, **574 fiches** vérifiées par Stockfish (profondeur 18), toutes traduites, « Pourquoi ce
  coup ? » pour les 29 (terminé le 2026-11-28). Fiche sm-siberien (6…Dc7 7.De2) gardée telle quelle : ne plus la signaler.
- **Cible** : « je connais les règles → ≈ 1500 Elo », Blitz et Rapide. 1er lancement, « Je ne connais pas encore les
  règles » → parcours « Apprendre à jouer » en 5 mondes (#/regles, voir plus bas).

## Fait récemment (résumé ; détail dans l'historique)
- **Lenteur et barre du bas (25 déc., retour iPhone appli installée)** : l'analyse Stockfish de la page Moteur ne tourne
  plus en arrière-plan sur les autres pages (relancée en y revenant) ; « problème du jour » : plus de rejeu de toutes les
  fiches à chaque affichage (Accueil 2× plus rapide). Barre du bas : cachée seulement si un échiquier jouable ≥ 160 px est
  visible, revérifiée au retour au premier plan / rotation. Bug de la barre NON reproduit en simulation : demander où.
- **Profil allégé (25 déc., demande utilisateur « trop chargé »)** : en haut un résumé (carte de rang, jours d'affilée,
  objectif du jour en XP), puis 3 onglets `#/progression/progres|rang|objectifs` : Progrès (Mes progrès, classement en
  ligne avec la période, tableaux détaillés repliés) · Mon rang (échelle, points et badges, objectif XP) · Objectifs
  (objectif de classement, rappel quotidien). Bloc « Aide » retiré (bouton « ? » de l'en-tête). Page ≈ 2,3 fois moins longue.
  Suite prévue (maquette validée https://claude.ai/artifact/6nL6oejatQdkg5Bqkjaukw, pas encore codée, « pour le moment ça
  va ») : plan du jour bâti sur les faiblesses détectées, S'entraîner en 3 familles, compétences groupées dans le Profil.

- **Niveaux et objectifs (23 déc.)** : les modules `src/*.ts` proposés (prefs, onboarding, calibration) traduits en
  `site/js/prefs-core.js` (pas de TypeScript sur le site ; `src/` supprimé). Questionnaire : 5 niveaux (0–400, 400–600,
  600–800, 800–1200, 1200–1500+ ; la phrase d'abord, le classement en petit) + « je ne connais pas les règles » ;
  4 objectifs (Ne plus donner de pièces · Comprendre mes parties · Bien commencer mes parties · Gagner plus de
  parties) + « Juste m'amuser » en lien ; anciens objectifs gardés pour les joueurs existants. Sous 1200 : PGN, FEN,
  ECO, chiffres du moteur et longues variantes masqués (`<html data-tech="off">`, attribut `data-tech`), case
  « détails techniques » dans les Réglages à partir de 800. Pas de boutons « trop simple / trop dur » pour les
  joueurs : le calibrage = compétence `.claude/skills/audit-niveaux` + `scripts/audit-niveaux.mjs` (captures par
  niveau, verdicts de docs/PERSONAS.md). Joueurs sans niveau enregistré : tout s'affiche comme avant.
- **Audit par niveau + titres en mots (23 déc.)** : 1er audit (45 captures) → seul blocage : titres des leçons en
  notation sous 800. `js/titre-mots-core.js` : sous 800, titres et familles écrits en mots (« Défense scandinave : la
  dame noire va en a5 »), doublons départagés par le coup d'avant (puis un numéro) ; Apprendre, page d'une ouverture,
  Accueil / routine. Puis les autres corrections de l'audit : pendant le parcours débutant, le plan du jour = l'étape
  du parcours (`plan-core.js planParcours`) ; dès 800, problèmes « Tous les thèmes » / « Coup défensif » au lieu de
  « Pièce en prise » ; « Comprendre mes parties » : toujours 1 partie contre Miguel + son bilan ; « Aux Blancs de
  jouer » ; sous-titres des tuiles en mots simples sous 800 ; dès 800 la leçon commence par « À toi » (démonstration
  au choix). Script d'audit : + partie contre Miguel (verdicts + bilan après abandon). Audit du 24 déc. corrigé :
  Miguel démarre selon le niveau du questionnaire (`miguel-core niveauDepart`, versions plus faibles ouvertes), « Pièces
  données » dit une fois, partie finie sans Reprendre/Abandonner, « Mieux » en mots sous 800, « sort le fou / le
  cavalier » (plus « pièce mineure »), bouton « Revoir la partie coup par coup ».
- **Apprendre → « Nouveau » (24 déc., maquette https://claude.ai/artifact/GiqUcH4uPTH4L9MQwDZwmq)** : 3 nouveautés validées.
  1. **Parties légendaires** (#/legendes) FAITE : 30 parties de championnats du monde (1858–2020, dont 6 féminins), source =
     études Lichess officielles (lien affiché) ; 3 à 7 coups du gagnant à deviner (coup joué = 1er choix de Stockfish
     prof. 18, ≥ 1,2 pion devant les 2 autres choix) ; époques, partie du jour, étoiles. Ajouter des parties :
     `node scripts/legendes.mjs --choisir <dossier .pgn>` puis `node scripts/legendes.mjs` (Lichess doit être joignable :
     environnement « -coach-echecs »).
  2. **Pense comme un maître** (#/maitre) FAITE : 40 positions (8 thèmes × 5 : pion passé, case forte, colonne ouverte,
     pièce restée à la maison, casser le centre, échanger, approcher le roi adverse, roi actif en finale), séries de 5
     thèmes mélangés ; thème = chess.js sur de vrais coups ; Stockfish prof. 18 : coup du maître ≤ 0,4 pion du meilleur,
     TOUS les coups de chaque mauvais plan ≥ 1 pion de moins. Ajouter : `node scripts/maitre.mjs --choisir <dossier .pgn>`.
  3. **Gagner en Blitz** FAIT (24 déc.) : #/blitz, 5 leçons courtes (Miguel parle) + exercice chronométré après chacune ;
     68 positions de championnats du monde classées par Stockfish (prof. 18, scripts/blitz.mjs → data/blitz.json) :
     24 « je réfléchis » (un seul bon coup), 24 « je joue vite » (3 coups se valent), 20 « coup sûr » (2 prises/échecs
     tentants qui perdent ≥ 2 pions) ; leçon 5 → partie avec pendule contre Miguel. Clé `blitz-v1`.
- **Audit complet (24 déc.)** : docs/AUDIT-2026-12-24.md, 7 lots. Décisions de l'utilisateur : échiquier Verre GARDÉ par
  défaut mais amélioré (pièces noires plus foncées) ; barre d'onglets cachée pendant leçons / exercices / parties ;
  « Puzzle Rush » → « Sprint tactique » (EN « Tactics Sprint ») ; un seul nom « Ton plan du jour ». Ordre : lot 1 (coups
  faux des fiches) + lot 2 (bugs bloquants), puis lots 3 → 7, publication après chaque lot.
  **Fait** : lots 1 + 2 (fiches corrigées, règle « le coup ? perd seul » dans verify-repertoire, Pourquoi faux, HTML brut,
  mode nuit, promotion EN) et lot 3 (mondes : exercices justes, démonstrations, règles, coup refusé expliqué, débutants
  sans chiffres, vitrine → « Continuer : monde N »). **Reste du lot 3 pour le lot 7** : barre d'onglets cachée en jeu
  (exercices coupés), calcul des exercices hors fil principal.
  **Lot 4 fait** : noms d'ouverture traduits (nomFr), leçon (coup d'une autre leçon pas compté faux, « Tu sais jouer » ≥ 70 %),
  Blitz (réussite ≥ 2/3, Noirs au trait aussi, pendule 3+2), Légendes (plus de simples reprises, ≥ 3 moments par partie,
  noms et lieux en français, coups à revoir au bilan ; `node scripts/legendes.mjs --completer <études>`), Maître (thème
  « centre » sans prise de pion ; études Lichess à télécharger SANS commentaires : `?comments=false&variations=false`),
  filtre de niveau par défaut selon le questionnaire. **Lot 5 fait** : échange mal nommé, « Merci pour la pièce »
  seulement pour une pièce offerte, problème du jour 900–1500, outils du propriétaire repliés, « Pièce donnée ?! » même
  partie gagnée, Finales essentielles dans le menu Problèmes, boutons grisés sans quota, Mes parties (adversaire, cadence,
  transpositions `rejoint()`), Profil sans Lichess/Chess.com si aucun pseudo, niveau du moteur = niveau du questionnaire.
  **Lot 6 fait** : « : » anglais sans espace, « Sprint tactique », « Ton plan du jour » partout, « leçon » au lieu de
  « fiche » à l'écran, erreurs en anglais (`Lerr`), Worker au tutoiement, aide à jour, Boutique (Sprint, Miguel 3/6, prix EN),
  « Entraîne-toi en solo ». **Lot 7 fait** : barre du bas cachée en jeu (`js/barre-jeu.js`, `<html class="en-jeu">`),
  pièces noires Verre plus foncées, retour Android ferme la fenêtre ouverte (croix.js), zones à toucher agrandies,
  lecteurs d'écran « Cavalier blanc », « Chess.com : injoignable ». **Suite (24 déc.)** : niveau précis de « Contre Miguel »
  replié (les cartes suffisent), Réglages en 3 volets (`details.set-bloc` : Jeu et conseils · Apparence · Mes données et
  comptes ; les tests e2e les ouvrent après #btn-settings), chargement plus léger (build : `<link rel="modulepreload">` des
  modules du démarrage ; 12 pages chargées à la demande par `charger()` dans main.js), pièces en minuscules dans les textes
  (« ton roi », sauf noms d'ouverture). Reste possible : charger aussi S'entraîner / Mes parties / Apprendre à la demande
  (gros morceau : main.js les appelle partout), calcul des mondes hors fil principal.
  **Audit par niveau (24 déc., 80 captures, 3 agents)** : partie contre Miguel au « tu » (`verdictCoup({ toi })`), réponse
  adverse au passé (« pouvait répondre »), bulle de Miguel vidée s'il ne prend rien, coup en mots (sanMots) sous 800, fin
  « Défaite : tu as abandonné » sans 0-1 sous 1200, « Pièce donnée ✘ » ; titres de leçons en mots en anglais tirés des fiches
  anglaises (`localiserFiche` dans titre-mots-core) ; `<html data-niveau>` : `[data-pas-n0]` masque tri, « Pour aller plus loin »
  et Ouvertures surprises au 0–400 ; analyse : V/N/D, 3 meilleurs coups, suite calculée en `data-tech`, bouton « Pourquoi ce
  coup ? » sous 1200 / ouvert à 1200+ ; « plan du jour » partout ; « Punitions en série » (ex-Rush réfutations) ; doublon
  « Coller une partie » retiré ; 3D mise en cache une fois sur l'appli installée (`3d-cache-v1`). Parcours débutant : 400–800
  (tiers 1 et 2) commence à l'étape 3, étapes 1-2 « Passée » mais rejouables (`depart` dans debutant-v1, `avecDepart`).
  - Légendes : menus « Trier » (date, joueur, difficulté, pas encore jouées) et « Joueur » (24 déc., demande utilisateur).
- **Retours testeur monde 1 (24 déc.)** : animation des pièces mesurée à chaque saut (la pièce sortait de l'échiquier
  quand la page défilait) ; tour : étape « une pièce noire sur son chemin, elle peut la prendre » + consigne et réponse
  qui expliquent la case de prise ; dame : « tous les déplacements de la tour et du fou » ; cavalier : « 2 + 1 ou 1 + 2 ».
- **Plan du jour dans l'ordre qu'on veut (23 déc.)** : ordre conseillé leçon → exercices (piège, problèmes, finale,
  vitesse) → partie contre Miguel qui part de la dernière leçon apprise (`#/entrainement/jouer/lecon`) ; chaque étape de
  « Mon plan du jour » (Accueil) se lance d'un appui (`demanderEntrainement({type:'bloc'})`). Parcours débutant : les 3
  temps toujours ouverts (l'idée surlignée en premier), `#/parcours/<étape>/<idee|pb|match>` depuis l'Accueil.
- **1er–3 déc.** (détail dans `docs/STATE-historique.md`) : refonte (thèmes Forêt / Vert nuit, Accueil unique,
  « Je découvre », leçon simple, Carnet tactique) ; nouveaux joueurs (questionnaire, routine sur mesure, parcours
  débutant, niveaux réglables, banque locale de problèmes) ; appli allégée ; Mes progrès (Profil : ne rien changer).
- **4 déc.** (détail dans l'historique) : verdict du coup sous l'ouverture (`verdict-core.js`) ; parcours débutant
  réordonné ; « Je découvre » où l'ordinateur joue l'adversaire ; formule gratuite « par jour » (`quota-core.js`) ;
  routine sur mesure juste (`blocsSurMesure`) ; une seule prochaine étape (`prochaineAction`) ; retour à l'Accueil.
- **5 déc. — retours** : leçon finie → bloc « 1 leçon » de la routine coché (`cocherTheorie`) : plus de variante sur
  variante ; écran Bravo : « Envie d'une autre variante ? … dans « Apprendre » » ; problèmes de la routine sans ceux
  déjà faits (`vus`, comme le parcours) ; Réflexes anti-trash sur toutes les punitions de mes ouvertures (gratuit :
  3 séries/jour), exercices pas encore faits d'abord (`prefs.tVus`) → 3 séries différentes.
- **5 déc. — audit des niveaux (6 profils) + chantiers G à J** : problèmes toujours au niveau demandé
  (`PuzzleRunner.charger` : banque du niveau → API Lichess au même niveau → déjà vus du même niveau → voisins en dernier ;
  `choisirLocal(..., voisines)`), banque portée à 100 par niveau (200 très faciles du parcours, `problemes.yml`) ;
  « Voir la solution » attend le coup adverse (`jouerSonCoup`) ; routine en 5 niveaux ; la cote du questionnaire règle
  aussi l'ordinateur (1 / 3 / 4) et les mats (facile / moyen / difficile) (`choix.js` `COTES`) ; routine courte :
  2 problèmes au moins ; nom de leçon = famille + coups si le nom n'est qu'une suite de coups (`nomLecon`).
- **5 déc. — retours (suite)** : « 1 piège à éviter » de la routine jamais celui d'une leçon faite aujourd'hui, et
  pas encore rejoué d'abord (`lancerPiege`, `prefs.pVus`) ; partie contre l'ordinateur finie → bloc de la routine coché
  tout seul (`partieFinie`, `onFin` de `StockfishGameRunner`) ; routine finie → écran « Bravo ! Envie de plus ? » au
  bout de 2,5 s (on peut rejouer de là) ; sinon bouton « Étape suivante ▶ ».
- **5 déc. — partie contre l'ordinateur ludique** : après chacun de mes coups, bulle « Meilleur coup ★ / Bon coup ✔ /
  Imprécision ?! / Erreur ✘ / Gaffe ✘✘ » + pourquoi + « Mieux : X » (`js/coup-partie-core.js` : calculs Stockfish
  pleine force avant / après, `verdict-core`, meilleure réponse adverse décrite par chess.js ; raison d'un bon coup =
  `explain-free` `raisonsDuCoup`) ; fin de partie : bilan des coups + « Revoir mes erreurs ».

- **6 déc. — corrections après le tour en nouveau client** : routine identique tous les jours (plus de « dimanche
  off ») ; bloc « 1 leçon » coché = nom de la leçon faite (`jours[date].lecon`) ; noms de leçon précédés de
  l'ouverture quand le nom ne la dit pas (« Caro-Kann : Classique (4…Ff5) », `nomLecon`) ; bulle contre l'ordinateur
  recalculée avec le score de la barre (`etat` dans `verdictCoup`) et « léger avantage » comme la barre ; vrais
  pluriels partout (`pl()` de i18n.js, `accorderEn` pour le dictionnaire anglais) ; défi réussi → « Problème
  suivant » + « Retour à l'Accueil » ; S'entraîner : plus de gros « Continuer » en double, la ligne suivante est mise
  en avant (« À faire maintenant ») ; Profil : « — pas encore de classement », plus de « = » ; « Le soir : mes 3
  chiffres » → « Mon bilan du jour ». Skill `design-direction` déplacé dans `.claude/skills/`.

## Décisions et principes encore valables

- Garder la structure de base de l'appli (questionnaire via « Commencer », mêmes écrans et parcours).
- **Maquette AVANT tout changement de design** ; tout en français ET en anglais ; un chantier à la fois ; une seule
  mise en ligne par chantier, après tous les tests.
- L'utilisateur autorise à enchaîner fiches → Pourquoi → tests → publication sans attendre sa validation pour le
  contenu des ouvertures (résumé simple ensuite).
- **Vente** (décidée le 2026-10-26) : 29 € accès à vie, paiement Stripe Managed Payments (12 déc. ; Lemon Squeezy ferme),
  ouverture seulement avec le statut micro-entreprise. Hébergement Cloudflare et **verrou Pro côté serveur faits (12 déc.)** ;
  **Stripe (12 déc.) : compte créé, MODE TEST validé de bout en bout** (Managed Payments activé, produit « BlitzRefute Pro »
  29 € TTC, catégorie SaaS ; lien de paiement → `https://blitzrefute.com/?session_id={CHECKOUT_SESSION_ID}` ; clé restreinte
  « BlitzRefute licences » (Checkout Sessions : lecture) dans le secret GitHub `STRIPE_SECRET_KEY` ; achat test réussi).
  **Production faite (12 déc.)** : produit + lien réel (https://buy.stripe.com/14A4gsbe0dZy3xaf3K0kE00), clé live dans
  `STRIPE_SECRET_KEY`, Worker redéployé. Pages légales : Stripe revendeur officiel ; SIRET renseigné dans `data/legal.js`
  (champs vides injectables au build par les variables `LEGAL_*`, inaccessibles depuis la session : on écrit dans legal.js).
  « Version provisoire » tant qu'éditeur, adresse ou médiateur manque. **Choix de l'utilisateur : vente en attente** (il ne
  veut pas afficher son adresse perso → domiciliation à prendre ; médiateur de la consommation à choisir). Ensuite : nom +
  adresse + médiateur dans legal.js, puis variable `PAYMENT_URL` = lien réel (par lui), puis dépôt privé.
- Explications Claude inactives tant que `ANTHROPIC_API_KEY` et `COACH_ACCESS_CODE` ne sont pas dans les secrets
  GitHub (choix de l'utilisateur, payant à l'usage) ; l'explication gratuite marche sans.
- Élite : le workflow planifié est désactivé par GitHub après 60 jours sans commit sur `main`.

## En attente de l'utilisateur

- Micro-entreprise (SIRET → pages légales) ;  réponse de Lichess sur l'usage commercial.
- Ses retours au téléphone sur les changements du 5 décembre : niveaux tenus dans la durée, bulle « bon coup / erreur »
  après chaque coup contre l'ordinateur, piège de la routine, fin de routine automatique.
- Retour de la personne qui teste le parcours débutant (si trop dur : 3 problèmes au lieu de 5, exemple résolu avant
  chaque étape, indice dès la 1re erreur).

## Prochaines étapes possibles (à décider avec lui)

- **Feuille de route après l'étude des concurrents (15 déc. ; détail `docs/concurrents.md`)** — ordre conseillé :
  1) ✔ premier lancement court (fait, voir ci-dessous) ; 2) ✔ petit prof « Miguel » (fait, voir ci-dessous) ; 3) ✔ plan du jour visuel (fait, voir ci-dessous) ; 4) essai Pro 7 jours (REPORTÉ : d'abord finir la mise en vente et avoir du trafic) ; 5) ✔ ton positif sur les erreurs
  (`js/ton-core.js` : phrases variées FR/EN, indice VRAI de la pièce / prise / échec / roque via chess.js, séries 3-5-10 ;
  leçon simple et problèmes).
- **Essai Pro de 7 jours (16 déc., maquette https://claude.ai/artifact/7vVdK6k9hBg2ZGphg7M7he)** — priorité « envie de Pro ».
  Worker : POST /v1/licence/essai { appareil } → jeton { h: 'essai', a, e: fin } (1 essai par appareil, 3 par IP / 30 j ;
  redemandé = même essai). Site : `essai-core.js` (état, bilan pur), `essai.js` (bouton « Essayer 7 jours gratuits » en haut
  de la boutique et dans la fenêtre Pro, pastille + rappel de Miguel les 2 derniers jours sur l'Accueil, fin : licence
  d'essai et copie Pro retirées, bilan une seule fois : variantes Pro apprises, problèmes réussis, erreurs corrigées).
  Clé `essai-v1` (propre à l'appareil). Suite prévue : aperçus des variantes Pro plus parlants, vidéos en série.
- **Vidéos TikTok 3D (16 déc.)** — choix : textes à l'écran sans voix (musique ajoutée dans TikTok), échiquier en verre 3D,
  3 pièges (Caro-Kann mat étouffé, Blackburne-Shilling, Englund), FR + EN. `scripts/videos-3d.mjs` : filme `js/piege3d.js`
  image par image (horloge simulée Playwright + capture CDP ; ≈ 10 min par vidéo de 15-20 s), accroche → coups → « Erreur ! »
  (zoom) → « Échec et mat ! » → « À retenir » (bon coup, repris de la fiche) → fin BlitzRefute + blitzrefute.com.
  Idée née d'une pub TikTok d'un concurrent (format piège raconté en 20 s) : s'inspirer du format, jamais copier.
  **V2 « accrocheuses » (16 déc.)** — il trouvait la V1 peu accrocheuse : `scripts/videos-tiktok.mjs`, 3 formats (Trouve le
  coup : mat en 1 + compte à rebours ; Ne joue JAMAIS ce coup ; Si les Noirs jouent… : réflexe perdant puis bon coup), caméra
  proche, ralenti, pièces prises qui éclatent (mode `pilote` de `js/piege3d.js`, vidéos seulement), fin = vraie capture de
  l'écran de leçon + « Essai Pro 7 jours gratuits ». Voix : il la met avec la synthèse vocale de CapCut/TikTok ; le script
  écrit `<id>-<lang>.txt` (voix off minutée + légende). En attente de son avis avant d'en faire une série.
- **« Au mieux du mieux » avant toute pub (17 déc., audit https://claude.ai/artifact/YL45yq1p7QEuNYiSH2ydNV, maquette
  validée https://claude.ai/artifact/TN9QLGSpvYYC6n5tnhT6KZ)** — 4 chantiers acceptés, un à la fois :
  1) ✔ « Ta théorie dans tes vraies parties » (Mes parties, `js/preuve-core.js`) : parties où tu as joué ta leçon jusqu'au
  bout, pièges évités (préfixe des lignes piège, `piegesDansPartie`), erreurs adverses punies, pièges où tu es tombé, coup
  moyen de sortie (10 dernières parties vs avant), « Les trous de ton répertoire » (sorties de l'adversaire non prévues,
  bouton « Voir ce que conseille Stockfish » → Moteur). 2) ✔ « Teste ton ouverture » (`js/teste.js` / `teste-core.js` ;
  S'entraîner + fin de leçon « Teste-la ») : l'adversaire reste dans tes leçons (formule gratuite : leçons ouvertes),
  coups pondérés par l'explorer Lichess si disponible (« comme 21 % des joueurs … »), sinon par les fréquences Élite ;
  erreur → arrêt, explication Stockfish (`erreurExpliquee`), flèche, on rejoue ; 10 coups, étoiles. 3) ✔ « Encore, jusqu'à
  la savoir » (fin de leçon : drill Lignes de la fiche sans aide, `progress.sue[id]` 0-3, une faute remet à 0) + ✔ Miguel
  lit sa bulle (`js/voix.js`, speechSynthesis de l'appareil : haut-parleur dans chaque bulle, réglage ⚙
  `reglages:v1.voixMiguel`).
- **« Ajouter à ma routine » partout (17 déc., maquette https://claude.ai/artifact/LmLuris2RZxxKF4GB3GDy1)** — ✔ même bouton
  (`js/ajouts.js`) sous : trous du répertoire et pièges où je suis tombé (Mes parties, « Ta théorie »), erreurs d'une partie
  analysée (Pro), fin de « Teste ton ouverture » avec erreur (« Revoir cette ligne demain », date = demain), 3 ratés ou
  plus sur un thème de problèmes. Groupe « Ajouté par toi » sous le plan du jour (Accueil) : 5 ajouts au plus, un appui
  lance (trou → échiquier d'analyse, événement `ouvrir-ligne` ; fiche / reelle / theme → `demanderEntrainement`), coché le
  jour même puis retiré. Clé `ajouts-v1`.
- **Mes parties allégé (17 déc., même maquette)** — ✔ en haut une ligne compacte (`compactHtml` : nombre · cadence · « à jour
  il y a… » · ↻ actualiser · roue = formulaire d'import replié ; seules les lignes « chargement » / erreur restent) ; le
  formulaire complet seulement sans partie ; « Ce qu'il faut retenir » (`retenirHtml` : théorie, point faible n°1, bilan,
  chacun avec « + routine ») ; « Voir le détail » replié (théorie, points faibles, vue d'ensemble, « Mon temps ») ; puis
  filtres + parties. 3 écrans Accueil / Apprendre / S'entraîner : faits (confirmé par l'utilisateur le 19 déc.).
- **Puzzle Rush (17 déc., maquette https://claude.ai/artifact/CLtNz7vUEiqX533XJnRiJ4)** — ✔ 4e tuile de S'entraîner
  (`js/puzzle-rush.js`, `js/puzzle-rush-core.js`) : modes 3 min / 5 min / Survie, record par mode ; problèmes de
  `data/problemes-rush.json` (2 239 problèmes Lichess CC0 de 411 à 2 399, solutions ≤ 5 coups, tirés des banques par
  thème par `scripts/problemes-rush.mjs`, contrôlé en CI) ; difficulté visée 450 + 55 par problème (plafond 2 350) ;
  mauvais coup = croix + flèche du bon coup puis problème suivant ; 3 croix ou chrono à 0 = fin ; écran de fin : score,
  record, courbe des 7 derniers ; « Mes progrès » : records + courbe. Gratuit : 3 par jour (quota `puzzleRush`),
  Pro illimité. Clé `puzzle-rush-v1`. Pas de problèmes Chess.com (contenu non libre).
- **Niveau des explications qui marche (17 déc.)** — ✔ le questionnaire règle `reglages:v1.level` (`niveauExplications`,
  parcours-core : règles / moins de 1000 / je ne sais pas / « bases » → débutant ; 1000-1400 → intermédiaire ; plus de 1400 →
  confirmé ; modifiable dans ⚙). Explication gratuite (`explain-free.js`, paramètre `niveau`) : débutant = 3 phrases sans
  chiffre (coup + 1 raison, danger, qui est mieux en mots) ; intermédiaire = explication complète, suite courte (4 demi-coups) ;
  confirmé = + suite longue, autres coups du moteur avec l'écart, chances V/N/D et profondeur. Nouveau fait chess.js à tous
  les niveaux : « il protège X, que l'adversaire menace ». main.js relit le niveau à chaque explication.
- **Problèmes rangés + Problème du jour (17 déc., maquette https://claude.ai/artifact/A1vTdyFCyVnUD79fmZDaji)** — ✔ la tuile
  Problèmes ouvre un menu (classement, Mélange, compteur gratuit, Problème du jour, puis 7 lignes : Par thème, Finales,
  Milieu de partie, Contre l'ordinateur, Parcours débutant, Test de départ, Autres modes) ; une seule catégorie à la fois
  (`data-pb-vue`, `montrerPbVue`), « ‹ Problèmes » revient ; Par thème : 3 tuiles par ligne, groupes repliables (le 1er
  ouvert, choix gardé pendant la visite). Problème du jour (`probleme-jour-core.js`, `data/problemes-jour.json` : 366
  problèmes Lichess CC0 de 900 à 2 100, 25 thèmes, `scripts/problemes-jour.mjs`, contrôlé en CI) : le même pour tous ce
  jour-là, gratuit hors limite, Miguel annonce « Mat en 2. » / « Thème : … », puis « Analyser avec Stockfish » (événement
  `ouvrir-position` → page Moteur). Clé `probleme-jour-v1`. Le problème du jour n'est QUE dans Problèmes (choix de
  l'utilisateur) : bouton retiré de l'Accueil et de la vitrine ; « Faire mon 1er problème » (Mes progrès) → défi en `/suite`.
- **Entraîne-toi seul/e + Indice + Je découvre varié (17 déc., maquette https://claude.ai/artifact/WgvM4t2eBR3SUNXfdLi2MQ)** —
  ✔ bouton de l'Accueil (et de la vitrine) → #/seul (`js/seul.js`) : on joue les deux camps depuis le départ ; en haut
  ouverture + variante (dernier nom ECO de la ligne) ; dessous les 3 meilleurs coups Stockfish (MultiPV 3, 0,9 s) du camp
  au trait, flèche sur le meilleur, un appui joue le coup ; Reprendre · Changer de couleur (tourne l'échiquier) ·
  Recommencer. Contre l'ordinateur : bouton « Indice » (1er appui la pièce entourée, 2e la flèche + le coup ; compté
  dans le bilan). Je découvre : l'adversaire tire son coup au hasard (`tirerCoup`, 4 plus courants, mes ouvertures ×2).
  Puis : 3 boutons juste sous l'échiquier ; barre d'avantage blanc / noir + verdict du dernier coup (`verdictCoup`,
  « Meilleur coup » / imprécision / erreur + « Mieux : X ») calculés sur les positions déjà analysées.
- **Étude d'un concurrent (18 déc.)** — appli iPhone vue sur TikTok : paiement obligatoire après un long questionnaire
  (frein relevé dans leurs commentaires) ; notre atout = gratuit + essai 7 jours sans carte. Idées gardées, dans l'ordre :
  rangs à noms de pièces, défi de l'essai (3 séances → échiquier), mode Woodpecker ; vidéos TikTok/pubs EN TOUT DERNIER
  (son choix). Fait : questionnaire, étape compte → message « Tes 20 dernières parties seront chargées toutes seules dans Mes parties »
  + chargement en arrière-plan (`precharger`, games.js) à la fin du questionnaire et 3 s après chaque ouverture de l'appli
  si un pseudo est enregistré (le questionnaire recharge la page : l'événement seul ne suffisait pas).
- **Rangs du Pion au Roi (18 déc., maquette https://claude.ai/artifact/2EXHLk1xcgwaft7FSHPmht)** — ses choix : marches I/II/III
  dans chaque pièce, pièces en verre, carte au-dessus des boutons de l'Accueil. `rangs-core.js` (seuils 0 → 12 000 points XP),
  `rangs.js` : carte Accueil (→ #/progression), « Mes rangs » dans le Profil (remplace « Niveau n »), écran « Tu passes … »
  une fois par marche (au démarrage / changement de page ; pas en test automatisé sauf `__testRangs`). Nouveaux points :
  Puzzle Rush 2 / problème, partie contre l'ordinateur 10 (20 gagnée, ≥ 5 coups chacun), Teste ton ouverture 10 (≥ 2 étoiles).
  Entraîne-toi seul/e et Je découvre : sans points (exploration). Défi de l'essai / échiquier à gagner : écarté (son choix).
- **Ta revanche (18 déc., méthode Woodpecker, maquette https://claude.ai/artifact/CaUiCF8W7EpHgUJR76Gvq2)** — S'entraîner →
  Problèmes → ligne « Ta revanche ». 1re fois : bulle qui monte du bas (« C'est parti » / « Plus tard »), relue par « ? ».
  Série fixe = problèmes ratés (thèmes, mélange, parcours, problème du jour, Puzzle Rush ; `noterRate` dans puzzles.js et
  puzzle-rush.js) complétés par des problèmes de ton niveau (banque `mix`) ; 10 (gratuit) ou 10 / 20 (Pro), taille figée
  après le tour 1. Tours chronométrés (mauvais coup = ✕ + bonne flèche, suivant) ; série battue = tout réussi en ≤ moitié
  du temps du tour 1 → +30 points de rang, nouvelle série. Fin de tour : temps gagné, barres des tours, « Revoir les ratés »
  (PuzzleRunner `liste`, sans chrono). Ne compte ni dans le classement problèmes ni dans la limite du jour.
  `revanche-core.js` (logique), `revanche.js` (écrans), clé `revanche-v1`.
- **Leçon nouvelle : d'abord regarder, puis jouer (18 déc., maquette https://claude.ai/artifact/7wVP74Kf3ixEc9Z32nf9Rw)** —
  1re fois qu'on ouvre une variante (pas dans `progression.cours`) : étape 1 « Regarde » dans `lecon-simple.js` (flèche verte
  sur le prochain coup + phrase « Pourquoi » de Miguel, ‹ ›, « Lecture auto » un coup / 3 s avec Pause, coup joué soi-même :
  bon → la ligne avance, autre → Miguel montre celui de la ligne, rien de compté ; fin : à retenir = 1re phrase du plan,
  « À toi de la jouer » / « Revoir la ligne »), puis étape 2 « À toi » (leçon à 3 choix, inchangée). Ensuite : directement
  l'étape 2 + lien « Revoir la démonstration ». « Je la connais déjà » et « Leçon détaillée » restent. Toute leçon garde
  l'onglet « Apprendre » allumé (`ongletLecon`, training.js) ; retour / « Retour à <ouverture> » (écran Bravo) →
  page de l'ouverture dans Apprendre (événement `ouvrir-ouverture`, main.js → `RepertoirePage.ouvrirOuverture`).
- **Vidéo « histoire » V3 VALIDÉE (18 déc., à garder : c'est LE format des vidéos TikTok / Instagram)** —
  `scripts/video-histoire.mjs` (scénarios `HISTOIRES`, contrôlés par chess.js ; rendu via `enregistrer` de videos-tiktok.mjs ;
  flèches / cases lumineuses 3D : `fleche`, `lumiere`, `effacer` du mode pilote de `js/piege3d.js`). Déroulé : le mat
  d'abord (« Mat en N coups. ») → « Tout commence ici » → coup tentant + « Tu le prends ? » → menace (flèches rouges) →
  « L'erreur » → punition au ralenti → « Comment l'éviter » (bon coup en vert) → 1 image de fin 2,5 s (logo, appli,
  « Appli gratuite », blitzrefute.com ; PAS de « Pro 7 jours / sans carte » : se découvre dans l'appli). Sous-titres mot à
  mot ; voix off minutée dans <id>-<lang>.txt (CapCut). Règle : **moins d'1 minute** (1re : Blackburne-Shilling, 51,7 s).
  Projet vidéo mis de côté par lui ; à reprendre plus tard : version EN + autres pièges / mats / catégories.
- **Une seule partie contre l'ordinateur + Apprendre en pages (19 déc., maquette
  https://claude.ai/artifact/PhkiWp6RN3g9WXLonpSCQW)** — « Jouer contre l'ordinateur » (Accueil, routine, journée faite,
  `#/entrainement/jouer`) ouvre un écran de réglages (`training.js` `ecranOrdi`) : niveau 1 à 10 dans un menu (5 à 10
  Pro), couleur, pendule, départ (fin d'une leçon) ; derniers choix gardés. Partie : titre « Niveau N · nom », plus de
  boutons Facile / Moyen / Difficile ni de pendule, « ‹ Réglages » et « Quitter » ramènent aux réglages. L'entrée de
  S'entraîner → Problèmes a disparu. Apprendre : `#/repertoire` = cartes des ouvertures (+ Mes leçons) ;
  `#/repertoire/o/<id>` = page de l'ouverture (« ‹ Apprendre », mini-échiquier, onglets, recherche, tri, plus loin) ;
  `#/repertoire/o` seul = dernière ouverture vue ; une ouverture ouverte depuis une autre page (retour de leçon, Moteur) garde
  l'adresse `#/repertoire` (pas de `replaceState` : course avec la navigation). La recherche (ouverture, coup, joueur) est dans la page d'une ouverture.
- **Miguel plus vivant (18 déc., maquette https://claude.ai/artifact/YBoJPFEQP3X5GGutRbwERq)** — style « discret et
  classe » : 8 têtes dans `prof.js` (`EXPRESSIONS`) : content (sourire d’origine), bravo (sourcils arqués + petit saut),
  fier (séries 3/5/10 : yeux fermés, joues, double saut), reflechit (indice), concentre (Stockfish calcule, pendule),
  surpris, decu (raté : tête un peu baissée, jamais moqueur), clin (l'adversaire a fait une erreur connue). Clignement
  des yeux toutes les ~5 s ; animations coupées si « moins d'animations ». Branché : leçon simple, problèmes, Corrige tes
  erreurs, Teste ton ouverture, Avant le drapeau.
- **Avant le drapeau (18 déc., maquette https://claude.ai/artifact/3CytSuArCVpYNodVKuMjun)** — S'entraîner → tuile
  « Contre la montre » (avec le Puzzle Rush) : 5 positions gagnantes, pendule 15 s / 30 s / 1 min qui ne tourne que pendant
  mon tour, Stockfish se défend (300 ms, temps non compté), contrôle du gain par `finales-core` ; drapeau tombé → Stockfish
  dit s'il restait un mat. Catégories : mats de base + finales de pions (`data/finales.js`), positions très gagnantes
  (`data/drapeau.json` GÉNÉRÉ par `scripts/drapeau-positions.mjs` : Lichess CC0 Avantage décisif / Mat en 3 / Mat en 4+,
  mat en 2 à 10 vérifié profondeur 18 ; seulement 4 « Avantage décisif » sur 500 finissent en mat court). Ratées rejouées
  en tête de la série suivante (pas dans « Ta revanche », faite pour les problèmes à solution unique). Records par
  catégorie + pendule (`drapeau-v1`) ; gratuit 3 séries / jour (`quota-core` `drapeau`). Bug corrigé : `lireQuota`
  oubliait `erreurs` un nouveau jour (« Corrige tes erreurs » bloqué à tort en gratuit).
- **Compteurs sur les ouvertures (18 déc., maquette https://claude.ai/artifact/TrpcwUVNNUv9MUdBQrpyMX)** — Apprendre :
  le menu « Ouverture » devient une rangée de cartes (mini-échiquier de la racine, barre, « 3 / 21 leçons », « 1 / 2
  pièges », pastille « Finie ») + carte Coups douteux + « + Ajouter » ; onglets Leçons / Pièges avec le même compteur.
  `compteOuverture` (progress.js) : leçons Pro comprises dans le total ; piège vu = leçon faite ou punition réussie
  (Réflexes). Pas d'étiquette Elo (aucune source fiable).
- **Corrige tes erreurs (18 déc., maquette https://claude.ai/artifact/8fgRmoXkvPJSDXoPHeAWiC)** — S'entraîner → Problèmes,
  1re ligne : les moments de MES parties analysées (Mes parties, cache `analyses-v1`) deviennent des exercices
  (`erreurs-core.js` pur, `erreurs.js` vue + runner ; clé `erreurs-v1`) : erreurs / gaffes, cadeaux manqués (adversaire
  fautif puis mon coup perd ≥ 150 cp), mats ratés. Bouton « Analyser mes 10 dernières parties » (Stockfish en fond, avance
  seulement écran ouvert, reprend ensuite). Coup accepté si Stockfish le juge à 50 cp près ; raté → « Ta revanche » ;
  réussi → disparaît. Gratuit 5 / jour (`quota-core` `erreurs`), Pro sans limite (ligne du comparatif Pro).
- **Retours du 18 déc.** — leçon : la bulle de Miguel a une hauteur fixe (5 lignes, défile si plus long) → l'échiquier ne
  bouge plus pendant la démonstration / lecture auto. Problèmes : « Finales essentielles » retirées du menu (restent dans
  l'étape « Mats de base » du parcours et la routine) ; 6 nouveaux thèmes (base Lichess CC0, `problemes-locaux.mjs`) :
  Mat en 4 et plus (`mateIn4` + mateIn5), Mat étouffé, Mat d'Anastasie, Mat arabe, Mat de Boden, Avantage décisif (`crushing`).
- **Avis des joueurs → 2 idées (16 déc.)** — (1) leçon : un mauvais choix est expliqué par la réponse calculée par
  Stockfish (700 ms, coup fautif + bon coup), rejouée par chess.js (`pourquoiMauvais`, ton-core.js) : « Après Fg5,
  l'adversaire répond Dxg5 et gagne une pièce » / pion / qualité / dame / mat / prend l'avantage ; écart < 60 cp → « se
  joue aussi » ; sans moteur, rien de plus. (2) révisions plafonnées à 10 positions par jour (`PLAFOND_REVISION`,
  clé `revision-jour-v1`) : la « Révision du jour » ne propose jamais plus ; les positions ratées à corriger
  (`estCorrection`) reviennent quand même et ne comptent pas. Bon coup trouvé après une erreur : « À retenir : d4 plutôt
  que Fg5 : Fg5 perdait ton fou » + « Pourquoi d4 : … » (`erreurExpliquee` : pièce prise nommée, ou ses 2 coups).
- **Nouvelle leçon : apprendre puis jouer (16 déc., maquette https://claude.ai/artifact/BFmiP77yQ6UEkTcVqH8iYV)** — leçon
  jamais faite : Miguel « D'abord je te la montre, ensuite tu la joues », étapes « 1. Apprendre / 2. Jouer », gros bouton
  « Apprendre la leçon » (leçon expliquée), « Je la connais déjà : je joue » ; fin de la leçon expliquée : étape 1 cochée +
  « Maintenant, joue-la ▶ » (leçon simple en `direct`). Leçon déjà faite : jeu tout de suite. Londres classique : faux
  piège 6.Dxb7? remplacé par un vrai (5.Cc3 Dxb2 6.Fd3? Dxc3+, −4,3 à prof. 18).
- **Pseudo au premier lancement (16 déc., maquette https://claude.ai/artifact/WpcjuYUz6BjG6W6AzmH8xX)** — étape
  « 3. Mon compte » après l'objectif (choix.js) : Lichess et / ou Chess.com (plusieurs choix, case de pseudo sous
  chacun) ou « Je n'ai pas de compte » ; pseudo vérifié par l'API publique (« ✓ Compte trouvé : 1342 en blitz »,
  introuvable = message, on peut continuer) ; rangé dans `mes-parties` (Mes parties charge alors les parties). Le
  chemin « façon Duolingo » pour le parcours débutant est ABANDONNÉ (avis de l'utilisateur : 9 étapes, la liste suffit).
- **Petit fou + objectif du jour des problèmes (16 déc., demandé par l'utilisateur)** — notation : le « F » du Fou
  (« Fxg4 », « 4.Fg5 ») est dessiné en petite figurine de fou partout à l'affichage (`js/icones.js`, motif `FOU`,
  lettre gardée masquée : textes et tests inchangés ; pas dans les menus `<option>`), pour ne plus confondre avec
  le pion f (« fxg4 »). Tuiles de problèmes : score FIXE « x / 5 aujourd'hui » + barre (réussis du jour par thème,
  `jour` dans `problemes-v1`, date locale, remis à 0 le lendemain ; `OBJECTIF_JOUR`, `reussisAujourdhui`) ; l'ancien
  « x / n réussis » (n = essais) grossissait à chaque problème.
  Formule gratuite (maquette validée https://claude.ai/artifact/DQvWMEYcG8bV6nR2oKpZcT) : compteur « Aujourd'hui x / 15 »
  + barre sous le Mélange ; 15 faits → Miguel « Bravo, ta journée est faite ! » + Passer Pro / À demain, Mélange grisé
  « De nouveau ouvert demain », tuiles pâles (un clic → même message). Pro : seulement les « x / 5 » des tuiles.
- **Problèmes en tuiles + page d'ouverture en 3 onglets (15 déc., maquette https://claude.ai/artifact/WFpg765c2XrzjpVv6cohjc,
  inspirée de l'étude des concurrents)** — Problèmes : gros bouton « Mélange », puis une tuile par thème avec un
  mini-échiquier verre (vrai problème de la banque, flèche du 1er coup ; `scripts/problemes-apercus.mjs` →
  `site/data/problemes-apercus.json`, à relancer si la banque change) et le score « x / n réussis ». Apprendre : la page
  d'une ouverture a 3 onglets (clé `apprendre-v1`, Leçons par défaut) : Leçons = chemin dans l'ordre du cours, Miguel
  montre la prochaine ; Pièges = « À tendre » (punitions, flèche verte) et « À éviter » (pièges, flèche rouge),
  mini-échiquier au bon moment (`momentPiege`, `flecheSvg` dans vitrine-core.js), un clic ouvre la variante ;
  Variantes = l'ancienne liste. Une recherche, un filtre ou un tri montrent directement les variantes. Les tests e2e
  qui lisent la liste mettent `apprendre-v1` sur « variantes ».
- **Vitrine des nouveaux visiteurs (15 déc., maquette https://claude.ai/artifact/2L4d6UQ7GEbxJDDgjHmyxV)** — Miguel et sa
  bulle, titre « Les pièges qui font gagner en blitz. », échiquier en verre (piège de Légal) dès le premier écran du
  téléphone, un seul gros bouton + « Sans compte · 5 minutes par jour », liens discrets ; toucher l'échiquier = coup
  suivant avec le son. Prochaine étape côté utilisateur : mise en vente (lien Stripe réel, domiciliation, médiateur).
- **Plan du jour (15 déc.)** — Accueil : bulle de Miguel + « Mon plan du jour » (barre %, étapes cochées avec fait/total,
  `js/plan-core.js` : `planDuJour`, `planAujourdhui`). S'entraîner : le plan n'est plus qu'une ligne fine repliée
  (« Mon plan du jour » + mini barre ; ouverte seulement si une question rapide attend, sauf débutants) + tuiles
  De mémoire / Réflexes / Problèmes. La tuile « Mes leçons » est passée dans Apprendre (carte « Mes leçons » : la
  prochaine leçon de chaque ouverture choisie + « Toutes mes leçons → »). Pièces en verre : fin contour gris
  (drop-shadow 0,5 px) sur blancs et noirs pour les détacher du fond. Sons (15 déc., validés sur https://claude.ai/artifact/LATSf1xgYy8otjh3zttsqy) :
  `js/sons.js` — ambiance verre par défaut (petit choc sourd, sans clochette), bois avec Érable / Noyer
  (`matiereSons`), sortie adoucie (passe-bas), fanfare `sons.fin` en fin de leçon simple ; seulement des sons d'actions,
  activés par défaut, interrupteur « Sons » dans Réglages. Carte « Mes leçons » compacte (lien dans l'en-tête : iPhone).
- **Retours du 15 déc. (soir)** — échiquier « Verre » par défaut des thèmes Forêt et Vert nuit (réglage « Assorti au
  thème » ; style et couleurs toujours au choix dans Réglages) ; bouton « Choisis pour moi » en haut des écrans Blancs /
  Noirs du choix des ouvertures (prend l'ouverture « Conseillé pour débuter » de la couleur, puis passe à la suite).
  Piège en 3D : toujours là (bouton « Voir le piège en 3D » dans « Le piège à éviter » de l'écran de fin de leçon).
- **Petit prof « Miguel » (15 déc.)** — dessin SVG à l'image de l'utilisateur (validé sur la maquette
  https://claude.ai/artifact/DKonSnfa9yGyVLef72JspM, style « En couleurs » ; ses photos ne vont JAMAIS dans le dépôt) :
  `js/prof.js` (`profSvg`, `profHtml`, `profExpression` : content / reflechit / surpris). Bulle au-dessus de l'échiquier
  dans la leçon simple (mission puis « Bien vu ! » + Pourquoi ; surpris à l'erreur, réfléchit à la 2e) et dans les
  problèmes (le message d'état devient sa bulle). La barre « Coup x / n » existait déjà dans la leçon simple.
- **Premier lancement raccourci (15 déc.)** — questionnaire : niveau (avec « Je ne connais pas encore les règles » →
  Lichess) et objectif en un toucher chacun, puis une ouverture Blancs + une Noirs → « C'est parti : ma 1re leçon » ouvre
  la leçon tout de suite (`#/entrainement/lecon`). Temps par jour, ce qui fait perdre et lieu de jeu : demandés plus tard,
  une « question rapide » à la fois (écran « Bravo » de fin de leçon, routine du jour ; « Plus tard » = demain) :
  `js/questions-core.js` / `js/questions.js`, clé `questions-v1`. Routine provisoire : 15 min, contre l'ordinateur.
  Tant qu'aucune leçon n'est suivie, « Ta prochaine étape » = la 1re leçon. Correctif : une page ouverte par onglet
  s'affiche en haut (router.js).
- **Simplification après le tour de l'appli (13 déc., publié)** — retours de l'utilisateur + revue : leçon détaillée,
  « Voir défiler » / coups / piège joué ramènent l'échiquier à l'écran (`voirPlateau`, cours.js) ; bulle « Bien joué »
  sur l'échiquier ne bloque plus les touchers (board.js, pointer-events none) ; problèmes du parcours débutant hors limite
  du jour tant que l'étape n'est pas faite ; parcours débutant seulement selon le questionnaire (`parcoursPour` :
  pas pour « Gagner des points » / « Préparer un tournoi ») ; S'entraîner : cases « Mes leçons · De mémoire · Réflexes ·
  Problèmes », routine repliée avec « Voir ▾ » ; Apprendre : « Pour aller plus loin » replié (chiffres, téléchargement,
  parties du top, arbre ; s'ouvre seul pour l'arbre) ; codes ECO masqués partout (CSS) ; « anti-trash » → « coups douteux »,
  « Théorie » → « Classique », « fiches » → « variantes » (textes visibles) ; questionnaire : 3 classiques par groupe
  (`CLASSIQUES` dans choix.js, choix éditorial : pas de statistique club disponible hors ligne) + « Voir toutes » ;
  leçon simple : « Ta mission » + lien leçon détaillée au-dessus de l'échiquier, masquée après le 1er coup ; pied de page
  légal seulement sur Accueil, Profil et pages légales ; titres de leçon sur 2 lignes, bulles plus petites, réglage
  « Mode d'aide » raccourci, pas de cadre bleu sur le titre des fenêtres.
- **Pièges / punitions vérifiés « jusqu'au gain » (13 déc.)** — règle voulue par l'utilisateur : une ligne rouge/verte doit
  aller jusqu'à ce qu'on VOIE le gain (pièce prise ou mat), sinon elle n'a pas d'intérêt. Contrôle : matériel en fin de
  ligne (chess.js) + suite Stockfish. Cambridge Springs (gd-orthodoxe, gdrn-cambridge) prolongé jusqu'à 10.Fxc4 Dxg5 ;
  16 lignes prolongées de 1 à 4 coups (letton, Petrov, arche de Noé, Df3 du GDA…) ; 9 punitions faibles (< +1,5,
  seulement « avance de développement ») remplacées par une erreur naturelle qui perd une pièce (vérifiées prof. 18) :
  gd-gda-central (…De7 ? Dxb7), gd-marshall (…Ff5 ? exf5), gd-fg4 (2…Fg4 ? 3.Db3 Cc6 4.cxd5 Cxd4 5.Da4+ : la
  punition attendue de 2…Fg4 est donc Db3), ita-deux-cavaliers-cg5 (4…d6 ? Cxf7), ita-df6 (…d6 ? Cxc7+), lon-d6
  (…Fd6 ? Fxg7), ck-fd3 (5.Cf3 ? Cxe4), ck-gambit-f3 (7.Ce5 ? Fxd1), ck-cg5-ce6 (jusqu'à …fxe6 ?? Fg6#) ; gd-echange et
  gd-polonaise : punition retirée (aucune erreur naturelle trouvée ; gd-echange garde le piège de l'Éléphant). Restent
  ≈ 35 lignes à gros avantage sans gain de pièce immédiat (roi au centre, attaque) dont le texte explique pourquoi.
- **Vidéos de pièges pour Instagram / TikTok (13 déc., à améliorer « au max » avec lui)** — `scripts/videos-pieges.mjs`
  (Playwright + ffmpeg, MP4 1080 × 1920, 30 i/s) rejoue la ligne `piege` d'une fiche vérifiée (chess.js contrôle le mat),
  titre en haut, coup fautif en rouge + phrase, « Échec et mat ! », écran final logo + blitzrefute.com. 4 faites (mat étouffé
  Caro-Kann, Blackburne-Shilling, Englund, sibérien), sans musique (à ajouter dans l'appli). Idées gardées : version courte
  < 10 s, anglais, plus de pièges (88 vérifiés), accroche question (« Tu vois le mat ? ») avec pause, voix / sous-titres,
  flèches, compteur, variantes de fin. Pas de pub payante avant l'ouverture de la vente ; publier d'abord sans payer.
  **Vidéos filmées (ses mains, échiquier en verre, montage par Claude) : plan complet dans `docs/videos-tournage.md`**
  (à reprendre quand il enverra ses vidéos).
  **Vidéo d'accueil en 3D (13 déc.)** : sa vidéo filmée (mat étouffé) reproduite à l'identique en 3D (mêmes plans, zooms,
  rythme), rendue en vidéo muette en boucle ≈ 1 Mo ; plein écran ou cadre à choisir ensemble ; détail dans
  `docs/videos-tournage.md`. En attente de sa vidéo.
  **Montage filmé FAIT (14 déc.)** : piège ck-cg5-ce6 (…h6 ? Ce6 ! fxe6 ?? Fg6#), version 7 validée : éclair du Roi qui
  tombe + « Mat en 8 coups. Comment ? », ouverture en accéléré (phrase fixe), piège à vitesse normale calé sur « My Time »
  (134,95 bpm), « Tu le prends ? », logo. Publier sans son + musique ajoutée dans TikTok/Instagram. Scripts : `docs/montage-filme/`.
  **Comptes TikTok + Instagram (idée gardée le 14 déc., PAS ENCORE — « prochainement »)** : il est prêt à y passer du
  temps ; voix générée par ordinateur (ou la sienne, pas sûr) ; sous-titres FR + anglais ; 1 semaine de pub (≈ 35 €)
  après des publications gratuites (payer la vidéo qui a le mieux marché). Format repéré (vidéo d'un autre compte) :
  échiquier 2D animé, zoom sur la case clé, flèches, étiquettes (« Cf3 ? », « Joue Ce2 ! »), sous-titres mot à mot
  + voix off. À faire : faire évoluer `scripts/videos-pieges.mjs` vers ce format aux couleurs BlitzRefute (verre en option),
  1 vidéo par piège vérifié, 3–5 vidéos / semaine ; s'inspirer du format, jamais copier le style d'un autre compte.
- **Variantes prolongées jusqu'au développement (15 déc.)** — règle voulue par l'utilisateur : une variante « théorie »
  va au moins jusqu'à ce que les grands principes soient faits (pour chaque camp : ≤ 1 pièce mineure non sortie + roque),
  plafond 12e coup (+2 demi-coups pour finir un échange) ; jamais raccourcie ; pièges / loufoques inchangés (« jusqu'au gain »).
  `scripts/outils-fiches/developpement.mjs` : coup Élite le plus joué (≥ 5 parties) > suite ECO > meilleur coup Stockfish
  (candidat gardé si perte ≤ 40 cp). 393 fiches prolongées (+2 792 demi-coups, 94 % Stockfish). « Pourquoi » des
  nouveaux coups : `pourquoi-faits.mjs <rep> --manquants`. Moteur Node parfois bloqué (0 % CPU) : relancer avec `timeout`.
- **Code Pro (13 déc., publié)** : « c'est fait mais rien ne se débloque » → message clair si les variantes Pro n'ont pas pu
  être téléchargées (`problemePro` dans repertoire-data.js, avertissements dans pro.js) ; CI « online » contrôle aussi
  /v1/licence/admin et /v1/pro-content. Chez lui : réglé.
- **Échiquier en verre + piège en 3D (14 déc.)** — comme son vrai échiquier en verre. Réglages → Échiquier « Verre (pièces
  sculptées) » : images `site/pieces/verre/*.webp` rendues depuis « A Beautiful Game » (Khronos glTF samples, CC BY 4.0,
  crédit dans LICENSE.txt, index.html, legal.js), blancs pleins, noirs fumés, pièces élargies (Fou/Roi/Dame bien distincts).
  Fin de leçon avec piège/punition : bouton « Voir le piège en 3D » → `js/piege3d.js` (three.js 0.160 chargé à la demande,
  `data/pieces-3d.json` 545 Ko, hors précache), rendu seulement quand ça bouge, « Passer », orbite au doigt, repli sans
  WebGL ; réglage « Moments en 3D » (`reglages.moments3d`). Lecteur (retour du 14 déc.) : lecture / pause, coup
  précédent / suivant (vrai retour en arrière), début / fin, bande des coups qui défile, texte à chaque coup ; vue
  recentrée à chaque bouton ; le Roi mat ne tombe que vers une case vide (sinon il vacille, rouge). Idée gardée
  (pas encore faite, attendre sa vidéo) : zoom final sur le Roi mat. Maquettes : 3D https://claude.ai/artifact/DTmUvajyLpxseqJe9kka2L,
  2D https://claude.ai/artifact/MbyScWcXVSjH1nTxqVp3Sw. À adapter quand il montrera en vidéo le rendu voulu.
- **Mes parties en onglets (14 déc.)** : Gagnées / Perdues / Nulles / Au temps, 10 par 10 ; boutique : majuscules côté Gratuit.
- **Référencement (13 déc.)** : Search Console fait. Plus tard : pages de pièges (option B conseillée : pièges Pro = nom +
  début seulement), guides « quelle ouverture choisir ».
- **Fait le 6 déc. — retouches design** (maquette https://claude.ai/artifact/QDZmUegibd7U6faPdVwUqQ, toutes validées) :
  en-tête identique partout, 4 boutons ronds EN · ? · panier · ⚙ (le panier remplace « ⚡ Pro » et ouvre la boutique ;
  `#btn-aide` → événement `ouvrir-aide` ; Accueil : `data-m-langue` / `data-m-reglages` cliquent les boutons du haut ;
  ≤ 460 px slogan masqué, ≤ 400 px logo masqué) ; routine à plat (filets, seul « À faire maintenant » a un fond) ;
  « Ta semaine » à plat ; coordonnées d'échiquier plus grandes et grasses ; boutons courts (« C’est parti »,
  « Leçon détaillée », « Activer le rappel », « Ma progression »).
- **Jugement des coups revu (7 déc.)** — retour : « Erreur » affichée sur un simple échange alors qu'on a l'avantage.
  verdict-core.js `classer()` : perte mesurée en chances de gain (courbe logistique, seuils 0,12 / 0,25 / 0,45),
  jamais plus qu'une imprécision si l'on reste ≥ +3 avant et après ; même jugement dans Mes parties (games-core
  `classify(avant, après, camp)`). Partie contre l'ordinateur : un coup jugé faible est re-vérifié par deux calculs
  de 0,9 s depuis la position d'avant (libre / `searchmoves` du coup joué, engine.js). Moteur : si le coup joué était
  parmi les candidats du calcul d'avant, il est jugé sur ce score.
  « Coup de théorie » (theorie-core.js) : un coup connu (base ECO, fiches, Élite ≥ 10 parties et ≥ 5 %) n'est plus
  une imprécision ni une erreur (une gaffe reste une gaffe) ; partie contre l'ordinateur et Moteur. Explication d'une
  prise : « … et aucune de tes pièces ne peut le reprendre tout de suite ». Mes parties : pas encore la théorie.
  « Théorie voisine » (theorieVoisine) : coup théorique si UN coup précédent différait (adversaire d'abord) → phrase
  « Avec …e6 au lieu de …c6 (Gambit Dame refusé…), Fg5 serait un coup de théorie ; ici, il est moins bon. »
- **Ordinateur (9 déc.)** — maquette validée https://claude.ai/artifact/7SSjtNgNFt3GEXoMJ5RR8m ; CSS en fin de
  app.css (bloc « Ordinateur », ≥ 721 px ; téléphone inchangé) : bandeau vert commun sur toutes les pages (logo,
  onglets, EN ? panier ⚙ ; sur l'Accueil il remplace `.m-entete`), contenu sur 1200 px, blocs sans trait à gauche.
  Accueil (joueur régulier) : bande « Ta prochaine étape » pleine largeur + échiquier de la position où mène la leçon
  (`finDeLigne` dans vitrine-core.js, `ligne` exposée par `prochaineEtape`), 3 cartes d'action, bandeau « Ta semaine »
  (`bilanSemaine`). S'entraîner (≥ 1000 px) : routine à gauche (choix pleins sans bordure), prochaine étape + sections
  à droite (360 px). Profil (≥ 1000 px) : Mes progrès à gauche, petits blocs à droite. Suite : désencombrer Apprendre.
- **Apprendre (9 déc., en ligne)** — maquette https://claude.ai/artifact/CcY5hYVL7iXBmeX8ZYq71R : liste de variantes
  (bouton `[data-choisir]`) + fiche (échiquier `plateauHtml`, « Apprendre cette ligne » / « Me tester », onglets Plan ·
  Piège · Punition · Vidéo · Chiffres). Téléphone : fiche plein écran (`‹ Toutes les variantes`) ; ≥ 1000 px : liste
  400 px à gauche, fiche à droite. Code : repertoire-page.js (choisir, fermerFiche, apresListe).
- **Écrans vides (9 déc.)** — maquette https://claude.ai/artifact/Vo9EfmxmLUiQS1KoJMGuoA : Mes parties sans partie
  (`[data-games-vide]`, 3 points + « Où joues-tu ? » + liens ordi / PGN), Profil vide (7 ronds de la semaine, courbe
  en pointillés, « Faire mon 1er problème » = problème du jour), Positions de mes parties vide (`[data-reelles-vide]`).
- **Textes moins techniques (9 déc.)** — maquette https://claude.ai/artifact/W2M65zoKzQPRs163AbWA5B : « l'ordinateur »
  au lieu de « Stockfish » dans boutons/consignes (nom gardé dans les petites lignes de source), « tes ouvertures » au lieu de
  « répertoire », plus de sigles visibles (PGN, CC0, jeton, cadence). Moteur et pages légales inchangés.
- **Revue coup par coup (10 déc.)** — Mes parties : après l'analyse, `revueHtml` (games.js) montre l'échiquier, des
  flèches ‹ › (clavier ← →), une bulle par coup (mes coups : verdict + pourquoi, comme contre l'ordinateur ; coups adverses :
  faute signalée avec ma meilleure réponse et si je l'ai jouée), « Trouve le bon coup toi-même » (seul le coup de Stockfish
  est validé), « Aller à ma prochaine erreur », compteur de mes coups et « Tes leçons de la partie » (pistes). Logique :
  revue-core.js (`notesRevue`, tests/unit/revue.test.mjs) ; `expliquerCoup(..., qui: 'adversaire')`. L'ancien bilan est
  dans « Voir plus ». Suite proposée : le temps (pendule contre l'ordinateur, bilan temps clair), milieu de partie,
  finales (25–30), « Mes points faibles » ; clé de licence Lemon Squeezy avant de vendre.
- **Le temps (10 déc.)** — partie contre l'ordinateur : pendule au choix (Sans pendule · 3+2 · 5+0 · 10+0, gardée dans
  `partie-stockfish` / `cadence`), décompte au dixième, incrément, drapeau (nulle si l'autre camp ne peut pas mater), pas
  de reprise avec pendule, bilan « Ton temps » (total, moyenne, plus longues réflexions). Logique : pendule-core.js
  (tests/unit/pendule.test.mjs). Mes parties : temps de réflexion dans la bulle de chaque coup, phrase « ⏱ » en haut de
  la revue (perdu au temps, plus longue réflexion, moyenne).
- **Finales, points faibles, milieu de partie (10 déc.)** — 18 finales (8 → 18) rangées en 3 groupes repliables (mats,
  pions, Fou/Dame/Tour ; champ `groupe`) : carré gagnant, cases clés, pion de tour, bon / mauvais Fou, pion éloigné, percée,
  mat aux deux Fous (3 niveaux), mat ou pat, Dame contre pion de fou ; toutes vérifiées (`verify-finales.mjs`, prof. 20).
  « Mes points faibles » (Mes parties, `faiblesses-core.js`) : résumé gardé avec chaque analyse (`analyses-v1`.resume),
  top 3 (pièces en prise, cadeaux pas saisis, fautes d'ouverture / de finale, sortie du répertoire, défaites au temps)
  et bouton « Travailler ça dans ma routine » (ajoute les besoins de la routine sur mesure). « Milieu de partie : jouer le
  plan » (S'entraîner, `milieu.js` / `milieu-core.js`, clé `milieu-v1`) : fin de ligne d'une fiche de mes ouvertures, plan +
  cases clés entourées, mon coup jugé par Stockfish (expliquerCoup), suite du moteur (`e.suite`), puis partie contre
  l'ordinateur.
- **Suite (10 déc.)** — 22 finales (+ pions liés, pion passé protégé, roi actif, Tour contre Fou : le bon coin).
  Points faibles : « Mats ratés » (analyse : champ `mate` des évaluations ; mat forcé avant mon coup, plus après).
  Milieu de partie : 5 leçons par thème (`milieu-themes.js` : centre fermé, pion isolé, colonnes ouvertes, majorité,
  roques opposés) ; exemples = fiches de mes ouvertures dont le texte FRANÇAIS nomme le thème (motif), puis la position
  à jouer. Débutants : « Mat ou pat ? » en bonus de l'étape « mats de base » (FINALES_BONUS) et juste après les
  mats de base dans la routine ; parcours terminé → « Et maintenant : le milieu de partie » (jouer le plan). Tuile « Plus » :
  « problèmes, finales, milieu de partie ». Milieu en gratuit : sans limite par jour, fiches gratuites seulement, lignes
  « N positions gratuites · M avec Pro ». Problèmes : mémoire des déjà-vus portée à 5000 (`VUS_MAX`, problemes-core.js). Problèmes par thème : « Sans fin » par
  défaut (`pbN` 0 → série jusqu'à « Terminer » ; en gratuit jusqu'à la limite du jour), 5 / 10 / 20 toujours au choix. Reste à faire (par lui) : variable `PAYMENT_URL`, clé de licence.
- **Visite débutant / joueur < 1000 (10 déc.)** — corrections : « Ta prochaine étape » et « Ma première leçon » ouvrent
  DIRECTEMENT la leçon conseillée (`lancerPremiereLecon`) ; liste des leçons allégée (plus de code ECO, ni « maîtrise 0 % »,
  ni barre vide ; fréquence seulement en tri « plus jouées ») ; **tout ce qui est Pro est replié** : leçons (« 🔒 N autres
  leçons avec Pro »), Apprendre (dernier groupe « N autres variantes avec Pro »), thèmes du milieu, « Positions de mes
  parties » ; bulles de 1re visite seulement si leur cible est à l'écran ; fin de leçon : le piège montre les coups à partir
  de l'écart avec la ligne jouée. Questionnaire : rien coché d'office (temps et cote obligatoires), brouillon gardé
  (`choix-brouillon-v1`, reprise à l'étape quittée). Parties collées : message « hors de tes ouvertures » selon les
  ouvertures choisies ; couleur demandée quand ni pseudo ni nom retenu (`mes-parties.noms`, 5 au plus ; fini la devinette
  d'après 1.e4) ; parties gardées sur l'appareil (`parties-collees-v1`, 50 au plus). « Je ne connais pas les règles »
  et la boutique : inchangés (choix de l'utilisateur).
- **Déménagement sur blitzrefute.com (12 déc.)** — domaine acheté chez Cloudflare, branché (apex + www) sur le Worker de fichiers statiques `blitzrefute` (`site-cf/wrangler.toml`, publié par le job « pages » après les tests). www → apex (script de tête d'index.html). L'ancienne adresse GitHub Pages ne sert plus que `dist-gh/` (`scripts/demenagement.mjs`, sources `site-demenagement/`) : sans données → redirection ; avec données → « Emporter mes données » (chiffrées, code à usage unique via /v1/sync, puis `#/demenagement/<code>` sur le nouveau site : `recupererDemenagement` dans sync.js, import puis effacement) ; service worker qui efface l'ancienne appli. CI « online » vérifie https://blitzrefute.com/. analyticsHost = blitzrefute.com (vérifier dans Cloudflare Web Analytics). **Paiement : Lemon Squeezy ferme (inscriptions closes le 16/11/2026, fin le 31/03/2027) → Stripe Managed Payments choisi** (Paddle en secours) ; licences à générer par le Worker. Pages publiques rebranchées (61 pages, SITE_URL = blitzrefute.com, sitemap.xml + robots.txt, design vert + crème, polices locales ; PAGES_PUBLIQUES=0 pour couper). Search Console : à faire par l'utilisateur (propriété Domaine, vérif. Cloudflare, sitemap). **Dépôt privé préparé (12 déc.), bascule REPORTÉE** (choix de l'utilisateur : passer en privé juste avant d'ouvrir la vente, après le verrou Pro). Minutes GitHub limitées en privé (2 000/mois, pas de paiement) → revérification Stockfish en cache ; e2e CI et collecte Élite toutes les 30 min seulement tant que le dépôt est public (bascule automatique via `github.event.repository.private`) ; Élite relance deploy.yml ; ELITE_LIVE_URL = blitzrefute.com/data/elite.json. Suite, verrou Pro, Stripe, mentions légales.
- **Verrou Pro (12 déc.)** — le site publié ne contient plus le contenu des fiches Pro : `npm run build` sépare
  `data/repertoire.json` (fiches gratuites complètes + aperçus `pro: true` avec coups, noms, `aPiege` / `aPunition` /
  `aVideo`) et retire les sources des fiches de dist/ (`scripts/pro-content.mjs` ; `FULL_CONTENT=1` = complet, utilisé par
  les e2e). Le contenu Pro (`worker/src/pro-content.json`, généré) est servi par le Worker (`GET /v1/pro-content`) contre
  un jeton de licence (`worker/src/licences.js`, Durable Object `LicenceStore`) : clé `BR-XXXX-XXXX-XXXX-XXXX` créée après
  contrôle du paiement Stripe (`POST /v1/licence/achat`, retour `?session_id=…`), **jamais affichée** (choix de
  l'utilisateur : la clé ne doit pas circuler ; gardée dans l'appareil pour renouveler le jeton), **3 appareils** par achat, jeton
  30 jours renouvelé seul. Autre appareil : l'acheteur écrit au support ; il crée un **code d'activation à usage unique**
  (7 jours) dans la boutique → « Gérer les achats (administratrice) » (visible après son code Pro ; chercher par e-mail,
  code pour un nouvel appareil, offrir un accès, libérer les appareils, désactiver). Site : `licence.js`, `repertoire-data.js`
  (`chargerRepertoire`, fusion, copie hors connexion en Cache API) ; fiche encore en aperçu = jamais ouverte (`fichesApercu`).
  Sans `STRIPE_SECRET_KEY`, l'achat répond « paiement pas encore ouvert ».
- **Retouches (12 déc.)** — vitrine sans le bloc final « Ton premier piège t'attend » ; problèmes du parcours débutant comptés dans la limite gratuite (15/jour) ; Je découvre : bouton « ‹ Retour » (page d'avant). Appli Lichess : n'ouvre que /training/<id>, études, tournois, profils (pas Storm ni thèmes).
- **Anti-trash rangé (10 déc.)** — Apprendre → Anti-trash : dans chaque partie (à punir, atypiques, pièges), un groupe
  repliable par ouverture (`trash-groupe`, le premier ouvert), fiches Pro dans un volet replié en fin de groupe.
  « Voir la fiche » depuis l'Anti-trash ouvre la fiche (vue de son ouverture, groupe ouvert ; retour « ‹ Retour à
  l'anti-trash », `retourTrash`). Échiquier (Moteur) : bouton « ‹ Retour : <page> » quand une ligne / partie y est
  ouverte depuis une autre page (`noterRetour`, main.js), effacé si on part par les onglets.
- **Boutique (9 déc.)** — vraie page `#/boutique` (`afficherBoutique` dans pro.js) : panier, ⚙ Pro et « Tarifs » y mènent.
  Lien de paiement = variable du dépôt `PAYMENT_URL` (Settings → Secrets and variables → Actions → Variables), passée au
  build par deploy.yml ; vide = « Le paiement en ligne ouvre bientôt ». La fenêtre Pro reste pour les contenus verrouillés.
- **Accueil vitrine (9 déc.)** — maquette validée https://claude.ai/artifact/2L6xwAoxBqAm6wEJqvY6oC : pour un nouveau
  visiteur (aucune ouverture choisie), `#/maison` affiche une page vitrine (`MaisonPage.showVitrine`) : « Gagne tes
  parties en blitz et en rapide. », « Commencer gratuitement », piège de Légal joué tout seul sur l'échiquier de
  l'appli (`vitrine-core.js`, contrôlé par tests/unit/vitrine.test.mjs), chiffres réels (lignes lues dans
  repertoire.json), 3 étapes, 3 atouts, Gratuit / Pro (prix lu dans `LEGAL.prix` = 29 €, confirmé le 9 déc.), appel
  final. Joueur avec ouvertures choisies : l'accueil « Ta prochaine étape » inchangé. Suite du plan « site vendable » :
  ordinateur aussi beau que le téléphone, Apprendre désencombré, états vides engageants, textes moins techniques,
  vraie page boutique (lien « Tout comparer » → fenêtre Pro en attendant le lien de paiement).
- **Relecture des textes terminée** (`chess-pedagogy`, 6 déc.) : partie contre l'ordinateur, la réponse
  adverse est décrite (ce qu'elle prend / attaque, reprise possible ou non : faits chess.js) ; tournures simplifiées
  d'explain-free et hints ; lexique « mots simples » +15 mots (aile Dame, rupture, paire de Fous, pion isolé…), appliqué
  aussi au plan / à la structure des fiches. Fiches relues et corrigées (FR + EN) : italienne, londres, ck, sicilienne,
  francaise, scandinave, puis les 23 autres (≈ 70 phrases corrigées : faux clouages, pions isolés ou « de plus »
  inexacts, matériel « pièce contre pion », colonnes semi-ouvertes…). Suite : au choix de l'utilisateur.
- Fait le 6 déc. (après les corrections) : leçon simple, la phrase du coup juste sous l'échiquier après « Bien vu ! » ;
  Accueil « Le problème du jour » (page titrée « Problème du jour », lien `#/defi/<id>/p/jour`, suivants `/suite`).

- Petits défis courts (côté ludique) ; refaire un « tour en nouveau client » après ses retours (audit des niveaux
  fait le 5 déc. ; l'appel à Lichess quand la banque d'un niveau est épuisée reste à vérifier sur le site en ligne).
- Contrôle Chess.com du déploiement en simple avertissement (s'il le demande).
- Plus tard : « Les règles en 10 minutes » ; variantes d'analyse séparées de la partie réelle ; réclamation de nulle /
  abandon ; option multithread (après test Safari iOS) ; ≈ 50 fiches encore sans vidéo.
- Projet futur séparé (nouveau dépôt) : boutique de créations faites main.

## Repères

- Pseudos de l'utilisateur : Lichess **LeugiMC**, Chess.com **QG_Miguel**.
- `/frontend-design` existe dans le catalogue Anthropic (à activer par l'utilisateur) ; `/ui-ux-pro-max` introuvable.
- Environnement cloud : la mémoire de conversation est plafonnée à 400 000 tokens (réglage Anthropic, constaté le
  2026-12-03) → garder ce fichier court, un chantier par session.
- **Apprendre à jouer : monde 1 (19 déc., maquette https://claude.ai/artifact/9GDJhvDM7SY7gdrXhxkWQo)** — pour qui répond
  « Je ne connais pas encore les règles » (sinon jamais montré) ; gratuit, même texte pour tous, **aucun chiffre de niveau**
  (son choix) : marche du pion (2e rangée, double pas après le monde 1, … Dame après le monde 5). `mondes-core.js` (contenu,
  exercices tirés au hasard et justes par chess.js, étoiles, révisions conseillées 1/3/7 j, « maîtrisé » ♔ après 2 révisions
  réussies, examen 20 exercices ≥ 80 % puis bataille de pions contre un adversaire simple), `mondes.js` (#/regles,
  #/regles/<n>). Monde 1 « Les pièces » : 12 cours. Mondes 2 à 5 : faits (voir plus bas). Fin des 5 mondes →
  « Créer ma routine » → questionnaire sans la question du niveau. « Je connais déjà les règles » → questionnaire. Clé `mondes-v1`.
  Retours du 19 déc. : 5 à 7 exercices par cours (au lieu de 12), nouveau jeu « touche toutes les cases où elle peut aller »
  (+ « Vérifier »), la page ne remonte plus à chaque exercice, écran vide corrigé (pion posé sur la 1re / 8e rangée faisait
  planter chess.js), roque : plus de cas invisible (« le roi a déjà bougé ») et une explication après chaque réponse.
- **Monde 2 « Le roi » (19 déc.)** — 8 cours : l'échec, sortir de l'échec (fuir / prendre / se protéger, chaque façon
  demandée à part), cases interdites du roi, l'échec et mat, mat en un coup (40 positions de vraies parties, banque Lichess
  CC0, ≤ 1200, `js/mondes-mats.js` GÉNÉRÉ par `scripts/mondes-mats.mjs`, échiquier tourné quand on a les Noirs), le pat,
  les parties nulles (matériel insuffisant : chess.js), mater avec la dame. Épreuve : mat roi + dame contre le roi seul de
  l'ordinateur (il prend la dame non protégée, sinon garde le plus de cases), 40 coups au plus, pat = nulle → « Rejouer ».
  Épreuves de fin de monde réunies dans `EPREUVES` (mondes.js). 
- **Arrivée animée des mondes (19 déc., maquette https://claude.ai/artifact/YBVwNT8MA9wk9gSANQ587Q, idées 1 + 2)** — une seule
  fois (`mondes-v1.introVue`) : l'échiquier se pose case par case, le pion tombe sur e2, Miguel présente le voyage, « C'est
  parti ». Parcours : colonne de l'échiquier (rangées 1 à 8) à gauche des mondes (monde 1 en bas), le pion monte jusqu'à sa
  rangée, la Dame brille en haut, le monde en cours pulse avec « Commencer / Continuer ». Fin de monde : on revoit la colonne et
  le pion avance (double pas après le monde 1) ; `mondes-v1.rangeeVue` évite de rejouer la montée. Ensuite : mondes 3, 4, 5
  d'affilée (l'utilisateur testera tout à la fin).
- **Mondes 3, 4, 5 (19 déc.)** — tout est tiré au hasard et vérifié par chess.js (aucune évaluation). Monde 3 « Ne rien
  donner » : 6 cours (qui est attaqué, défendue ou en prise, mettre à l'abri, pièces gratuites, échanges, vérifier avant de
  jouer) ; épreuve : 12 coups sans perdre de matériel (l'ordinateur ne prend que les pièces non défendues). Monde 4 « Bien
  commencer » : 4 cours (centre, sortir ses pièces, roquer tôt, les 3 conseils ; positions de début jouées par chess.js) ;
  épreuve : 2 cavaliers + 2 fous sortis et roque en 12 coups, rien donné. Monde 5 « Les coups qui gagnent » : 5 cours
  (fourchette, clouage, mat du couloir, mat de l'escalier, tout ensemble) ; épreuve : mat de l'escalier (deux tours) en
  40 coups. Après le monde 5 : « Ton pion devient une Dame » → questionnaire. Attente : retours de l'utilisateur, qui
  refait tous les mondes d'affilée.
- **Réorganisation des mondes (19 déc., demande de l'utilisateur)** — roque et prise en passant passent du monde 1 au monde 2
  (après « Les cases interdites » ; les étoiles déjà gagnées suivent, migration dans `lire()`), nouveau cours « Comment finit
  une partie » (monde 2), monde 4 : Miguel présente les 3 principes de l'ouverture (centre, développement, roi à l'abri) et
  pourquoi le centre (cavalier : 8 cases au centre, 2 dans le coin), nouveau cours « Le mat du berger » (le faire / l'empêcher).
  Mondes : 10 · 11 · 6 · 5 · 5 cours.

- **Monde N sans faute dans la routine (19 déc., demande de l'utilisateur)** — après les 5 mondes (`mondes-v1.fini`), la
  routine du jour commence par « Monde 1 sans faute » (#/regles/jour : 10 exercices du monde, sans aide, tout juste). Réussi →
  `mondes-v1.sansFaute[n] = date`, bloc `monde` coché ; le lendemain, monde suivant ; raté → il revient (retente possible).
  Les 5 réussis → le bloc disparaît (`blocMonde` dans routine-core.js, `mondeSansFaute` dans mondes-core.js).
  Suite prévue : sons et transitions discrets (« que l'appli vive, sans faire appli de clown ») — maquette d'abord.
- **Sons, transitions et « Monde validé » (19 déc., maquettes https://claude.ai/artifact/NGq83g2xmHQBvfBa6UMqBE et
  https://claude.ai/artifact/WNTQApFMqJhTvm8menaGYY, tout validé)** — sons.js : etoile, valide, monte, dame, coche, journee,
  monde ; erreur adoucie (une note). Mondes : son + case verte (`board.flashOk`) / tremblement (`board.trembler`) à chaque
  réponse, exercice suivant par la droite, étoiles une à une, son à l'examen réussi et à l'épreuve gagnée. Fin de monde =
  `renderMondeFini` (#/regles/valide/<n> pour le revoir) : coche, étoiles (moyenne des cours), pion qui monte, Miguel +
  récap du monde suivant (`RECAPS`), le monde suivant arrive par la droite. Routine : « tic » au bloc coché, 3 notes à la
  journée complète. Fenêtres qui montent du bas. Tout coupé par « Sons » / moins d'animations.
- **Idée notée (19 déc.) : jouer en ligne contre des inconnus** — choix de l'utilisateur : passer par Lichess (le joueur connecte
  son compte Lichess, cherche une partie depuis l'appli, partie jouée sur Lichess puis analysée dans Mes parties), en option.
  Pas de salle de jeu maison (trop peu de joueurs connectés). Avant de coder : vérifier dans la doc de Lichess que leur outil
  le permet, puis maquette.
- **Ouvertures surprises (19 déc.)** — rangée à part de l'onglet Apprendre (fond sauge, défile de côté, Noirs/Blancs alternés),
  toujours visible, hors écran de choix, hors routine / révisions / « Coups douteux » : groupe `surprise` de meta.js
  (Stafford, Halloween, Fegatello, Englund, Blackburne-Shilling, Budapest ; 3 fiches chacune, toutes gratuites, pièges et
  mats vérifiés Stockfish 18, FR + EN, « Pourquoi » complets). `filtrerData` ajoute `surprises` aux fiches sans toucher à
  `choisis`. À suivre : ses retours, d'autres ouvertures surprises (ex. Gambit Alien) si ça plaît.
- **Débutants contre l'ordinateur (20 déc., d'après l'étude des avis de débutants)** — niveau 0 « Découverte » (Skill 0 +
  un coup sur deux au hasard, `coupOrdi`), choisi par défaut pour qui a commencé les mondes (`niveauOrdi`, training.js) ;
  niveaux 0 à 2 sans chiffres (`sansChiffres`) ; coup refusé expliqué dans une bulle claire de Miguel, sans rouge ni son (`interdit-core.js`, option
  `expliquer` du Board, activée dans la partie contre l'ordinateur). Indice et « Reprendre mon coup » existaient déjà.
  Pistes restantes (selon le retour du test débutant) : Miguel plus discret en option, message de progrès après une
  défaite, coups interdits expliqués aussi dans les mondes, jeu en ligne seulement après les mondes.
- **Retours du test débutant, mondes 1-2 (20 déc.)** — défilement possible en touchant l'échiquier (sauf en glissant une
  de ses pièces : `touch-action`) ; « tu joues les Blancs, en face de toi » (cours L'échiquier) ; cavalier : étoiles proches
  (`ecart`) ; pion : exercices simples (`exPion`), « en biais seulement pour prendre » ; sortir de l'échec : toutes les
  façons justes (`sortir`), Miguel dit laquelle ; roque : phrase simple ; coups refusés expliqués dans les exercices
  « coup » des cours ; monde 2+ : « Petit rappel du monde précédent » (`rappelDe`, avant le 1er cours) + antisèche ;
  mat avec la dame : exercices « rois face à face » ; épreuve : départ corrigé (le roi noir était en échec !) + bouton
  « Aide » (`aideMat`, règles chess.js, mat en ≈ 11 coups). Pièces « Verre » : roi (grande croix), dame (perles),
  fou (fente, un peu plus petit) retouchés en 2D (`scripts/outils-pieces/retouche-verre.py` ; la 3D du piège inchangée) ;
  cours du monde 1 : la pièce saute sur quelques cases (`casesDemo`, `animerCases`), puis tous les points ; toucher
  l'échiquier rejoue (maquette validée https://claude.ai/artifact/TKij1efyQ8Jhrn2kWaHXDe).
- **Idée gardée (vue chez un concurrent, `docs/concurrents.md`)** : « Ligues » = classement de la semaine.
- **Retours du test débutant, mondes 3 à 5 (21 déc.)** — animation des cours du monde 1 qui sortait de l'échiquier
  (CSS `inset`) ; plus de pièce présélectionnée dans les exercices d'étoiles (on touche sa pièce, comme à l'examen) ;
  « Tu joues les Blancs / les Noirs » en tête de chaque explication et exercice ; erreur à l'examen : bon coup + pourquoi
  affichés, bouton « Refaire » (la 1re réponse compte) partout ; échanges comptés en entier (`bilanPrises` / `gainCoup` :
  prises seulement, générateur interne de chess.js pour la vitesse) pour Mettre à l'abri, Pièces gratuites, Bonne affaire
  (positions où le calcul simple est le vrai bilan, jamais égal), Vérifie ; vrais clouages (`clouage` : une seule pièce
  noire n/b/r entre la pièce et le roi, pas d'échec) ; mat de l'escalier en 1 = vraie géométrie (tour qui garde la rangée
  voisine, l'autre monte) ; cavalier au bord jamais « bon coup » ; épreuve « Bon début » : pièce échangée = sortie, règle
  « gagné dès que c'est fait », message qui dit ce qui manquait ; « Défendue ou en prise ? » réexpliqué en 4 écrans
  (flèche rouge / verte) ; après les 5 mondes + questions : Accueil au lieu d'une leçon d'ouverture.
- **Pièces « Verre » sur tous les styles d'échiquier (21 déc.)** : board.js charge `pieces/verre/<clé>.webp`, règles CSS
  des pièces Verre sans condition de style ; couleurs des cases inchangées.
- **Miguel adversaire + nouveau parcours débutant (21 déc., maquette https://claude.ai/artifact/ET3gz3k3imEYiywwCLwfaJ)** —
  l'ordinateur s'appelle Miguel partout (`miguel-core.js`) : 6 versions (tranquille 0-1, joueur 2-3, sérieux 4-5, en
  tournoi 6-7, redoutable 8-9, à fond 10), cartes sur l'écran « Contre Miguel », tête + bulle au-dessus de l'échiquier,
  phrases jamais moqueuses, « Pièces données » comptées (`estDonnee`, échanges en entier) ; version suivante débloquée
  quand la précédente est « tenue » (≥ 10 coups, 0 pièce donnée, pas perdu ; qui jouait déjà à un niveau le garde) ;
  partie libre jusqu'au bout. Nouveau parcours (#/parcours, `parcours.js` / `debutant-core.js`, clé `debutant-v1`) :
  9 étapes × 3 temps (idée 2-3 écrans vérifiés par chess.js ; 5 problèmes faciles de `parcours-problemes.json` ;
  match contre Miguel en mode `match` du runner : 20 coups, ou mat avec une Tour, ou faire une Dame ; validé sans pièce
  donnée et sans avantage perdu, calcul Stockfish de fin ; bilan étoiles + meilleur moment + moment à revoir).
  Étape 9 : ouvertures proposées par le conseiller (réglé pour débuter). L'ancien parcours (9 étapes de problèmes,
  « mats de base ») n'est plus affiché : S'entraîner montre une carte qui mène à #/parcours.
- **Morceau 3 (21 déc.)** : nouveau joueur débutant (`parcoursPour`) = questionnaire en 3 étapes (niveau, objectif,
  compte), « C'est parti : mon parcours » → #/parcours ; 2 ouvertures simples enregistrées d'office (`auto`, `choixAuto`),
  remplacées par celles acceptées à l'étape 9 (« Je préfère choisir moi-même » → #/ouvertures). Joueur confirmé : inchangé.
  « Pièces données » par partie contre Miguel (`miguel-v1.parties`, 50 dernières, ≥ 5 coups) : catégorie `don` de
  Mes progrès (courbe qui doit descendre, record = minimum, 3 badges « sans rien donner »).
- **Page cachée Testeur (21 déc.)** : `#/testeur` (sans lien) — chaque bouton efface la progression de l'appareil
  (secrets, Pro, langue gardés) et place directement : monde N (début ou tous les cours + examen), 5 mondes finis,
  « Monde sans faute », étape du parcours (idée / problèmes / match, parcours fini), joueur confirmé, Miguel débloqué.
- **Check-up affichage débutants (22 déc.)** — robot Playwright (390 et 320 px) sur Testeur : mondes 1-5 (tous les cours, examens),
  parcours 9 étapes, Contre Miguel, pages principales. Corrigés : carte du monde en cours écrasée (titre/texte qui débordaient, bouton
  « Commencer » passe sous le texte), page des mondes finis 8 px trop large (animation d'arrivée en translateX → translateY,
  `#page-regles` overflow-x clip), nom de la marque sous « EN » et onglets du bas sur petits téléphones (≤ 360 px).
  Tablette / ordinateur (768, 1024, 1366, 1920 px) : en-tête qui débordait sur tablette (721–1100 px : logo seul ; ≤ 880 px :
  onglets sans icônes) ; échiquier des mondes limité à la hauteur de l'écran sur portable (bouton « Suivant » visible).
- **Relecture « débutant total » : 17 corrections (23 déc.)** — coups écrits aussi en mots dans le parcours et contre Miguel
  débutant (`js/notation-core.js` : « De7 (la dame va en e7) » ; Miguel l'annonce au 1er écran de l'étape 1) ; barre
  d'avantage cachée pendant les matchs mat2 / cachee ; « garde la partie équilibrée » ; monde 1 : nouveau cours « Installer les
  pièces » (après le pion) ; « points » au lieu de « matériel » (monde 3) ; petit / grand roque ; compter attaquants / défenseurs ;
  étape 7 : relier les tours, colonne ouverte (et pourquoi), pièce la moins bien placée ; berger, clouage reformulés ; noms de
  pièces en minuscules (parcours, explications de coups) ; « Les 3 principes de l'ouverture » partout ; plus d'« ordinateur »
  après Miguel ; Stockfish expliqué dans le bilan ; niveaux expliqués sans jargon.
- **Un match différent par étape du parcours débutant (22 déc., maquette https://claude.ai/artifact/LprD2jShNbYwu4RQL5AFaM)** —
  `js/match-parcours-core.js` (chess.js) : étape 2 « menace » (ses pièces mises en prise par Miguel, parées ou non, liste en
  direct ; 3e étoile = toutes parées), étape 3 « cachee » et étape 8 « mat2 » (départ d'une vraie position Lichess CC0 tirée au
  hasard parmi 8, `parcours-problemes.json` → `matchs` ; étoiles : bon 1er coup / rien donné ou mat / avantage gardé ou sans
  indice), étape 7 « plan » (Cavaliers, Fous, roque avant le 10e coup, liste cochée en direct). Bilan : « Miguel peut répondre… »
  (prénom de l'adversaire au lieu de « L'ordinateur », `coup-partie-core.js` qui = prénom).
- **Amis en personnages (22 déc.)** : `js/amis-core.js` + `prof.js` (option `perso`). 1er ami : **Dimitry** (maquette validée
  https://claude.ai/artifact/MJExFQf3dE8VdiRuMnZApy : chignon, lunettes fines, petite barbe, écarteurs carrés dorés, pull taupe).
  Rangée « Tes amis » sous les 6 Miguel (« Contre Miguel ») ; niveau 0 + 3 coups sur 4 au hasard (≈ 400 Elo voulu), « niveau inspiré de
  Dimitry » ; joue d'office Gambit dame (Blancs) / Sicilienne (Noirs) puis Stockfish ; annonce « Ok, moi je joue le Gambit dame / la Sicilienne ! » en jouant le coup (jamais au début) ; pas de « tenue ». Accord de l'ami : à la
  charge de l'utilisateur. Livre = ses vrais coups (935 parties publiques Chess.com, accord donné ; workflow amis.yml imprime le JSON dans le journal,
  puis `node scripts/amis-livre.mjs dimitry <json>`), tiré au sort selon les fois, 1.d4 2.c4 / 1.e4 c5 imposés.
  **Vincent** (Chess.com Airwools, accord donné) : cheveux relevés, barbe de quelques jours, bouc, nez fort, pull noir ;
  niveau 3 (un peu au-dessus de l'utilisateur, ≈ 1000 Elo) ; ses vrais coups seulement (47 parties rapides : 1.d4 / 1.e4, 1…e5 / 1…d5), rien d'imposé.
  Ajouter un ami = un dessin dans PERSOS (prof.js) + une entrée AMIS (+ IMPOSES et livre si ses parties sont fournies).

## Pays visés (idées notées le 23 déc., pas commencé)
- Préalable : le paiement à 29 € n'est **pas encore ouvert** (24 déc. : Stripe pas branché) → à faire en tout dernier (choix de l'utilisateur), puis le prix en roupies.
- **Inde d'abord, en anglais** (déjà traduit) : prix Pro en roupies plus bas que 29 € (2e lien de paiement Stripe en INR ;
  Worker : accepter les deux liens ; site : prix ₹ si fuseau Asia/Kolkata ou pays IN), test sur petit Android.
- **Espagnol ensuite** (Espagne + Amérique latine, espagnol neutre, « tú ») : préparer le code pour une 3e langue, puis
  interface + leçons gratuites, autres leçons, « Pourquoi » en dernier ; relecture par des joueurs hispanophones.
- Hindi / tamoul plus tard si l'Inde démarre.

