// « Mon plan du jour » (15 déc., maquette validée : https://claude.ai/artifact/DLzEypZ5hDEikE4yiuCyvu) :
// les blocs de la routine du jour (routine-core.js) en étapes avec compteur, un pourcentage et l'étape suivante.
// Une étape est faite quand son bloc est coché dans la routine ; pour les problèmes, le compteur avance aussi
// avec les problèmes faits aujourd'hui (journal de « Mes progrès », type « pb »).
import { charger, blocsDuJour, profilDe, jour } from './routine-core.js';
import { lire as lireSuivi } from './progres-core.js';

// blocs : blocs du jour ; faits : ids cochés ; pb : problèmes faits aujourd'hui.
export function planDuJour(blocs = [], faits = [], pb = 0) {
  const etapes = blocs.map((b) => {
    const total = b.id === 'tactique' && Number(b.n) > 1 ? Number(b.n) : 1;
    let fait = faits.includes(b.id) ? total : 0;
    if (!fait && total > 1) fait = Math.min(total - 1, Math.max(0, Number(pb) || 0));
    return { id: b.id, titre: b.titre, fait, total };
  });
  const total = etapes.reduce((a, e) => a + e.total, 0);
  const fait = etapes.reduce((a, e) => a + e.fait, 0);
  const prochaine = etapes.find((e) => e.fait < e.total) || null;
  return { etapes, pct: total ? Math.round((fait / total) * 100) : 0, prochaine, fini: !!etapes.length && !prochaine, commence: fait > 0 };
}

// Le plan d'aujourd'hui, lu dans le stockage (routine + journal).
export function planAujourdhui(storage = globalThis.localStorage, now = new Date()) {
  const data = charger(storage);
  const d = jour(now);
  const { blocs } = blocsDuJour(d, profilDe(data));
  const pb = lireSuivi(storage).j[d]?.pb || 0; // même format de date (jour local AAAA-MM-JJ)
  return planDuJour(blocs, data.jours[d]?.faits || [], pb);
}
