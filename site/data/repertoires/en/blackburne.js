// English text of the « Blackburne-Shilling Gambit » lines (same ids as ../blackburne.js).
// Moves in English notation (N, B, R, Q, K). Lines, evaluations and checks are NOT here:
// they come from the French file and from Stockfish (data/verification.json).
export default {
  'bbs-cxe5': {
    famille: "4.Nxe5 Qg5",
    nom: "4.Nxe5 Qg5 5.Nxf7?",
    plan: "Nd4 leaves e5 undefended. If White takes it, …Qg5 hits the e5 knight and g2 at once: you need to know what comes next.",
    structure: "Active Black queen on g5, White king in danger on the g-file.",
    cases: "g2, e4, f3",
    echanger: "Nothing: the queen and the d4 knight do the job",
    conserver: "d4 knight",
    punition: "The knight takes f7 and threatens the rook, but …Qxg2 then …Qxe4+ and Nf3 is mate (smothered mate).",
  },
  'bbs-cxd4': {
    famille: "4.Nxd4",
    nom: "4.Nxd4 exd4 5.O-O",
    plan: "Simplest for White: trade the d4 knight and play c3 to open the center. Black must develop fast and castle. According to Stockfish, White is clearly better at the end of this line: it is a surprise weapon, not a sound opening.",
    structure: "Open center, Black d4 pawn attacked by c3.",
    cases: "d4, e5, f7",
    echanger: "The d4 knight",
    conserver: "Black’s dark-squared bishop",
  },
  'bbs-oo': {
    famille: "4.O-O",
    nom: "4.O-O Nxf3+ 5.Qxf3",
    plan: "If White castles, Black trades on f3 and plays …Qf6 to trade queens: the position is calm, with normal play.",
    structure: "Open-game structure, queens facing each other.",
    cases: "f7, e5, d5",
    echanger: "The queens if possible",
    conserver: "e5 pawn",
  },
};
