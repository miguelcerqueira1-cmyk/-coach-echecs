# Vidéos de pièges filmées (mains + montage) — plan gardé le 13 déc. 2026

Idée validée par l'utilisatrice : vidéos vives pour Instagram / TikTok, ses **mains seulement** (pas de visage) jouant sur
son **échiquier en verre** (échiquier de déco, sans lettres ni chiffres), coupes rapides, texte à l'écran, passages animés
(`scripts/videos-pieges.mjs`, à rendre plus vifs : zoom sur le coup fautif, flash rouge, secousse au mat). **Elle envoie ses
vidéos dans la conversation, Claude fait le montage** (ffmpeg). Musique : choisie par elle dans TikTok / Instagram à la
publication (sons autorisés) ; le montage garde le son des pièces et des coupes sur un rythme rapide.
Ordre du montage : **on commence par le mat** (accroche), puis toute la partie en coupes rapides, « Erreur ! » /
« Tu vois le mat ? », animation qui explique (pion e7 cloué par la Dame e2), Roi couché, écran final (logo, blitzrefute.com, Gratuit).

## Premier piège : le mat étouffé (Caro-Kann)
1.e4 c6 2.d4 d5 3.Cc3 dxe4 4.Cxe4 Cd7 5.De2 Cgf6 ?? 6.Cd6#  (fiche `ck-karpov`, vérifiée)

## Préparation
- Tissu foncé sous l'échiquier en verre (les pièces ressortent) ; case claire en bas à droite (« blanc à droite »).
- Téléphone en vertical, lumière du jour sans soleil direct (reflets du verre) ; vérifier qu'aucun reflet ne montre son
  visage ou la pièce ; rien de personnel dans l'image ; garder le son.
- Repères sans coordonnées : colonnes a→h de gauche à droite côté Blancs (e = Roi, d = Dame), rangées 1→8 depuis elle ;
  scotch de peintre avec les lettres hors champ si besoin. Elle peut suivre la vidéo animée du mat étouffé (mêmes coups,
  Blancs en bas) et l'image « position avant le mat » (capture de la vidéo à 9,5 s).
- Elle joue les deux camps sans bouger : main droite = Blancs, main gauche = Noirs, rythme blitz, 1 s entre les coups.

## Prises
1. **Toute la partie vue du dessus** (téléphone fixé, ex. pile de livres) : position de départ → … → Cd6 mat → Roi noir
   couché. À faire 2 fois.
2. Gros plan au ras de l'échiquier : la Dame va en e2 (position après 4…Cd7).
3. Gros plan : 5…Cgf6, **lentement**.
4. Gros plan : 6.Cd6, **coup sec** (sert aussi d'accroche au début).
5. Gros plan : la main couche le Roi noir.
Chaque gros plan 2–3 fois, 1 s avant et après chaque geste.

Position avant le mat (prise 4) — Blancs : Re1, De2, Ta1 Th1, Fc1 Ff1, Ce4 Cg1, pions a2 b2 c2 d4 f2 g2 h2 ;
Noirs : Re8, Dd8, Ta8 Th8, Fc8 Ff8, Cd7 Cf6, pions a7 b7 c6 e7 f7 g7 h7.

## Ensuite
Les autres pièges des vidéos animées (Blackburne-Shilling, Englund, sibérien) sur le même modèle ; versions courtes
< 10 s et anglaises. Pas de pub payante avant l'ouverture de la vente ; publier d'abord sans payer, puis payer la meilleure.

## Fait le 14 déc. 2026
Piège filmé finalement : ck-cg5-ce6 (16 vidéos IMG_5374–5389). Version 7 validée ; scripts et réglages dans
`docs/montage-filme/` (coupes calées sur les temps de la musique).

## Vidéo d'accueil en 3D (décidé le 13 déc. 2026)

- **Principe** : elle filme d'abord sa vidéo (mat étouffé Caro-Kann, fiche `ck-karpov`) sur son vrai échiquier avec son
  téléphone. Cette vidéo sert de **modèle** : Claude la reproduit **exactement** sur un échiquier en 3D (mêmes coups, même
  ordre des plans, mêmes zooms et angles de caméra, même rythme). Ce n'est pas une conversion automatique : Claude découpe
  la vidéo image par image, relève coup / cadrage / durée, puis refait chaque plan en 3D. Pas de mains en 3D (les pièces
  glissent ou sautent seules ; main stylisée déconseillée).
- **Rendu** : la scène 3D est enregistrée en **fichier vidéo** (pas de 3D calculée en direct sur l'accueil) : fluide sur
  tous les téléphones, peu de batterie. Muette, **en boucle** (repart au début), ≈ 0,5–1,5 Mo, image fixe pendant le
  chargement. Couleurs de l'appli (cases crème `#EFEBDD` / vert `#7A9A6C`, fond de l'accueil). Coups contrôlés par chess.js.
- **À décider ensemble** : plein écran derrière les boutons ou cadre en haut de l'accueil (page de test avec les 2 versions).
- **Conseils de tournage** : commencer par une vue de tout l'échiquier (repère caméra) ; zooms et mouvements lents et
  réguliers ; main qui ne cache pas longtemps la pièce jouée ; envoyer la version montée finale ; garder le son pour la pub.
- **Maquette 3D de départ** : https://claude.ai/artifact/UAJum8ou565W2FZS83n9Xx (three.js, pièces tournées, cavalier de
  profil, arc de déplacement, son « toc »). Plus tard, éventuellement : option « Échiquier en relief » (3D pour les moments
  spectacle, à plat pour jouer les exercices ; rendu seulement quand ça bouge, repli à plat si le téléphone rame).
- **Statut** : en attente de sa vidéo filmée (pas encore tournée).
