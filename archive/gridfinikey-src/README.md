# Gridfinikey

Concepteur de bacs Gridfinity pour keycaps : éditeur 2D, aperçu 3D, export STL. Tout tourne dans le navigateur.

## Sources (ce dossier)
| Fichier | Rôle |
|---|---|
| `core.js` | Géométrie pure (corps, pieds + aimants, plots MX, STL). Aucun accès au DOM. |
| `app.js` | Interface : état, éditeur 2D, multi-sélection et alignement, aperçu 3D, i18n. |
| `style.css` | Styles (thème clair/sombre via variables CSS). |
| `page.html` | Squelette HTML avec marqueurs `<!--STYLE-->`, `<!--CORE-->`, `<!--APP-->`, `<!--META-->`. |
| `locales/*.json` | Traductions (en, fr). Pour une langue : ajouter `xx.json` et l'ajouter à `LANGS` et aux boutons `[data-l]`. |
| `build.js` | Assemble les sorties. |
| `test.js` | Tests Node du maillage : `node test.js`. |
| `og-image.png` | Image de partage 1200×630. |

## Build
    node build.js                                   # sortie dans le dossier parent
    SITE_URL=https://exemple.fr/gridfinikey/ node build.js
Produit `gridfinikey/` (index.html + locales/ + og-image.png, à héberger tel quel) et `gridfinikey-standalone.html` (un seul fichier, traductions incluses).
`SITE_URL` sert aux balises Open Graph/Twitter : sans lui, l'image de partage est en chemin relatif.

## Couvercle (vitrine)
Liste « Couvercle » dans les Réglages : les murs montent au-dessus de la surface (hauteur libre pour les keycaps) au lieu d'augmenter la profondeur.
- **Plaque acrylique (se pose)** : le haut des murs porte une feuillure (palier + mince lèvre extérieure de 0,8 mm) où la plaque se pose, dépassant de 1 mm pour la saisir. La plaque est un **rectangle à angles arrondis** qui suit le contour du bin (rayon Gridfinity 3,75 mm, ramené à 3,75 − 0,8 − jeu). Le bouton d'export donne le STL de la plaque seule (cercles à 12 segments par coin).
- **Bin Gridfinity (empilable)** : le haut des murs est arrondi au multiple de 7 mm et reçoit le lip d'empilement (0,7 / 1,8 / 1,9 = 4,4 mm), pour poser un autre bin (ou une autre vitrine) dessus.
Le lip est construit d'après la spec trouvée en ligne (pas de test d'empilement physique) : vérifiez avec un bin réel.

## Signature sous la base
Case « Graver Gridfinikey v1.0 » : sur le pied avant-gauche, le texte est **gravé en creux** de 0,4 mm (police 5×7, pixel 0,4 mm) ; le dessous du pied reste parfaitement plan. Le texte est écrit en miroir : il se lit en retournant le bac d'avant en arrière (face avant vers soi). Le texte est continu : une seule fenêtre de 28,4 × 7 mm sous le pied, sans arête. Imprimez à 0,2 mm de couche : des traits de 0,4 mm pour 0,4 mm de profondeur sont à la limite d'une buse de 0,4.

## Limites connues
Pas de guides d'aimant pendant le glissement. L'aperçu 3D charge three.js r128 depuis un CDN. Distances entre slots mesurées sur l'axe le plus favorable (pas en euclidien).
