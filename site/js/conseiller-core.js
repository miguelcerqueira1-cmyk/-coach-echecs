// Conseiller d'ouvertures (« Je ne sais pas quoi jouer ») : 3 réponses (style, théorie, niveau) →
// une proposition par situation (avec les Blancs, contre 1.e4, contre 1.d4, contre 1.c4 / 1.Cf3).
// Règles fixes et lisibles, sans aucun chiffre : chaque proposition dit seulement ce que couvrent ses
// fiches (premiers coups) et le genre de jeu, comme les descriptions des répertoires (meta.js).
// Textes [français, anglais].

export const STYLES = ['attaque', 'solide', 'inconnu'];
export const THEORIES = ['peu', 'beaucoup'];
// Niveau 0 : moins de 1000 ou « je ne sais pas » ; 1 : 1000–1400 ; 2 : plus de 1400.
export const NIVEAUX = { moins1000: 0, inconnu: 0, '1000-1400': 1, plus1400: 2 };

// style : 'attaque' | 'solide' | 'mixte' ; theorie : 'peu' | 'moyen' | 'beaucoup' ; niveau : minimum conseillé.
export const PROPOSITIONS = {
  blancs: [
    { reps: ['londres'], style: 'solide', theorie: 'peu', niveau: 0,
      texte: ['1.d4 puis Ff4, e3 et c3 contre presque tout : toujours le même plan, des positions calmes.', '1.d4 then Bf4, e3 and c3 against almost everything: always the same plan, calm positions.'] },
    { reps: ['italienne', 'smith-morra'], style: 'attaque', theorie: 'moyen', niveau: 0,
      texte: ['1.e4 et des pièces vite tournées vers le roi noir : l’Italienne contre 1…e5, le Gambit Smith-Morra (un pion offert pour attaquer) contre la Sicilienne 1…c5.', '1.e4 and pieces quickly aimed at the black king: the Italian against 1…e5, the Smith-Morra Gambit (a pawn offered to attack) against the Sicilian 1…c5.'] },
    { reps: ['gd'], style: 'solide', theorie: 'moyen', niveau: 1,
      texte: ['1.d4 d5 2.c4 : un pion offert, difficile à garder pour les Noirs ; jeu classique pour le centre.', '1.d4 d5 2.c4: a pawn offered that Black finds hard to keep; classical play for the centre.'] },
    { reps: ['espagnole'], style: 'mixte', theorie: 'beaucoup', niveau: 2,
      texte: ['1.e4 e5 2.Cf3 Cc6 3.Fb5 : la pression dure longtemps sur le pion e5 ; beaucoup de variantes à connaître.', '1.e4 e5 2.Nf3 Nc6 3.Bb5: lasting pressure on the e5 pawn; many lines to know.'] },
    { reps: ['anglaise'], style: 'solide', theorie: 'beaucoup', niveau: 2,
      texte: ['1.c4 : on contrôle le centre de loin, positions de manœuvre.', '1.c4: control the centre from a distance, manoeuvring positions.'] },
  ],
  'contre-e4': [
    { reps: ['scandinave'], style: 'mixte', theorie: 'peu', niveau: 0,
      texte: ['1…d5 attaque le pion e4 tout de suite : le même début presque à chaque partie.', '1…d5 attacks the e4 pawn at once: the same start in almost every game.'] },
    { reps: ['e5-noirs'], style: 'attaque', theorie: 'moyen', niveau: 0,
      texte: ['1…e5 : le coup classique, jeu ouvert et pièces actives ; on y apprend les principes de base.', '1…e5: the classical move, open play and active pieces; you learn the basic principles.'] },
    { reps: ['ck'], style: 'solide', theorie: 'moyen', niveau: 0,
      texte: ['1…c6 puis …d5 : une défense solide, des pions bien placés, peu de faiblesses.', '1…c6 then …d5: a solid defence, well-placed pawns, few weaknesses.'] },
    { reps: ['sicilienne'], style: 'attaque', theorie: 'beaucoup', niveau: 1,
      texte: ['1…c5 : un combat déséquilibré où les Noirs jouent pour gagner.', '1…c5: an unbalanced fight where Black plays to win.'] },
    { reps: ['francaise'], style: 'solide', theorie: 'moyen', niveau: 1,
      texte: ['1…e6 puis …d5 : une structure fermée, on attaque la chaîne de pions blanche.', '1…e6 then …d5: a closed structure, you attack White’s pawn chain.'] },
  ],
  'contre-d4': [
    { reps: ['gdr-noirs', 'contre-londres'], style: 'solide', theorie: 'moyen', niveau: 0,
      texte: ['1…d5 : on tient le centre ; contre 2.c4 le Gambit Dame refusé ou la Slave, contre 2.Ff4 les plans avec …c5 et …Db6.', '1…d5: hold the centre; against 2.c4 the Queen’s Gambit Declined or the Slav, against 2.Bf4 the plans with …c5 and …Qb6.'] },
    { reps: ['hollandaise'], style: 'attaque', theorie: 'peu', niveau: 1,
      texte: ['1…f5 contre tous les 1.d4 : jeu sur l’aile roi avec les mêmes idées (Leningrad ou Stonewall).', '1…f5 against every 1.d4: kingside play with the same ideas (Leningrad or Stonewall).'] },
    { reps: ['indienne-roi'], style: 'attaque', theorie: 'beaucoup', niveau: 1,
      texte: ['1…Cf6 2.c4 g6 : on laisse le centre aux Blancs puis on l’attaque, souvent avec une attaque sur le roi.', '1…Nf6 2.c4 g6: let White take the centre then strike at it, often with a kingside attack.'] },
    { reps: ['nimzo-qid'], style: 'solide', theorie: 'beaucoup', niveau: 2,
      texte: ['1…Cf6 2.c4 e6 : on contrôle les cases centrales avec les pièces plutôt qu’avec les pions.', '1…Nf6 2.c4 e6: control the central squares with pieces rather than pawns.'] },
  ],
  autres: [
    { reps: ['contre-anglaise', 'contre-reti'], style: 'mixte', theorie: 'moyen', niveau: 0,
      texte: ['Les deux ensemble : 1…e5 contre 1.c4 (une Sicilienne à couleurs inversées), 1…d5 contre 1.Cf3.', 'Both together: 1…e5 against 1.c4 (a reversed Sicilian), 1…d5 against 1.Nf3.'] },
  ],
};

// Note d'une proposition : le style compte le plus, puis la quantité de théorie, et une ouverture
// au-dessus du niveau est fortement pénalisée.
export function note(p, { style, theorie, niveau }) {
  let s = 0;
  if (style === 'inconnu') s += p.style === 'attaque' ? -0.5 : 1;
  else s += p.style === style ? 2 : p.style === 'mixte' ? 1 : 0;
  const t = { peu: 0, moyen: 1, beaucoup: 2 }[p.theorie];
  if (theorie === 'peu') s -= t * 1.5;
  else s += t * 0.5;
  const n = NIVEAUX[niveau] ?? 0;
  if (p.niveau > n) s -= 4 * (p.niveau - n);
  return s;
}

// Groupes conseillés : un débutant (niveau 0) commence par 3 ouvertures (Blancs, contre 1.e4, contre 1.d4) ;
// 1.c4 et 1.Cf3 viendront plus tard (il peut toujours les cocher lui-même).
export const groupesPour = ({ niveau } = {}) => ((NIVEAUX[niveau] ?? 0) === 0 ? ['blancs', 'contre-e4', 'contre-d4'] : Object.keys(PROPOSITIONS));

// Une proposition par situation (la mieux notée ; à égalité, la première de la liste).
export function conseiller(reponses, groupes = groupesPour(reponses)) {
  const out = {};
  for (const g of groupes) {
    const liste = PROPOSITIONS[g] || [];
    let best = null;
    let bestNote = -Infinity;
    for (const p of liste) {
      const n = note(p, reponses);
      if (n > bestNote) { best = p; bestNote = n; }
    }
    if (best) out[g] = best;
  }
  return out;
}

// « Conseillé pour débuter » (questionnaire) : dans chaque situation, les propositions ouvertes dès le
// niveau 0 qui demandent le moins de théorie. Mêmes règles que le conseiller, aucune donnée en plus.
export function conseillesDebut() {
  const rang = { peu: 0, moyen: 1, beaucoup: 2 };
  const out = new Set();
  for (const props of Object.values(PROPOSITIONS)) {
    const debut = props.filter((p) => p.niveau === 0);
    if (!debut.length) continue;
    const min = Math.min(...debut.map((p) => rang[p.theorie]));
    for (const p of debut.filter((x) => rang[x.theorie] === min)) p.reps.forEach((r) => out.add(r));
  }
  return out;
}
