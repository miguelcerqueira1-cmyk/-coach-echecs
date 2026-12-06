---
name: design-direction
description: Impose une direction artistique sobre, moderne et artisanale sur BlitzRefute en éliminant les tics visuels des interfaces générées par IA (trop de bordures, emojis, dégradés, surcharge).
---

# Direction artistique et mise en page clean — BlitzRefute

Applique ces règles visuelles à chaque création ou retouche d'interface :

1. **Zéro cliché « interface IA » :**
   - N'utilise jamais d'emojis dans les titres, onglets ou boutons d'action (privilégie des icônes vectorielles SVG simples et uniformes).
   - Évite les dégradés voyants, les lueurs néon et les ombres portées lourdes.
   - Ne mets pas chaque information dans une carte encadrée : utilise des séparateurs subtils, des aplats légers et de l'espace vide pour structurer.

2. **Palette sobre et contraste maîtrisé :**
   - Travaille avec un fond neutre reposant (mode sombre ardoise/charbon doux, pas noir pur #000, ou clair cassé doux), des surfaces secondaires discrètes et une seule couleur d'accent forte réservée à l'action prioritaire.
   - Assure un contraste élevé pour la lecture rapide en partie.

3. **Typographie et alignement de précision :**
   - Utilise des libellés courts, francs et sans remplissage (1 à 3 mots max par bouton ou badge).
   - Applique `font-variant-numeric: tabular-nums` sur les évaluations moteur, numéros de coups et scores pour éviter tout décalage visuel.

4. **Respiration et alignement :**
   - Maintiens des marges régulières (grille de 4px/8px) et laisse de l'air autour de l'échiquier et du panneau d'interpasse.
   - Un bloc = une fonction claire. Supprime tout élément décoratif qui n'aide pas le joueur à comprendre ou agir.
