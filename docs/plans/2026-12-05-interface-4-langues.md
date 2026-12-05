# Plan : interface en quatre langues

**But :** l'interface en français, anglais, espagnol et allemand, avec un
réglage "Langue de l'interface".

**Architecture :** un objet global `AlbertI18n` et un dictionnaire par
langue, chargés partout. Seul le choix enregistré se lit de façon
asynchrone. La description de l'extension passe par `_locales`.

**Depuis :** le sélecteur de la tâche 2 a été retiré, la clé reste.

**Conception :** `docs/specs/2026-12-05-interface-4-langues-design.md`

## Contraintes

- Aucune dépendance externe ; Node 22 et Firefox pour les tests.
- Clé de stockage `langueInterface` : `auto` (défaut), `fr`, `en`, `es`,
  `de`. La clé `langue` reste celle de la correction.
- Repli : `fr`. "Albert Correcteur" ne se traduit pas.
- Restent tels quels : prompts, `LANG_NAMES` de `service-langue.js`,
  explications des fautes, messages de la console.
- Le texte français affiché ne change pas.
- Chaque tâche : `CI=1 bash tests/run-all.sh` au vert, puis un commit.

## À surveiller à la relecture

1. Navigateur en `it-IT` ou `pt-BR` : l'interface est en français.
2. Navigateur en `en-GB` ou `de-CH` : anglais, allemand.
3. Réglage changé pendant qu'une page est ouverte : la popup suivante est
   dans la nouvelle langue, sans rechargement.
4. Service worker Chromium redémarré : le premier message d'erreur est
   déjà dans la langue choisie.
5. Scripts de composition injectés deux fois : les dictionnaires restent.

## Tâche 1 : socle

**Fichiers :** créer `sources-commun/util/i18n.js`,
`sources-commun/util/i18n/{fr,en,es,de}.js`, `tests/test-i18n.js`,
`tests/aide-i18n.js` (charge le socle et le français pour les tests).
Modifier les trois manifests, `service-worker.js`, `COMPOSE_JS`,
`MESSAGE_JS`, `popup.html`, `popup-settings.html`.

**Interfaces produites :**

- `AlbertI18n.textes[code]` : objet clé vers texte
- `AlbertI18n.langue` : langue effective, `fr` avant lecture
- `AlbertI18n.pret` : promesse résolue une fois le choix lu
- `AlbertI18n.langueEffective(choix, langueNavigateur) -> code`
- `AlbertI18n.t(cle, params)` et `AlbertI18n.tn(cle, n, params)`
- `AlbertI18n.appliquer(racine)` : attributs `data-i18n`,
  `data-i18n-title`, `data-i18n-placeholder`, `data-i18n-alt`,
  `data-i18n-aria-label`

- [ ] Écrire `test-i18n.js`, qui charge les vrais fichiers par `vm` :
  - `langueEffective("auto", "it-IT") === "fr"`, `("auto", "en-GB") ===
    "en"`, `("auto", "de-CH") === "de"`, `("es", "de") === "es"`,
    `("xx", "en") === "en"`
  - `t` remplace `{mot}` par `a$&{b}` sans l'interpréter
  - clé absente en anglais : texte français ; absente partout : la clé
  - `tn("x", 0)` prend `x.one` en français, `x.other` en anglais
  - les quatre dictionnaires ont les mêmes clés et les mêmes paramètres
  - toute clé littérale de `t(`, `tn(` et `data-i18n*` existe
  - charger deux fois les fichiers ne vide rien
  - un `storage.onChanged` sur `langueInterface` change `langue`
- [ ] Le voir échouer, écrire le socle, charger les cinq fichiers en tête
  de chaque liste (après `browser-shim.js`), le voir passer.

## Tâche 2 : pages de réglages et réglage

**Fichiers :** `popup.html`, `popup-settings.html`, `popup.js`,
`popup-settings.js`, `popup-models.js`, `popup-limits.js`,
`popup-status.js`, dictionnaires ; adapter `test-model-selection.js` et
`test-limits-display.js` avec `aide-i18n.js`.

- [ ] Sélecteur `#langue-interface` : "Auto", "Français", "English",
  "Español", "Deutsch" ; changement : enregistre puis `location.reload()`.
- [ ] Textes en `data-i18n*` ou `t()`, après `await AlbertI18n.pret` ;
  `documentElement.lang` suit la langue.
- [ ] `popup-limits.js` : `toLocaleString(AlbertI18n.langue)`.

## Tâche 3 : script de fond

**Fichiers :** `service-api.js`, `service-rate-limit.js`,
`service-fallback.js`, les deux `service-menus.js`, `personas.js`,
dictionnaires ; adapter `test-message-erreur.js`,
`test-parse-rate-limit-429.js`, `test-personas.js`.

- [ ] Tout message destiné à l'utilisateur passe par `t()` ; le
  traitement d'un message attend `AlbertI18n.pret`.
- [ ] Libellés des personas : clé `persona.<id>`.
- [ ] Menus titrés après `pret`, renommés par `contextMenus.update` /
  `menus.update` au changement de `langueInterface`.

## Tâche 4 : popups communes et Firefox/Chromium

**Fichiers :** `lang-names.js`, `popup-traduction.js`, `popup-layout.js`,
`toast.js`, les dossiers `affichage`, `popup-contenu`, `correction`,
`etat`, `verification`, `demarrage` de `sources-firefox`.

- [ ] `Albert.LANG_LABELS`, `LANG_NAMES_LOWER` et `nomLangue` lisent la
  langue courante à chaque appel (accesseurs, mêmes noms).
- [ ] Textes par `t()` et `tn()` (compte d'erreurs).

## Tâche 5 : Thunderbird

**Fichiers :** `sources-thunderbird/compose/`, `message/`, `service/`.

- [ ] Mêmes règles que la tâche 4.

## Tâche 6 : attributs `lang`

- [ ] Popups, toasts, badges et annonces : `lang = AlbertI18n.langue`.
- [ ] Extraits, suggestions, original, reformulations, explications du
  modèle : `lang` du texte corrigé ; conserver `result.lang` dans
  `compose-check.js`.
- [ ] `mergeCorrections` marque les corrections locales
  (`local: true`) ; leur explication porte `lang="fr"`. Test de
  `mergeCorrections` sur ce marquage.

## Tâche 7 : description, test Firefox, documentation

**Fichiers :** `sources-commun/_locales/{fr,en,es,de}/messages.json`, les
trois manifests, `test-structure.js`, `test-popup-langue.js`, `README.md`,
`CHANGELOG.md`.

- [ ] `default_locale: "fr"` et `__MSG_description__`
  (`__MSG_descriptionThunderbird__` pour Thunderbird) ; test des quatre
  fichiers dans `test-structure.js`.
- [ ] `test-popup-langue.js` : avec `langueInterface: "en"`, le titre et le
  bouton "Copy" sont en anglais.
- [ ] `./build.sh` : les trois paquets contiennent `_locales`.

## Après le plan

Publier une version, sur demande, puis vérifier la mise à jour
automatique de Firefox et de Thunderbird avec les noms `-signe` et
`-non-signe`.
