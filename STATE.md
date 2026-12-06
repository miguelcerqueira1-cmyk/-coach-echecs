# STATE.md — BlitzRefute : état actuel et suite prévue

Lu au début de chaque session (voir CLAUDE.md). **Fichier volontairement court** (≈ 100 lignes) pour économiser la
mémoire de conversation : ne garder ici que l'état actuel, les décisions encore valables et la suite prévue.
Une étape terminée → la résumer en 1 à 3 lignes ici ; le détail ancien va dans `docs/STATE-historique.md`
(historique complet jusqu'au 2026-12-03, à lire seulement pour retrouver une date, une raison ou un détail technique).

## Où on en est (2026-12-06)

- **Tout est sur `main` et en ligne** (dernier chantier publié : « partie contre l'ordinateur ludique », 2026-12-05).
  Tests locaux : 230 unitaires + 125 e2e au vert. Seul échec connu du déploiement : le contrôle du site publié
  « @online import Chess.com réel » (réseau GitHub ↔ Chess.com) ; **l'import marche chez l'utilisatrice**.
- **Contenu** : 29 répertoires, **574 fiches** vérifiées par Stockfish (profondeur 18), toutes traduites, « Pourquoi ce
  coup ? » pour les 29 (terminé le 2026-11-28). Fiche sm-siberien (6…Dc7 7.De2) gardée telle quelle : ne plus la signaler.
- **Cible** : « je connais les règles → ≈ 1500 Elo », Blitz et Rapide. « Tu connais les règles ? » au 1er lancement
  (non → leçons gratuites de Lichess).

## Fait récemment (résumé ; détail dans l'historique)

- **1er–3 déc.** (détail dans `docs/STATE-historique.md`) : refonte (thèmes Forêt / Vert nuit, Accueil unique,
  « Je découvre », leçon simple, Carnet tactique) ; nouveaux joueurs (questionnaire, routine sur mesure, parcours
  débutant, niveaux réglables, banque locale de problèmes) ; appli allégée ; Mes progrès (Profil : ne rien changer).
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

## Décisions et principes encore valables

- Garder la structure de base de l'appli (questionnaire via « Commencer », mêmes écrans et parcours).
- **Maquette AVANT tout changement de design** ; tout en français ET en anglais ; un chantier à la fois ; une seule
  mise en ligne par chantier, après tous les tests.
- L'utilisatrice autorise à enchaîner fiches → Pourquoi → tests → publication sans attendre sa validation pour le
  contenu des ouvertures (résumé simple ensuite).
- **Vente** (décidée le 2026-10-26) : 29 € accès à vie, paiement Lemon Squeezy, ouverture seulement avec le statut
  micro-entreprise. Avant de vendre : hébergement Cloudflare Pages + dépôt privé + vrai verrou côté Worker (branche
  `licences-pro`, à adapter aux 29 répertoires), pages légales, achat test. Protection Pro actuelle = côté navigateur
  seulement ; GitHub Pages interdit l'usage principalement commercial.
- Explications Claude inactives tant que `ANTHROPIC_API_KEY` et `COACH_ACCESS_CODE` ne sont pas dans les secrets
  GitHub (choix de l'utilisatrice, payant à l'usage) ; l'explication gratuite marche sans.
- Élite : le workflow planifié est désactivé par GitHub après 60 jours sans commit sur `main`.

## En attente de l'utilisatrice

- Micro-entreprise (SIRET → pages légales) ; nouveau nom de domaine BlitzRefute chez Cloudflare (puis remettre les
  pages publiques, débranchées) ; réponse de Lichess sur l'usage commercial.
- Ses retours au téléphone sur les changements du 5 décembre : niveaux tenus dans la durée, bulle « bon coup / erreur »
  après chaque coup contre l'ordinateur, piège de la routine, fin de routine automatique.
- Retour de la personne qui teste le parcours débutant (si trop dur : 3 problèmes au lieu de 5, exemple résolu avant
  chaque étape, indice dès la 1re erreur).

## Prochaines étapes possibles (à décider avec elle)

- Petits défis courts (côté ludique) ; refaire un « tour en nouveau client » après ses retours (audit des niveaux
  fait le 5 déc. ; l'appel à Lichess quand la banque d'un niveau est épuisée reste à vérifier sur le site en ligne).
- Contrôle Chess.com du déploiement en simple avertissement (si elle le demande).
- Plus tard : « Les règles en 10 minutes » ; variantes d'analyse séparées de la partie réelle ; réclamation de nulle /
  abandon ; option multithread (après test Safari iOS) ; ≈ 50 fiches encore sans vidéo.
- Projet futur séparé (nouveau dépôt) : boutique de créations faites main.

## Repères

- Pseudos de l'utilisatrice : Lichess **LeugiMC**, Chess.com **QG_Miguel**.
- `/frontend-design` existe dans le catalogue Anthropic (à activer par l'utilisatrice) ; `/ui-ux-pro-max` introuvable.
- Environnement cloud : la mémoire de conversation est plafonnée à 400 000 tokens (réglage Anthropic, constaté le
  2026-12-03) → garder ce fichier court, un chantier par session.
