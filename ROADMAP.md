# Roadmap Auguste

Idées à venir, numérotées `R..`. Les nouvelles s'ajoutent en bas avec le
prochain numéro libre.

Une case à cocher marque une action, cochée quand elle est faite. Les
puces sans case sont des constats, il n'y a rien à y exécuter.

## À venir

- [ ] **R03.** Étendre l'exclusion du texte cité à Firefox, pour les webmails (Zimbra en premier).
  - Thunderbird ne soumet plus la citation depuis le 03/09/2026 (`sources-commun/util/citations.js`), ni en texte brut depuis le 15/12/2026 (`span[_moz_quote]`). Le module est partagé et couvre déjà les marqueurs des webmails : `blockquote` sans attribut et les `data-marker` de Zimbra (`__QUOTED_TEXT__`, `__DIVIDER__`, `__SIG__`), vérifiés par `tests/test-citations.js`. Il n'y a pas de nouveau code de repérage à écrire.
  - Le gain attendu est celui mesuré sous Thunderbird : sur une réponse ordinaire, 464 caractères soumis au lieu de 8 623 et une réponse du modèle d'autant plus rapide.
  - Le point délicat est la vérification incrémentale, absente de Thunderbird : `albert-check.js` décale déjà les offsets d'un `baseOffset` quand un seul paragraphe a changé. Deux décalages empilés sont l'endroit où cela peut déraper. La parade est de placer le filtre tout en amont, dans `getTextContent()` : l'incrémental travaille alors sur le texte réduit sans le savoir et le seul décalage vers le DOM se fait au rendu.
  - Le filtre ne doit pas s'appliquer aux `<textarea>` et aux `<input>`, dont la valeur n'a pas de structure HTML : `getTextContent()` renvoie `el.value` pour eux et il n'y a rien à écarter.
  - [ ] Ajouter `util/citations.js` aux `content_scripts` de `sources-firefox/manifest.json`, après `util/inner-text.js`.
  - [ ] Brancher le filtre dans `Albert.getTextContent()` (`sources-firefox/etat/albert-utils.js`), pour les seuls champs éditables riches.
  - [ ] Ramener les offsets vers le champ dans `albert-check.js`, en vérifiant l'interaction avec le chemin incrémental.
  - [ ] Vérifier sur un vrai Zimbra que les marqueurs sont bien ceux attendus : ils n'ont été observés que dans la documentation, pas sur une instance.

- [ ] **R06.** Réglage "Vérification automatique / au clic sur le badge".
  - Au clic, rien ne part vers Albert sans action de l'utilisateur et le quota dure plus longtemps.
  - Complète "Activé sur ce site", qui répond à la même attente de confidentialité.
  - [ ] Couper en mode "au clic" les vérifications au focus, à la frappe, au collage et le cycle périodique.
  - [ ] Garder le badge gris tant que le texte n'est pas vérifié.

- [ ] **R07.** Prévenir avant l'envoi d'un courriel qui contient encore des fautes (Thunderbird).
  - `sources-thunderbird/service/service-compose-cleanup.js` écoute déjà `compose.onBeforeSend` pour nettoyer le message.
  - Seules les fautes déjà trouvées comptent : une panne ou un quota atteint chez Albert ne doit jamais bloquer un envoi.
  - [ ] Choisir comment poser la question, `onBeforeSend` n'affiche rien par lui-même.
  - [ ] Ajouter un réglage pour couper l'avertissement.

- [ ] **R08.** Raccourcis clavier : faute suivante, appliquer la suggestion, reformuler.
  - Les boutons Précédent et Suivant existent dans la popup de correction (`Albert.navigateError`), mais il faut d'abord ouvrir la popup.
  - [ ] Choisir des combinaisons libres dans Firefox, Chrome et Thunderbird. La clé `commands` du manifest laisse l'utilisateur les changer.

- [ ] **R09.** Ton de reformulation "Langage clair", pour écrire aux usagers et aux familles.
  - Phrases courtes, mots courants, sigles expliqués. Il s'ajoute aux six tons de `sources-commun/util/personas.js`.
  - [ ] Écrire la consigne et la comparer aux tons "Concis et factuel" et "Bienveillant pour parent" sur des textes réels.
  - [ ] Traduire le libellé dans les quatre langues.

- [ ] **R10.** Passer la signature Firefox à `web-ext` 8.
  - La CI utilise `web-ext@7.11.0` (`.github/workflows/release.yml` et `.gitlab-ci.yml`). Sous Node 22, il affiche l'avertissement `DEP0044` sur `util.isArray`, sans effet sur la signature.
  - La commande `sign` a changé en version 8. Les options à passer pour le canal `unlisted` sont à confirmer.
  - [ ] Lire les notes de version de `web-ext` 8 pour la commande `sign`.
  - [ ] Essayer sur une version de test avant une vraie publication : une erreur bloquerait le `.xpi` Firefox.

- [ ] **R11.** Retirer les secondes des noms de modèles.
  - "Approfondi, ≈ 30 s" date du 2026-11-18. Le 2026-12-31, le large répondait en 4 à 5 s, le medium en 5 à 6 s et le small en moins de 1 s (deux essais chacun, via llm-proxy).
  - [ ] Garder "Rapide", "Équilibré" et "Approfondi" dans les clés `modele.*` des quatre langues.

- [ ] **R12.** Vérifier quel modèle recommander.
  - Le small est environ six fois plus rapide que le medium. On ne sait pas s'il trouve autant de fautes.
  - [ ] Comparer small, medium et large avec `tests/run-correction-corpus.sh`.
  - [ ] Refaire les mesures de vitesse un jour ouvré : elles dépendent de la charge d'Albert.
  - [ ] Changer `MODELE_CONSEILLE` (`sources-commun/util/model-aliases.js`) seulement si les résultats le justifient.

- [ ] **R13.** Finir la popup de configuration.
  - [ ] Pouvoir annuler le retrait d'un mot ignoré.
  - [ ] Pouvoir afficher la clé saisie, pour repérer un collage incomplet.
  - [ ] Avec un autre serveur qu'Albert, dire que la clé est facultative.
  - [ ] Ajouter le lien "État du service" quand Albert ne répond pas.

- [ ] **R14.** Terminer la publication de la 1.3.0.
  - [ ] Remplacer les captures de l'ancienne popup sur le Chrome Web Store.
  - [ ] Cocher "Sponsorships" dans les réglages du dépôt GitHub pour afficher le bouton Sponsor.
  - [ ] Choisir entre "Albert API" et "IA Albert" dans le README, le site et la description de l'extension. La popup écrit "Albert API".

- [ ] **R15.** Rédiger un brouillon à partir d'une consigne, dans le champ ou le courriel.
  - À faire après R09, dont le ton servira aussi à la rédaction.
  - Risque principal : le modèle invente une date, un délai ou un article de loi.
  - Le message auquel on répond n'est pas transmis, il contient les données d'un tiers.
  - [ ] Écrire le prompt : une information absente devient `[date à préciser]`.
  - [ ] L'essayer sur une dizaine de consignes réelles. Abandonner R15 si les modèles d'Albert inventent encore des faits.
  - [ ] Ajouter un clic droit "Rédiger..." qui ouvre une fenêtre avec une consigne et un ton.
  - [ ] Afficher le brouillon dans la fenêtre et l'insérer seulement au clic.
