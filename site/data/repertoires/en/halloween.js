// English text of the « Halloween Gambit » lines (same ids as ../halloween.js).
// Moves in English notation (N, B, R, Q, K). Lines, evaluations and checks are NOT here:
// they come from the French file and from Stockfish (data/verification.json).
export default {
  'hal-cc6': {
    famille: "5.d4 Nc6",
    nom: "5.d4 Nc6 6.d5 Ne5 7.f4",
    plan: "The d- and e-pawns advance, chasing the Black knights back to their starting squares. White is a piece down but has lots of space: develop fast (Nb5, Bc4, Qe2) before Black untangles.",
    structure: "White pawns advanced to d6 and f4, Black knights pushed back to g6 and g8.",
    cases: "d6, c7, e5",
    echanger: "Nothing: without pieces, the attack stops",
    conserver: "d6 pawn",
  },
  'hal-cg6': {
    famille: "5.d4 Ng6",
    nom: "5.d4 Ng6 6.e5 Nh5?",
    plan: "After 5…Ng6, e5 chases the f6 knight. White develops with Bc4 and Qe2 and aims at f7; Black must give back material to break free. According to Stockfish, Black is better at the end of this line: it is a surprise weapon, not a sound opening.",
    structure: "e5 pawn taking f6 and d6 away from the Black knights.",
    cases: "h5, f7, e5",
    echanger: "Nothing",
    conserver: "e5 pawn",
    punition: "The knight goes to h5: the White queen takes it for free. It had to retreat to g8.",
  },
  'hal-fb4': {
    famille: "5.d4 Nc6",
    nom: "5.d4 Nc6 6.d5 Bb4",
    plan: "Against …Bb4, White wins the piece back with dxc6, then plays Qd4 and Be3: material is level again and the game is normal.",
    structure: "c6 pawn bothering Black; active Black knight on e4.",
    cases: "c6, e4, g7",
    echanger: "The knights to calm the game",
    conserver: "e3 bishop",
  },
};
