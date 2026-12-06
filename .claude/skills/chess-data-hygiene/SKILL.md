---
name: chess-data-hygiene
description: Vérifie la qualité et la cohérence des données d'échecs de BlitzRefute (ouvertures, pièges, réfutations, PGN/FEN, codes ECO et traductions FR/EN).
---

# Hygiène des données échecs — BlitzRefute

Applique ces contrôles à chaque ajout ou modification de données d'ouvertures, pièges, lignes ou réfutations :

1. **Légitimité des coups et lignes :** Vérifie qu'aucun coup illégal, coup absurde ou transposition oubliée ne fausse la séquence et que la réfutation tient face aux réponses réalistes.
2. **Cohérence ouvertures et codes ECO :** Contrôle que les noms d'ouvertures, variantes et codes ECO correspondent bien aux positions et restent cohérents en français et en anglais.
3. **Propreté des formats :** Vérifie la validité des chaînes FEN/PGN et l'absence de doublons, clés cassées ou caractères corrompus dans les fichiers de données.
