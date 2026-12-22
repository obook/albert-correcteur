# Déclaration d'accessibilité - Auguste

**Date de mise à jour :** 2026-12-22

## État de conformité

L'extension Auguste est en **conformité partielle** avec le RGAA 4.1.2, niveau AA.

Nous avons relu le code, calculé les contrastes et testé le clavier dans Firefox et Chromium. Nous n'avons pas audité les 106 critères, cette fiche ne donne donc pas de taux de conformité. Il reste à essayer l'extension avec un lecteur d'écran.

## Technologies

JavaScript, HTML et CSS, avec l'API WebExtensions : Manifest V2 pour Firefox et Thunderbird (128 et plus), Manifest V3 pour Chromium (109 et plus).

## Utilisation au clavier

| Action | Firefox et Chromium | Thunderbird |
|--------|---------------------|-------------|
| Ouvrir une correction | Tab jusqu'au badge, puis Entrée ou Espace | Tab jusqu'au mot souligné, puis Entrée ou Espace |
| Relancer la vérification | Entrée ou Espace sur le badge, s'il ne signale aucune erreur | Entrée ou Espace sur le badge |
| Passer d'une erreur à l'autre | Boutons Précédent et Suivant de la popup | Idem |
| Fermer la popup | Échap | Échap |

## Critères vérifiés

| Critère RGAA | Statut | Détail |
|--------------|--------|--------|
| 1.1 Alternative des images porteuses d'information | Conforme | Texte alternatif sur le logo et le QR code |
| 1.2 Images décoratives ignorées | Conforme | `aria-hidden` ou `alt` vide |
| 3.1 Information donnée autrement que par la couleur | Conforme | Icône différente, nombre d'erreurs et message textuel |
| 3.2 Contraste des textes (4,5:1) | Conforme | Minimum calculé dans les popups : 4,63:1 |
| 3.3 Contraste des composants (3:1) | Conforme | Bordures des champs de configuration : 3,36:1 (clair), 4,31:1 (sombre) |
| 7.1 Compatibilité avec les technologies d'assistance | À confirmer | Rôles et noms présents dans le code, non essayés avec un lecteur d'écran |
| 7.3 Scripts utilisables au clavier | Conforme | Voir le tableau ci-dessus |
| 7.5 Messages de statut | À confirmer | `role="status"` et `aria-live="polite"`, non essayés avec un lecteur d'écran |
| 8.7 Changements de langue | Conforme | Attribut `lang` sur les textes corrigés ou traduits |
| 9.1 Titres | Conforme | `<h2>` masqué visuellement dans chaque popup |
| 10.4 Texte agrandi à 200 % | Conforme | Taille réglable de 90 à 200 % dans l'onglet Réglages |
| 10.7 Focus visible | Conforme | Contour de 2 px |
| 11.1 Étiquettes des champs | Conforme | `<label>` ou `aria-label` |
| 11.5 Champs de même nature regroupés | Conforme | Choix du thème dans un `radiogroup` étiqueté |
| 11.9 Intitulé des boutons | Conforme | `aria-label` sur les boutons en symbole |
| 12.8 Ordre de tabulation | Partiel | Le badge suit les champs simples, pas les éditeurs riches (voir les limites) |
| 12.9 Pas de piège au clavier | Conforme | Tab reste dans la popup, Échap en sort et rend le focus |

## Limites connues

- Dans Firefox et Chromium, les mots soulignés ne reçoivent pas le focus : on passe par le badge.
- Dans un éditeur riche (messagerie en ligne, par exemple), Tab peut passer par d'autres boutons de la page avant d'atteindre le badge. C'est aussi le cas de quelques champs simples, selon la mise en page du site.
- Le contraste des soulignements et du badge dépend du fond de la page visitée.
- Cette déclaration ne couvre pas les sites où Auguste s'affiche.

## À faire

- Essais avec NVDA et Orca.
- Audit des critères restants.

## Contact

Pour signaler un problème d'accessibilité, ouvrir un [ticket](https://github.com/obook/albert-correcteur/issues).
