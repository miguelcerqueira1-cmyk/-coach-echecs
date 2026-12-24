// English text of the « Englund Gambit » lines (same ids as ../englund.js).
// Moves in English notation (N, B, R, Q, K). Lines, evaluations and checks are NOT here:
// they come from the French file and from Stockfish (data/verification.json).
export default {
  'eng-fc3': {
    famille: "3…Qe7 4.Bf4",
    nom: "4.Bf4 Qb4+ 5.Bd2 Qxb2",
    plan: "…Qe7 attacks e5, …Qb4+ then …Qxb2 aims at the a1 rook. Black hopes White defends badly; otherwise the Black queen is far from home.",
    structure: "Black queen on b2-a3, White e5 pawn still there.",
    cases: "c1, b2, a1",
    echanger: "The b4 bishop for the c3 bishop",
    conserver: "b2 queen",
    punition: "Bc3 to attack the queen is the mistake: …Bb4! pins the bishop, and after the trades …Qc1 is mate.",
  },
  'eng-dd5': {
    famille: "3…Qe7 4.Qd5",
    nom: "4.Qd5 f6 5.exf6",
    plan: "If White keeps the pawn with Qd5, …f6 gives it back: Black opens the f-file and develops fast to make up for the missing pawn.",
    structure: "Open f-file, Black d5 pawn in the center.",
    cases: "f6, d5, e4",
    echanger: "Nothing in particular",
    conserver: "Lead in development",
  },
  'eng-cc3': {
    famille: "3…Qe7 4.Bf4",
    nom: "6.Nc3: the good defense",
    plan: "Against …Qxb2, Nc3 and Rb1 defend without falling into the trap: the Black queen is far away and the Black king has to go to d8. Knowing this line well avoids nasty surprises. According to Stockfish, White is clearly better at the end of this line: it is a surprise weapon, not a sound opening.",
    structure: "Black king on d8, Black queen on a3, active White pieces.",
    cases: "c7, d5, b7",
    echanger: "The bishops",
    conserver: "d5 knight",
  },
};
