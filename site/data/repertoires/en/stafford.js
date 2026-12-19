// English text of the « Stafford Gambit » lines (same ids as ../stafford.js).
// Moves in English notation (N, B, R, Q, K). Lines, evaluations and checks are NOT here:
// they come from the French file and from Stockfish (data/verification.json).
export default {
  'staf-d3': {
    famille: "4.Nxc6 dxc6 5.d3",
    nom: "5.d3 Bc5 6.Bg5?",
    plan: "After 4…dxc6, Black is a pawn down but every piece comes out fast: Bc5 eyes f2, …Ng4 and …h5 prepare the attack. If White plays carefully (Be2, Nc3), the attack fades: then just play simply.",
    structure: "Doubled c6 pawn, open d- and h-files for Black.",
    cases: "f2, e4, h-file",
    echanger: "Nothing: every piece counts for the attack",
    conserver: "c5 bishop (diagonal toward f2)",
    punition: "Pinning the knight with Bg5 looks natural, but …Nxe4! lets the queen go: Bxf2+ then Bg4 is mate.",
  },
  'staf-e5': {
    famille: "4.Nxc6 dxc6 5.e5",
    nom: "5.e5 Ne4 6.d3 Bc5",
    plan: "The knight goes to e4 and the bishop to c5: both aim at f2. If the knight is taken, the diagonal toward f2 opens for the bishop and the queen.",
    structure: "Advanced White e5 pawn, Black pieces aimed at f2.",
    cases: "f2, d1, e4",
    echanger: "The c5 bishop for the f2 pawn when the queen is at the end",
    conserver: "e4 knight",
    punition: "Taking the e4 knight opens the d-file: after Bxf2+ and Kxf2, the White queen falls.",
  },
  'staf-nc3': {
    famille: "4.Nxc6 dxc6 5.Nc3",
    nom: "5.Nc3 Bc5 6.Bc4 Ng4",
    plan: "…Ng4 and …Qh4 aim at f2 and h2. If White castles too fast, the queen and bishop break in on f2.",
    structure: "Castled White king facing the h4 queen and the g4 knight.",
    cases: "f2, h2, g4",
    echanger: "The c5 bishop for the f1 rook",
    conserver: "g4 knight",
    punition: "h3 to chase the knight forgets f2: Bxf2+ and Qxf2+, then …h5 keeps the g4 knight in play.",
  },
};
