---
name: audit-niveaux
description: Audit de BlitzRefute « dans la peau » de chaque niveau de joueur (0–400, 400–600, 600–800, 800–1200, 1200–1500+) à partir de vraies captures d'écran, selon docs/PERSONAS.md. À lancer à la demande, ou après un changement de textes ou d'écrans destinés aux joueurs.
---

# Audit par niveau — BlitzRefute

But : savoir si chaque écran est simple ou compliqué **pour chaque niveau**, sans rien montrer au joueur
(aucun bouton « trop simple / trop compliqué » dans l'appli : le calibrage, c'est cet audit).

## 1. Captures (vrais écrans, jamais imaginés)

```
FULL_CONTENT=1 npm run build
(nohup node scripts/serve.mjs 4190 dist /coach-echecs/ > /tmp/serve.log 2>&1 &)
node scripts/audit-niveaux.mjs --base http://localhost:4190/coach-echecs/ --out <scratchpad>/audit   # --en pour l'anglais
```

Pour chaque niveau, le script répond au vrai questionnaire (niveau `t0`…`t4` + objectif probable), puis
photographie sur iPhone : questionnaire, écran d'arrivée, Accueil, S'entraîner, Apprendre, une ouverture,
Mes parties, Analyse. `captures.json` liste les fichiers et si les détails techniques sont affichés.
Pour un écran précis (leçon, problème, partie contre Miguel, bilan), ajouter la capture au besoin.

## 2. Incarnation (docs/PERSONAS.md, section 3)

Pour chaque niveau `N`, **regarder les captures** (outil Read sur les .png) et réagir uniquement avec le
vocabulaire et la patience du niveau `N` (matrice jargon, section 2) :
- 0–400 : comprend « pièce prise, échec, roi menacé, coup gratuit » ; veut savoir quoi faire en 10 s ;
  bloqué par FEN, PGN, ECO, tempo, variante de plus de 2 coups.
- 400–600 : clouage, fourchette, centre, piège d'ouverture ; 1 idée clé par coup.
- 600–800 et 800–1200 : initiative, case faible, échange favorable ; pas de centipions bruts sans contexte.
- 1200–1500+ : réfutation, tension, statistiques, chiffres alignés ; peu de bruit.
- Toujours : téléphone à une main, aucun défilement horizontal.

Verdict par écran : `VALIDÉ`, `TROP SIMPLE`, `TROP DUR` ou `BLOQUÉ`, avec **1 seule correction prioritaire**.
Rien d'inventé : citer le texte réellement visible sur la capture.

## 3. Rendu

Un tableau par niveau :

| Écran | Verdict | Texte en cause (cité) | Correction prioritaire |
| :--- | :--- | :--- | :--- |

Puis les 3 corrections les plus utiles tous niveaux confondus. Ne rien corriger sans l'accord de
l'utilisateur ; les captures restent dans le scratchpad (pas dans le dépôt).
