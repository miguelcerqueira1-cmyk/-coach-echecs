// English text of the « Fried Liver Attack » lines (same ids as ../fegatello.js).
// Moves in English notation (N, B, R, Q, K). Lines, evaluations and checks are NOT here:
// they come from the French file and from Stockfish (data/verification.json).
export default {
  'feg-cxf7': {
    famille: "4…d5 5.exd5 Nxd5",
    nom: "6.Nxf7 Kxf7 7.Qf3+",
    plan: "The knight sacrifices itself on f7 to drag the Black king to the center. Qf3+ and Nc3 attack the pinned d5 knight: the Black king stays exposed for a long time.",
    structure: "Black king on e6, in the middle of the board; pinned d5 knight.",
    cases: "f7, d5, e6",
    echanger: "Nothing: keep the pieces for the attack",
    conserver: "c4 bishop (pins the d5 knight)",
    punition: "The king goes to g8: Bxd5+ wins the knight, then the White queen mates on e6.",
  },
  'feg-ca5': {
    famille: "4…d5 5.exd5 Na5",
    nom: "5…Na5 6.Bb5+ (Polerio Defense)",
    plan: "Black’s best defense: …Na5 chases the bishop and Black gives a pawn for a lead in development. White keeps the pawn and regroups.",
    structure: "Extra pawn for White, advanced Black pawn on e4.",
    cases: "e5, c6, e4",
    echanger: "Nothing in particular",
    conserver: "Extra pawn",
  },
  'feg-fc5': {
    famille: "4…Bc5 (Traxler)",
    nom: "4…Bc5 5.Bxf7+",
    plan: "Against the …Bc5 counterattack, take on f7 with the bishop (not the knight): the Black king can no longer castle and White wins a pawn safely.",
    structure: "Black king on e7, Black is a pawn down (f7).",
    cases: "f7, f2, e7",
    echanger: "The bishop for the c6 knight",
    conserver: "Extra pawn",
  },
};
