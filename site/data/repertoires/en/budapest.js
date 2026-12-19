// English text of the « Budapest Gambit » lines (same ids as ../budapest.js).
// Moves in English notation (N, B, R, Q, K). Lines, evaluations and checks are NOT here:
// they come from the French file and from Stockfish (data/verification.json).
export default {
  'bud-kieninger': {
    famille: "3…Ng4 4.Nf3",
    nom: "The Kieninger trap (8.axb4?)",
    plan: "Black wins back the e5 pawn with …Ng4, …Nc6 and …Qe7. …Bb4+ pins the d2 knight: the White king stays in the center for a while.",
    structure: "e5 pawn regained by Black, b4 bishop pinning the d2 knight.",
    cases: "d3, e5, b4",
    echanger: "The b4 bishop for the d2 knight at the right moment",
    conserver: "e5 knight",
    punition: "Taking the bishop on b4 leaves d3 undefended: Nd3 is mate, the White king is boxed in by its own pieces.",
  },
  'bud-fc5': {
    famille: "3…Ng4 4.Nf3",
    nom: "4.Nf3 Bc5 5.e3",
    plan: "…Bc5 aims at f2, …Nc6 attacks e5: Black wins the pawn back and has easy play, with castling and …a5 next.",
    structure: "Level material, active Black pieces.",
    cases: "f2, e5, a5",
    echanger: "Nothing in particular",
    conserver: "e5 knight",
  },
  'bud-e4': {
    famille: "3…Ng4 4.e4",
    nom: "4.e4 Nxe5 5.f4",
    plan: "White grabs the whole center with e4 and f4. Black answers with …Bb4+ and …Qh4+ to weaken the White king before it castles.",
    structure: "Big White center (c4, e4, f4), White king still in the center.",
    cases: "e4, d4, h4",
    echanger: "The b4 bishop for the c3 knight",
    conserver: "Active queen",
  },
};
