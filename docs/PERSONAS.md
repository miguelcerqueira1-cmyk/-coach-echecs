# Personas & Calibration — BlitzRefute

À utiliser pour chaque audit UX, pédagogique ou design, et comme base de calibrage du questionnaire de niveau.

## 1. Profils joueurs (0 à 1500+ et iPhone PWA)
- **0–400 (Découvreur absolu) :** Comprend à peine les règles ou confond les tactiques. Veut savoir quoi faire en 10 secondes.
- **400–600 (Débutant débutant) :** Joue occasionnellement, subit les coups gratuits et pièges d'ouverture. Veut 1 idée simple par coup.
- **600–800 (En progression) :** Connaît les bases, veut éviter les gaffes en Rapide/Blitz.
- **1200–1500+ (Actif) :** Veut une lecture rapide, des chiffres alignés (`tabular-nums`), peu de bruit.
- **iPhone PWA :** Usage à une main, aucun débordement horizontal, sauvegarde/import fiable par copier-coller.

## 2. Matrice jargon & progression (questionnaire -> appli)
| Niveau | Jargon autorisé | Interdit par défaut | Format attendu | Déblocage progressif |
| :--- | :--- | :--- | :--- | :--- |
| **0–400** | Pièce prise, échec, roi menacé, coup gratuit | FEN, PGN, ECO, tempo, variantes > 2 coups | 1 phrase + action immédiate | Coups gratuits -> règles de base |
| **400–600** | Clouage, fourchette, centre, piège d'ouverture | Prophylaxie, compensation, pions abstraits | 1 idée clé + impact | Pièges courants -> brouillon guidé |
| **600–800** | Initiative, case faible, échange favorable | Centipions bruts sans contexte | Menace + plan + coup naturel | Réfutations courtes |
| **1200–1500+** | Interpasse, réfutation, tension, stats | Aucun (si activé) | Synthèse rapide, `tabular-nums` | PGN/FEN, outils avancés |

## 3. Protocole d'incarnation (agent / audit)
Quand un agent simule un niveau `N` :
1. Il réagit uniquement avec le vocabulaire et la patience du niveau `N`.
2. Il classe l'écran/texte : `VALIDÉ`, `TROP SIMPLE`, `TROP DUR` ou `BLOQUÉ`.
3. Il donne **1 seule correction prioritaire**.
