# Roadmap Albert Correcteur

Idées à venir, numérotées `R..`. Les nouvelles s'ajoutent en bas avec le
prochain numéro libre.

Une case à cocher marque une action, cochée quand elle est faite. Les
puces sans case sont des constats, il n'y a rien à y exécuter.

## À venir

- [ ] **R01.** Dictée vocale depuis le badge, pour saisir un texte à la voix avant correction.
  - Le moteur existe : Albert expose `/v1/audio/transcriptions` (relevé dans son `openapi.json` le 25/08/2026), en `multipart/form-data`, champs `file` et `model` obligatoires, plus `language`, `prompt`, `response_format` et `temperature`.
  - Le coût est dans la capture, pas dans l'appel : `getUserMedia` appelé depuis un content script demande le micro au nom du site, la fenêtre de permission afficherait le nom du site visité et sa politique de permissions peut le refuser. Depuis une page d'extension l'origine est propre, mais la popup d'action se ferme dès qu'elle perd le focus, il faudrait donc un panneau latéral ou un onglet.
  - Budget estimé : environ 150 lignes (`MediaRecorder`, envoi multipart, insertion dans le champ, états d'interface).
  - Le badge est l'ancrage naturel : il est déjà posé à côté de chaque champ éditable et la boucle "je saisis, l'extension corrige" est celle du projet. Sans code, la dictée du système (Win+H sous Windows) écrit déjà dans n'importe quel champ.
  - [ ] Confirmer le nom du modèle audio. `/health/models` demande une clé.
  - [ ] Vérifier le comportement de `getUserMedia` depuis un content script sur Firefox 128.

- [ ] **R03.** Étendre l'exclusion du texte cité à Firefox, pour les webmails (Zimbra en premier).
  - Thunderbird ne soumet plus la citation depuis le 03/09/2026 (`sources-commun/util/citations.js`), ni en texte brut depuis le 15/12/2026 (`span[_moz_quote]`). Le module est partagé et couvre déjà les marqueurs des webmails : `blockquote` sans attribut et les `data-marker` de Zimbra (`__QUOTED_TEXT__`, `__DIVIDER__`, `__SIG__`), vérifiés par `tests/test-citations.js`. Il n'y a pas de nouveau code de repérage à écrire.
  - Le gain attendu est celui mesuré sous Thunderbird : sur une réponse ordinaire, 464 caractères soumis au lieu de 8 623 et une réponse du modèle d'autant plus rapide.
  - Le point délicat est la vérification incrémentale, absente de Thunderbird : `albert-check.js` décale déjà les offsets d'un `baseOffset` quand un seul paragraphe a changé. Deux décalages empilés sont l'endroit où cela peut déraper. La parade est de placer le filtre tout en amont, dans `getTextContent()` : l'incrémental travaille alors sur le texte réduit sans le savoir et le seul décalage vers le DOM se fait au rendu.
  - Le filtre ne doit pas s'appliquer aux `<textarea>` et aux `<input>`, dont la valeur n'a pas de structure HTML : `getTextContent()` renvoie `el.value` pour eux et il n'y a rien à écarter.
  - [ ] Ajouter `util/citations.js` aux `content_scripts` de `sources-firefox/manifest.json`, après `util/inner-text.js`.
  - [ ] Brancher le filtre dans `Albert.getTextContent()` (`sources-firefox/etat/albert-utils.js`), pour les seuls champs éditables riches.
  - [ ] Ramener les offsets vers le champ dans `albert-check.js`, en vérifiant l'interaction avec le chemin incrémental.
  - [ ] Vérifier sur un vrai Zimbra que les marqueurs sont bien ceux attendus : ils n'ont été observés que dans la documentation, pas sur une instance.

- [ ] **R04.** Renommer le projet "Auguste" et passer en 1.0.0, après la 0.9.19.
  - Noms retenus le 20/12/2026 :
    - titre principal "Auguste", sous-titre "Le correcteur avec l'IA Albert" ;
    - "Auguste - Correcteur avec l'IA Albert" dans les stores et la liste des extensions, qui n'ont qu'un champ pour le nom ;
    - dans la description, "Corrige, reformule et traduit vos textes" et "Extension indépendante, non éditée par la DINUM" ;
    - "Auguste" dans l'interface ("Reformuler avec Auguste"), "Albert" restant pour l'API : clé, modèles, limites ;
    - "anciennement Albert Correcteur" dans la description et les notes de version pendant quelques mois.
  - Faisable sur les trois cibles sans perte de réglages ni de mise à jour (étude du 06/12/2026), à condition de garder les identifiants gecko, l'élément du Chrome Web Store et `update_url`.
  - Dépôt GitHub à garder : [un renommage redirige tout sauf les sites Pages](https://docs.github.com/en/repositories/creating-and-managing-repositories/renaming-a-repository), le site et la page de confidentialité liée au Store disparaîtraient. La documentation ne dit rien de `raw.githubusercontent.com`, où se lisent les mises à jour.
  - Impact faible pour Thunderbird et Firefox. Chrome demande une fiche, des captures et une page de confidentialité à jour, un nouvel examen et un envoi à la main.
  - Environ 70 occurrences de "Albert Correcteur", dont 28 dans les dictionnaires. "Albert" seul désigne aussi l'API de la DINUM, qui garde son nom ; une quinzaine de textes par langue désignent l'outil.
  - Les noms internes (`Albert.`, classes CSS, fichiers `albert-*`) restent. Renommer les fichiers d'une release est facultatif et demande de reprendre `release.yml`, `signature.yml` et `pages.yml`.
  - Environ une demi-journée de travail, plus l'examen du Store.
  - [x] Publier d'abord une 0.9.16, pour éprouver les nouveaux workflows. Publiée le 13/12/2026.
  - [x] Décider si l'extension parle en "Auguste". Oui, décidé le 20/12/2026.
  - [x] Choisir l'icône. Faite le 20/12/2026 : branche bleue du logo d'Albert et coche rouge.
  - [ ] Faire confirmer par la DINUM que son logo peut être modifié (licence Ouverte 2.0 d'après le README).
  - [ ] Décider des noms de fichiers et de la mention "expérimentale".
  - [x] Chercher "Auguste" à l'INPI. Fait le 20/12/2026 par TMview, sans recherche des noms proches à l'oreille :
    - la [marque française 4772108 "Auguste"](https://www.tmdn.org/tmview/#/tmview/detail/FR500000004772108) (AUGUSTE SAS, Lyon, 2021) est enregistrée et couvre en classe 42 la conception, la maintenance et la location de logiciels ;
    - [auguste.io](https://auguste.io/) est un assistant IA français qui rédige des posts pour les entreprises (Auguste Tech) ; aucune marque trouvée à son nom ;
    - le sous-titre ne lève pas le risque, "Auguste" restant l'élément distinctif.
  - [ ] Avant la 1.0.0, obtenir l'accord du titulaire de la marque ou l'avis d'un conseil en propriété industrielle, sinon changer de nom.
  - [ ] Vérifier le nom affiché dans la fiche AMO.
