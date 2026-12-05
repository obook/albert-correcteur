# Interface en français, anglais, espagnol et allemand

Document de conception, 5 décembre 2026.

## Intention

L'interface de l'extension n'existe qu'en français. Elle doit exister dans
les quatre langues que l'extension corrige et traduit déjà, sur Firefox,
Thunderbird et Chromium.

Elle suit la langue des menus du navigateur. Aucun réglage visible : une
clé de stockage permet d'en forcer une autre pour les essais.

## Périmètre

Traduit (environ 230 textes, compte approximatif) :

- les deux pages de réglages (`popup.html`, `popup-settings.html`), avec
  leurs messages d'état et la section des limites du compte ;
- les popups de correction, de reformulation et de traduction ;
- les menus contextuels, les notifications, les badges, les infobulles et
  les toasts ;
- les annonces pour lecteurs d'écran et les attributs `aria-label` ;
- les messages d'erreur, y compris ceux formés par le script de fond ;
- les noms des langues et les libellés des tons de reformulation ;
- la description de l'extension.

Hors du chantier, inchangé, à traiter plus tard :

- les explications des fautes : celles du modèle restent écrites dans la
  langue du texte corrigé (`{{LANG}}` des prompts), celles de
  `verification/regles-locales.js` en français ;
- les consignes envoyées au modèle (`prompts/`, `tone` des personas,
  `LANG_NAMES` de `service-langue.js`) ;
- les champs `description` et `example` des personas, que l'interface
  n'affiche pas ;
- les messages de la console ;
- les fiches des stores, le site et la documentation.

"Albert Correcteur" ne se traduit pas.

## Contraintes

- Aucune dépendance externe.
- Le code commun reste commun : un seul jeu de textes pour les trois
  cibles.
- Les scripts de contenu, de composition et d'affichage de message
  partagent un espace de noms ; un fichier injecté deux fois ne doit rien
  casser (voir `tests/test-popup-globals.js`).
- Sous Chromium, le service worker s'arrête et redémarre : le choix de
  langue se relit à chaque démarrage.
- La clé de stockage `langue` désigne déjà la langue de correction.

## Approches

1. `browser.i18n` seul. Standard et léger, mais il suit la langue du
   navigateur sans possibilité de choix. Écartée : impossible d'y forcer une langue.
2. Fichiers de textes propres à l'extension, avec une petite fonction de
   lecture. **Retenue** : permet de forcer une langue, sans dépendance.
3. Charger à la main les `messages.json` de `_locales` par `fetch`. Il
   faudrait les déclarer accessibles aux pages web et attendre leur
   chargement dans chaque contexte. Écartée.

## Conception

### Choix de la langue

Pas de sélecteur : il a été essayé puis retiré, les utilisateurs ayant un
navigateur dans leur langue. La clé `langueInterface` (`auto` par défaut,
`fr`, `en`, `es`, `de`) reste lue et suivie, pour essayer les quatre langues
depuis la console de l'extension sans changer celle de Firefox.

### Langue effective

Un choix explicite l'emporte. En `auto`, on prend le début de
`browser.i18n.getUILanguage()` s'il vaut `fr`, `en`, `es` ou `de`, sinon
`fr`.

### Textes

- `sources-commun/util/i18n.js` publie un objet global unique (nom proposé :
  `AlbertI18n`), utilisable dans le service worker comme dans les pages.
- `sources-commun/util/i18n/{fr,en,es,de}.js` contiennent chacun un
  dictionnaire clé vers texte. Les quatre sont chargés partout, ce qui
  rend la lecture synchrone.
- `t(cle, parametres)` remplace les `{nom}` du texte. Une clé absente
  donne le texte français, à défaut la clé.
- Les pluriels passent par `Intl.PluralRules`, avec les clés `cle.one` et
  `cle.other` (toute autre catégorie retombe sur `other`).
- Les nombres suivent la langue effective (remplacer le `fr-FR` de
  `popup-limits.js`).
- Seule la lecture du réglage est asynchrone : `i18n.js` expose une
  promesse que tout code produisant du texte au démarrage attend (script de
  fond en particulier).

### Chargement

Les cinq fichiers entrent dans toutes les listes de scripts : `background`
et `content_scripts` des manifests, `importScripts` du service worker,
`COMPOSE_JS`, `MESSAGE_JS` et les balises `<script>` des pages.

### Changement de réglage

Chaque contexte écoute `storage.onChanged` :

- le script de fond renomme les menus par `contextMenus.update` (ou
  `menus.update` sous Thunderbird) ;
- les pages déjà ouvertes n'ont pas à être rechargées : la prochaine popup
  ou annonce utilise la nouvelle langue ;
- les pages de réglages ouvertes prennent la langue à la réouverture.

### Pages HTML

Les textes portent un attribut (`data-i18n`, et son équivalent pour
`title`, `placeholder`, `alt`, `aria-label`). Un script les remplit au
chargement et règle `lang` sur la langue effective.

### Accessibilité

- Les popups et annonces injectées dans une page portent `lang` avec la
  langue effective, la page hôte pouvant être dans une autre langue.
- Dans une popup, ce qui n'est pas un texte d'interface garde sa langue :
  extraits, suggestions, texte d'origine, reformulations et explications du
  modèle prennent celle du texte corrigé, les explications des règles
  locales prennent `fr`. Il faut pour cela marquer les corrections locales
  avant `mergeCorrections` et conserver `result.lang` dans les scripts de
  composition de Thunderbird. La langue d'un message de reformulation
  n'est pas garantie : il prend celle du texte.
- Le texte traduit garde le `lang` de la langue cible, comme aujourd'hui.

### Description de l'extension

`sources-commun/_locales/{fr,en,es,de}/messages.json` ne contiennent que
la description, avec `default_locale: "fr"` dans les trois manifests
(Thunderbird a sa propre clé, son texte différant). Elle suit la langue du
navigateur, pas le réglage : le gestionnaire de modules ne permet pas
mieux.

## Vérification

- Un test Node vérifie que les quatre dictionnaires ont les mêmes clés et
  les mêmes `{paramètres}`, et que toute clé écrite en toutes lettres dans
  le code ou le HTML existe.
- Les tests existants qui comparent des messages français chargent le
  dictionnaire français.
- `tests/test-popup-langue.js` vérifie en plus qu'un choix `en` affiche la
  popup de traduction en anglais.
- À l'oeil : les deux pages de réglages et les popups dans les quatre
  langues, l'allemand étant le plus long.

## Limites

L'anglais, l'espagnol et l'allemand seront écrits sans relecture par des
natifs.

## Laissé au réalisateur

Noms des clés, ordre des travaux et découpage en commits, du moment que
chaque étape laisse les tests au vert. Publication d'une version : seulement
à la demande.
