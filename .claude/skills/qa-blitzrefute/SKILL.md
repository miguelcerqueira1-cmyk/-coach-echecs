---
name: qa-blitzrefute
description: Effectue la recette technique, la non-régression des parcours clés (Stockfish, PGN/FEN, brouillon, sauvegarde) et le contrôle de parité FR/EN avant de valider ou pousser sur GitHub.
---

# Recette technique et garde-fous — BlitzRefute

Avant de considérer une modification terminée ou prête à être poussée :

1. **Parcours critiques intacts :** Vérifie que l'initialisation du moteur d'analyse (Stockfish), la légalité/navigation des coups (`chess.js`), l'import/export PGN et FEN, le mode brouillon et le bilan de partie ne présentent aucune régression.
2. **Sauvegarde et mobilité :** Vérifie que l'export/import de données ainsi que la méthode copier/coller (utile sur iPhone/PWA) fonctionnent sans perte de progression ni fuite de secrets/jetons/clés.
3. **Parité FR / EN :** Vérifie que tout nouveau texte, bouton, infobulle, modale ou message d'erreur existe proprement en français et en anglais, sans texte laissé uniquement dans une langue ni clé brute visible.
4. **Propreté PWA et code :** Signale tout risque d'erreur console, de casse du mode hors-ligne/cache PWA, de référence cassée ou d'impact inattendu sur d'autres écrans.
5. **Compte rendu actionnable :** Résume ce qui a été vérifié, les écarts éventuels et ce qui reste à tester manuellement sur appareil.
