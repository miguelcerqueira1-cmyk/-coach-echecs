// Finales essentielles : positions classiques de manuel, jouées contre Stockfish.
// but : 'mat' (mater en `limite` coups au plus), 'promotion' (aller à dame en gardant le gain),
// 'nulle' (tenir `limite` coups sans perdre). camp : le camp de l'utilisateur. groupe : 'mats' | 'pions' | 'pieces' (liste).
// niveaux (mats) : positions plus simples { facile, moyen } : { fen, limite, astuce?, en: { astuce } } ;
// la position principale est le niveau « difficile » (js/niveaux-core.js).
// Chaque position est vérifiée par Stockfish (scripts/verify-finales.mjs → data/finales-verif.json) :
// gain attendu pour 'mat' / 'promotion', nulle pour 'nulle'. Les textes expliquent la méthode
// classique ; aucune évaluation n'y est écrite à la main.
export default [
  {
    id: 'escalier', groupe: 'mats', titre: 'Mat avec deux Tours (l’escalier)', but: 'mat', camp: 'w', limite: 15, gratuit: true,
    fen: '8/8/8/4k3/8/8/8/R3K2R w - - 0 1',
    niveaux: {
      facile: { fen: '4k3/8/8/8/8/8/R7/4K2R w - - 0 1', limite: 6,
        astuce: 'Son roi est déjà sur le bord : une Tour garde la rangée devant lui, l’autre donne échec sur sa rangée.',
        en: { astuce: 'Its king is already on the edge: one rook guards the rank in front of it, the other gives check on its rank.' } },
      moyen: { fen: '8/4k3/8/8/8/8/8/R3K2R w - - 0 1', limite: 10 },
    },
    methode: 'Les deux Tours montent l’une après l’autre, rangée par rangée, comme un escalier : l’une coupe le roi, l’autre donne échec. Garde-les loin du roi adverse (sinon il les attaque) et ne bouge pas ton roi.',
    en: { titre: "Mate with two rooks (the ladder)", methode: "The two rooks climb one after the other, rank by rank, like a ladder: one cuts off the king, the other gives check. Keep them far from the enemy king (otherwise it attacks them) and do not move your king." },
  },
  {
    id: 'dame', groupe: 'mats', titre: 'Mat Roi + Dame contre Roi', but: 'mat', camp: 'w', limite: 20, gratuit: true,
    fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1',
    niveaux: {
      facile: { fen: 'k7/8/8/8/3K4/8/8/6Q1 w - - 0 1', limite: 10,
        astuce: 'Son roi est déjà coincé dans le coin : amène ton roi tout près, puis mate avec la Dame. Laisse-lui toujours une case tant que ce n’est pas mat.',
        en: { astuce: 'Its king is already stuck in the corner: bring your king close, then mate with the queen. Always leave it a square until it is mate.' } },
      moyen: { fen: '4k3/8/8/8/8/8/8/4K2Q w - - 0 1', limite: 15 },
    },
    methode: 'Réduis la « boîte » du roi adverse avec ta Dame, à un saut de cavalier de lui. Quand il est collé au bord, arrête de pousser : amène ton roi, puis mate. Avant chaque coup de Dame, vérifie qu’il lui reste une case : sinon c’est pat (nulle) !',
    en: { titre: "Mate with king + queen against king", methode: "Shrink the enemy king’s “box” with your queen, a knight’s jump away from it. When it is stuck on the edge, stop pushing: bring your king, then mate. Before every queen move, check that it still has a square: otherwise it is stalemate (a draw)!" },
  },
  {
    id: 'tour', groupe: 'mats', titre: 'Mat Roi + Tour contre Roi', but: 'mat', camp: 'w', limite: 30, gratuit: true,
    fen: '8/8/8/3k4/8/8/8/4K2R w - - 0 1',
    niveaux: {
      facile: { fen: '4k3/R7/3K4/8/8/8/8/8 w - - 0 1', limite: 10,
        astuce: 'Son roi est déjà sur le bord et ta Tour l’y enferme. Mets ton roi face au sien, puis échec de la Tour sur sa rangée. S’il se décale, joue un coup d’attente avec la Tour, sur la même rangée.',
        en: { astuce: 'Its king is already on the edge and your rook keeps it there. Put your king in front of its king, then check with the rook on its rank. If it steps aside, make a waiting move with the rook, along the same rank.' } },
      moyen: { fen: '8/3k4/R7/8/3K4/8/8/8 w - - 0 1', limite: 25,
        astuce: 'Ta Tour coupe déjà son roi : amène ton roi, puis fais-le reculer rangée par rangée.',
        en: { astuce: 'Your rook already cuts off its king: bring your king, then push it back rank by rank.' } },
    },
    methode: 'La Tour coupe le roi adverse sur une rangée. Ton roi vient se placer face au sien (opposition), puis échec de la Tour : il recule d’une rangée. Recommence jusqu’au bord, puis mate. Si son roi attaque ta Tour, éloigne-la sur la même rangée.',
    en: { titre: "Mate with king + rook against king", methode: "The rook cuts off the enemy king on a rank. Your king comes to face its king (opposition), then a rook check: it steps back one rank. Repeat until the edge, then mate. If its king attacks your rook, move the rook away along the same rank." },
  },
  {
    id: 'opposition', groupe: 'pions', titre: 'Roi et pion : gagner avec le roi devant', but: 'promotion', camp: 'w', limite: 15,
    fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    methode: 'Ton roi est devant ton pion, sur la 6e rangée : c’est gagnant. Le roi ouvre le chemin en contrôlant la case de promotion, le pion suit. Ne pousse pas le pion trop tôt si le roi adverse peut bloquer devant lui.',
    en: { titre: "King and pawn: win with the king in front", methode: "Your king is in front of your pawn, on the 6th rank: it is winning. The king clears the way by controlling the promotion square, the pawn follows. Do not push the pawn too early if the enemy king can block in front of it." },
  },
  {
    id: 'carre', groupe: 'pions', titre: 'La règle du carré : rattraper le pion', but: 'nulle', camp: 'w', limite: 10,
    fen: '7k/8/8/p7/8/8/8/4K3 w - - 0 1',
    methode: 'Trace le carré qui va du pion à sa case de promotion. Si ton roi peut entrer dans ce carré, il rattrape le pion. Marche en diagonale vers lui : c’est le chemin le plus court.',
    en: { titre: "The rule of the square: catch the pawn", methode: "Draw the square from the pawn to its promotion square. If your king can enter this square, it catches the pawn. Walk diagonally towards it: it is the shortest way." },
  },
  {
    id: 'opposition-nulle', groupe: 'pions', titre: 'Roi et pion : défendre avec l’opposition', but: 'nulle', camp: 'b', limite: 20,
    fen: '8/8/4k3/8/4P3/4K3/8/8 b - - 0 1',
    methode: 'Ton roi est devant le pion : garde-le sur sa colonne et prends l’opposition (ton roi en face du sien, une case entre les deux). Quand il faut reculer, recule droit devant le pion, pas sur le côté.',
    en: { titre: "King and pawn: defend with the opposition", methode: "Your king is in front of the pawn: keep it on the pawn’s file and take the opposition (your king facing its king, one square between them). When you must retreat, step straight back in front of the pawn, not to the side." },
  },
  {
    id: 'carre-gagne', groupe: 'pions', titre: 'La règle du carré : le pion file seul', but: 'promotion', camp: 'w', limite: 6,
    fen: '8/8/8/7k/1P6/8/8/7K w - - 0 1',
    methode: 'Avant de pousser, trace le carré du pion jusqu’à sa case de promotion. Le roi adverse est hors du carré : il ne peut pas rattraper le pion. Pousse-le tout droit, sans perdre un seul temps.',
    en: { titre: 'The rule of the square: the pawn runs alone', methode: 'Before pushing, draw the square from the pawn to its promotion square. The enemy king is outside the square: it cannot catch the pawn. Push it straight on, without losing a single tempo.' },
  },
  {
    id: 'cases-cles', groupe: 'pions', titre: 'Roi et pion : les cases clés', but: 'promotion', camp: 'w', limite: 20,
    fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1',
    methode: 'Ne pousse pas le pion tout de suite. Avance d’abord ton roi devant lui, sur une case clé (deux rangées devant le pion) : de là, le pion ira à dame quoi que fasse l’adversaire. Le pion suit le roi, jamais l’inverse.',
    en: { titre: 'King and pawn: the key squares', methode: 'Do not push the pawn straight away. First bring your king in front of it, onto a key square (two ranks ahead of the pawn): from there the pawn will queen whatever the opponent does. The pawn follows the king, never the other way round.' },
  },
  {
    id: 'pion-tour', groupe: 'pions', titre: 'Le pion de tour : le coin sauve', but: 'nulle', camp: 'b', limite: 15,
    fen: '7k/8/5K2/7P/8/8/8/8 b - - 0 1',
    methode: 'Contre un pion de tour (colonne a ou h), il suffit que ton roi atteigne le coin devant le pion. Va-et-vient entre le coin et la case d’à côté : l’adversaire ne peut pas te chasser sans faire pat.',
    en: { titre: 'The rook pawn: the corner saves you', methode: 'Against a rook pawn (a- or h-file), your king only has to reach the corner in front of the pawn. Shuffle between the corner and the square next to it: the opponent cannot drive you out without stalemating you.' },
  },
  {
    id: 'pions-lies', groupe: 'pions', titre: 'Deux pions liés contre le roi', but: 'promotion', camp: 'w', limite: 8,
    fen: '8/8/8/5PP1/8/6k1/8/K7 w - - 0 1',
    methode: 'Deux pions côte à côte se protègent : si le roi adverse en prend un, l’autre avance et va à dame. Pousse-les ensemble, en gardant toujours celui de derrière prêt à protéger celui de devant.',
    en: { titre: 'Two connected pawns against the king', methode: 'Two pawns side by side protect each other: if the enemy king takes one, the other moves on and queens. Push them together, always keeping the back one ready to protect the front one.' },
  },
  {
    id: 'passe-protege', groupe: 'pions', titre: 'Le pion passé protégé', but: 'promotion', camp: 'w', limite: 12,
    fen: '8/8/2k5/1pP5/1P6/8/5K2/8 w - - 0 1',
    methode: 'Ton pion c5 est passé et protégé par b4 : le roi adverse doit rester près de lui pour l’arrêter. Pendant ce temps, ton roi s’approche. Dès que le roi adverse s’éloigne pour prendre un pion, pousse le pion passé.',
    en: { titre: 'The protected passed pawn', methode: 'Your c5 pawn is passed and protected by b4: the enemy king must stay close to stop it. Meanwhile your king comes closer. As soon as the enemy king goes away to take a pawn, push the passed pawn.' },
  },
  {
    id: 'roi-actif', groupe: 'pions', titre: 'Le roi actif gagne la finale', but: 'promotion', camp: 'w', limite: 22,
    fen: '8/p4k2/1p6/8/1P2K3/P7/8/8 w - - 0 1',
    methode: 'En finale, le roi est une pièce d’attaque. Ton roi est au centre, le sien est plus loin de l’aile Dame : file vers ses pions de l’aile Dame (d5, c6, b7), mange-les, puis pousse ton pion.',
    en: { titre: 'The active king wins the endgame', methode: 'In the endgame, the king is an attacking piece. Your king is in the centre, its king is further from the queenside: run towards its queenside pawns (d5, c6, b7), eat them, then push your pawn.' },
  },
  {
    id: 'mauvais-fou', groupe: 'pieces', titre: 'Le fou de la mauvaise couleur', but: 'nulle', camp: 'b', limite: 15,
    fen: 'k7/8/8/PK6/8/4B3/8/8 b - - 0 1',
    methode: 'Le pion va à dame sur a8, une case blanche, mais le Fou adverse ne contrôle que les cases noires. Il ne peut jamais chasser ton roi du coin : reste dans le coin ou à côté (a8, b8, b7, a7) et c’est nulle.',
    en: { titre: 'The wrong-coloured bishop', methode: 'The pawn queens on a8, a light square, but the enemy bishop only controls dark squares. It can never drive your king out of the corner: stay in the corner or next to it (a8, b8, b7, a7) and it is a draw.' },
  },
  {
    id: 'bon-fou', groupe: 'pieces', titre: 'Le fou de la bonne couleur', but: 'promotion', camp: 'w', limite: 10,
    fen: 'k7/8/8/PK6/8/8/8/5B2 w - - 0 1',
    methode: 'Cette fois ton Fou contrôle la case de promotion (a8, case blanche) : le roi adverse ne peut pas y rester. Approche ton roi, chasse-le du coin avec le Fou, puis pousse le pion.',
    en: { titre: 'The right-coloured bishop', methode: 'This time your bishop controls the promotion square (a8, a light square): the enemy king cannot stay there. Bring your king closer, drive it out of the corner with the bishop, then push the pawn.' },
  },
  {
    id: 'pion-eloigne', groupe: 'pions', titre: 'Le pion passé éloigné', but: 'promotion', camp: 'w', limite: 20,
    fen: '8/8/4k3/P5p1/6P1/4K3/8/8 w - - 0 1',
    methode: 'Ton pion a est loin de tout : le roi adverse doit aller le stopper. Pendant ce temps, ton roi file de l’autre côté manger le pion g5, puis ton pion g va à dame. Le pion éloigné sert d’appât.',
    en: { titre: 'The outside passed pawn', methode: 'Your a-pawn is far from everything: the enemy king must go and stop it. Meanwhile your king runs to the other side, takes the g5 pawn, then your g-pawn queens. The outside pawn is the bait.' },
  },
  {
    id: 'percee', groupe: 'pions', titre: 'La percée de pions', but: 'promotion', camp: 'w', limite: 8,
    fen: '7k/ppp5/8/PPP5/8/8/8/K7 w - - 0 1',
    methode: 'Trois pions contre trois, rois loin : sacrifie le pion du milieu (b6 !). Quoi que l’adversaire prenne, pousse le pion qui se retrouve libre, puis l’autre : un de tes pions passera à dame.',
    en: { titre: 'The pawn breakthrough', methode: 'Three pawns against three, kings far away: sacrifice the middle pawn (b6!). Whatever the opponent takes, push the pawn that becomes free, then the other one: one of your pawns will queen.' },
  },
  {
    id: 'mat-ou-pat', groupe: 'mats', titre: 'Mat ou pat ? Le piège du dernier coup', but: 'mat', camp: 'w', limite: 3, gratuit: true,
    fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1',
    methode: 'Avant de jouer, compte les cases du roi adverse. Si ton coup ne donne pas échec et ne lui laisse aucune case, c’est pat : nulle ! Cherche le coup qui donne échec en lui enlevant ses dernières cases.',
    en: { titre: 'Mate or stalemate? The last-move trap', methode: 'Before moving, count the enemy king’s squares. If your move gives no check and leaves it no square, it is stalemate: a draw! Look for the move that gives check while taking away its last squares.' },
  },
  {
    id: 'deux-fous', groupe: 'mats', titre: 'Mat avec deux Fous', but: 'mat', camp: 'w', limite: 15,
    fen: '3k4/8/3K4/8/8/8/8/2B2B2 w - - 0 1',
    niveaux: {
      facile: { fen: 'k7/8/1K6/8/8/3BB3/8/8 w - - 0 1', limite: 5,
        astuce: 'Son roi est dans le coin et ton roi le surveille : avec les deux Fous côte à côte, enlève-lui ses dernières cases, puis échec.',
        en: { astuce: 'Its king is in the corner and your king watches it: with the two bishops side by side, take away its last squares, then check.' } },
      moyen: { fen: '2k5/8/2K5/8/8/3BB3/8/8 w - - 0 1', limite: 8 },
    },
    methode: 'Les deux Fous côte à côte forment un mur de cases. Repousse le roi adverse vers un coin, ton roi tout près de lui (en face, une case entre eux). Le mat se donne toujours dans un coin : garde une case de libre tant que ce n’est pas mat (sinon, pat).',
    en: { titre: 'Mate with two bishops', methode: 'The two bishops side by side form a wall of squares. Push the enemy king towards a corner, with your king right next to it (facing it, one square in between). The mate always happens in a corner: leave it a free square until it is mate (otherwise, stalemate).' },
  },
  {
    id: 'dame-pion-fou', groupe: 'pieces', titre: 'Dame contre pion de fou : le pat sauve', but: 'nulle', camp: 'b', limite: 15,
    fen: '7K/8/8/8/8/8/1kpQ4/8 b - - 0 1',
    methode: 'Ton pion de fou est sur la 7e rangée, le roi adverse est loin. Reste collé au pion. Si on te chasse devant lui, va dans le coin (a1) : si la Dame prend le pion, c’est pat. Son roi est trop loin pour venir aider.',
    en: { titre: 'Queen against a bishop pawn: stalemate saves you', methode: 'Your bishop pawn is on the 7th rank, the enemy king is far away. Stay glued to the pawn. If you are driven in front of it, go to the corner (a1): if the queen takes the pawn, it is stalemate. Its king is too far away to come and help.' },
  },
  {
    id: 'tour-fou', groupe: 'pieces', titre: 'Tour contre Fou : le bon coin', but: 'nulle', camp: 'b', limite: 15,
    fen: '6bk/R7/5K2/8/8/8/8/8 b - - 0 1',
    methode: 'Avec un Fou contre une Tour, mets ton roi dans le coin qui n’est PAS de la couleur de ton Fou (ici h8, case noire, avec un Fou de cases blanches). Le Fou garde la case à côté du roi : pas de mat possible. Éloigne ton Fou de la Tour et du roi adverse.',
    en: { titre: 'Rook against bishop: the right corner', methode: 'With a bishop against a rook, put your king in the corner that is NOT the colour of your bishop (here h8, a dark square, with a light-squared bishop). The bishop guards the square next to the king: no mate is possible. Keep your bishop away from the rook and the enemy king.' },
  },
  {
    id: 'lucena', groupe: 'pieces', titre: 'Position de Lucena : construire un pont', but: 'promotion', camp: 'w', limite: 15,
    fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
    methode: '1. Coupe le roi adverse encore une colonne plus loin avec ta Tour. 2. Monte la Tour sur la 4e rangée. 3. Sors ton roi : quand la Tour adverse donne des échecs, interpose ta Tour (c’est le « pont »), puis le pion va à dame.',
    en: { titre: "Lucena position: build a bridge", methode: "1. Cut off the enemy king one more file away with your rook. 2. Bring the rook up to the 4th rank. 3. Walk your king out: when the enemy rook gives checks, block with your rook (that is the “bridge”), then the pawn queens." },
  },
  {
    id: 'philidor', groupe: 'pieces', titre: 'Position de Philidor : tenir la nulle', but: 'nulle', camp: 'b', limite: 20,
    fen: '3k4/8/8/3PK3/8/8/7R/r7 b - - 0 1',
    methode: 'Place ta Tour sur ta 3e rangée (la 6e vue des Blancs) : le roi adverse ne peut plus avancer. Dès que le pion avance sur cette rangée, va donner des échecs par derrière, de loin.',
    en: { titre: "Philidor position: hold the draw", methode: "Put your rook on your 3rd rank (the 6th from White’s side): the enemy king can no longer advance. As soon as the pawn steps onto that rank, give checks from behind, from far away." },
  },
];
