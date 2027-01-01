# Auguste - Le correcteur avec l'IA Albert

**(ex Albert-Correcteur)**

Extension indépendante, non éditée par la DINUM.

![Licence](badges/licence.svg)
![Firefox](badges/firefox.svg)
![Thunderbird](badges/thunderbird.svg)
![Chromium](badges/chromium.svg)
![IA](badges/ia.svg)
![RGPD](badges/rgpd.svg)

**Site de présentation** : [obook.github.io/albert-correcteur](https://obook.github.io/albert-correcteur/) | **Documentation** : [PDF](docs/documentation.pdf)

**Extension** de correction orthographique et grammaticale et de traduction pour Firefox, Thunderbird et Chromium, propulsée par l'API [Albert](https://albert.sites.beta.gouv.fr/) (DINUM). Elle détecte les erreurs dans les champs texte des pages web (Firefox et Chromium) et dans la fenêtre de composition de courriel (Thunderbird), propose des corrections en un clic et permet de traduire n'importe quel texte sélectionné vers une des quatre langues au choix : français, anglais, espagnol, allemand.

**Téléchargement .xpi (signé par Mozilla)** : [RELEASES](https://github.com/obook/albert-correcteur/releases) | **Sécurité** : [SECURITE](SECURITE.md) | **Accessibilité** : [RGAA](ACCESSIBILITE.md)

| Correction | Reformulation | Traduction |
|:---:|:---:|:---:|
| ![Fautes soulignées dans un champ et fenêtre qui propose "envoie" à la place de "envois"](docs/images/correction.png) | ![Fenêtre de reformulation avec deux versions d'un message dans le ton Clair](docs/images/reformulation.png) | ![Fenêtre de traduction d'un texte français vers l'espagnol](docs/images/traduction.png) |

## Fonctionnalités

- Interface en français, anglais, espagnol et allemand : elle suit la langue du navigateur (français pour toute autre langue)
- Bouton marche/arrêt dans le popup de configuration, avec effet immédiat dans les pages ouvertes
- Vérification désactivable site par site (Firefox et Chromium)
- Taille du texte des popups et des notifications réglable de 90 à 200 % dans le popup de configuration
- Vérification automatique adaptée au quota API (debounce calculé depuis le rpm du compte)
- Vérification immédiate au collage de texte
- Vérification du champ de saisie dès le focus
- Vérification manuelle en cliquant sur le badge Auguste dans le coin du champ
- Soulignements colorés selon le type d'erreur :
  - **Rouge** : orthographe
  - **Orange** : grammaire
  - **Bleu** : style
- Popup de suggestion avec explication et correction en un clic (fermeture par Échap ou clic en dehors)
- Badge à trois états : gris avant vérification, croix rouge s'il y a des fautes, coche verte sinon ; deux points tournent pendant la vérification
- Indication visuelle d'une panne API (badge ambre cliquable pour relancer la vérification, message explicite en bulle d'aide)
- Auto-fallback de modèle après deux 429 consécutifs (large -> medium -> small pendant 60 s)
- Résolution des alias serveur via `/v1/models` pour aligner les requêtes sur les identifiants canoniques des modèles
- Affichage de l'usage du jour (rpd, tpd) synchronisé avec `/v1/usage` (depuis minuit UTC) dans le popup de configuration
- Fonctionne sur les `<textarea>`, `<input>` et les éléments `contenteditable` (Firefox et Chromium)
- Compatible avec les éditeurs riches : CKEditor, TinyMCE, Quill, ProseMirror, Draft.js, Lexical, WhatsApp Web, Slack (Firefox et Chromium)
- Gestion des saisies IME (langues CJK) sans déclenchement intempestif
- Désactivation automatique du correcteur natif du navigateur sur les champs suivis (Firefox et Chromium)
- Masquage automatique des éléments d'Auguste lors de l'ouverture d'une modale Bootstrap (Firefox et Chromium)
- Injection dans les iframes et éditeurs intégrés (Firefox et Chromium)
- Détection automatique des nouveaux champs ajoutés dynamiquement, SPA, etc. (Firefox et Chromium)
- Respect de la limite API (fenêtre glissante 60 s via la classe partagée `Albert.RollingWindow`, backoff adaptatif calculé depuis le rpm du compte, lecture du Retry-After dans l'en-tête HTTP et dans le corps de la réponse 429)
- Accessibilité (RGAA) : attributs ARIA sur le badge, les popups et annonces pour lecteurs d'écran
- Mises à jour automatiques via `updates.json` (Firefox et Thunderbird vérifient périodiquement les nouvelles versions ; sous Chromium, la mise à jour se fait par le Chrome Web Store)
- Reformulation via le menu contextuel (clic droit dans un champ de saisie)
- Traduction via le menu contextuel (clic droit sur n'importe quelle sélection de texte)
  - Langues de traduction : français, anglais, espagnol, allemand
  - Détection automatique de la langue source
  - Traduction automatique à l'ouverture dans la dernière langue choisie
  - Bouton "Copier" pour récupérer le résultat
- Compteurs d'usage dans le popup de configuration : fautes corrigées, textes reformulés et traduits, temps de relecture économisé (estimation), remise à zéro dans l'écran Réglages

## Prérequis

- Firefox 128 ou supérieur, Thunderbird 128 ou supérieur ou un navigateur Chromium récent (Chrome, Edge, Brave...)
- Une clé API Albert (réservée aux agents de la fonction publique d'État) : [Demander un accès](https://ia.numerique.gouv.fr/outils-ia/albert-api/)

## Installation

### <img src="images/firefox.png" width="18" alt="Firefox"> Firefox

1. Télécharger `auguste-firefox-signe_X.Y.Z.xpi` depuis les [Releases GitHub](https://github.com/obook/albert-correcteur/releases)
2. Dans Firefox : `about:addons` → roue dentée → "Installer un module depuis un fichier"
3. Sélectionner le fichier `.xpi`

Le `.xpi` est signé automatiquement par Mozilla (canal unlisted) lors du pipeline CI/CD, ce qui permet l'installation sur Firefox standard sans manipulation. Si l'examen de Mozilla tarde, le workflow `signature` ajoute le fichier à la release dès qu'il est signé.

**Configuration** : cliquer sur l'icône Auguste dans la barre d'outils de Firefox.

### <img src="images/thunderbird.png" width="18" alt="Thunderbird"> Thunderbird

1. Télécharger `auguste-thunderbird-non-signe_X.Y.Z.xpi` depuis les [Releases GitHub](https://github.com/obook/albert-correcteur/releases)
2. Dans Thunderbird : Menu > Modules complémentaires > roue dentée > "Installer un module depuis un fichier..."
3. Sélectionner le fichier `.xpi`

**Configuration** : ouvrir une fenêtre de rédaction, puis cliquer sur l'icône Auguste dans la barre d'outils de composition.

### <img src="images/chromium.png" width="18" alt="Chromium"> Chromium (Chrome, Edge, Brave...)

1. Ouvrir la [fiche Auguste du Chrome Web Store](https://chromewebstore.google.com/detail/albert-correcteur/fgmcgbjfopmllhhbfimobcnkgobdpbfa)
2. Cliquer sur "Ajouter à Chrome"

Le navigateur installe ensuite les mises à jour.

Pour charger une version non publiée, construire le dossier avec `./build.sh chromium` (ou `build.bat chromium` sous Windows), ouvrir `chrome://extensions`, activer le "Mode développeur", puis "Charger l'extension non empaquetée" et sélectionner `release-chromium/auguste-chromium/`.

**Configuration** : cliquer sur l'icône Auguste dans la barre d'outils du navigateur.

## Fonctionnement

L'extension utilise l'endpoint `/v1/chat/completions` de l'API Albert (compatible OpenAI) avec des prompts système spécialisés (correction, reformulation, traduction) qui demandent au modèle de retourner les résultats au format JSON structuré. Les prompts sont stockés dans des fichiers texte éditables (`sources-commun/prompts/`).

Pour les `<textarea>`, `<input>` et les éditeurs riches (CKEditor, TinyMCE, etc.), un overlay transparent est positionné par-dessus le champ pour afficher les soulignements sans modifier le contenu. L'overlay synchronise 31 propriétés CSS (police, crénage, césure, espacement, etc.) pour un alignement au pixel près. Les offsets renvoyés par le LLM sont recalibrés automatiquement en recherchant le mot erroné dans le texte réel. Pour les éléments `contenteditable` simples, les erreurs sont directement encapsulées dans des `<span>`.

Voir [ARCHITECTURE.md](ARCHITECTURE.md) pour l'arborescence, les flux et les détails techniques.

## Conformité RGPD

- Aucune bibliothèque externe : pas de CDN, pas de dépendance tierce, tout est embarqué dans l'extension
- Aucun appel réseau du code de l'extension en dehors du serveur API Albert configuré par l'utilisateur
- Seul le contrôle de mise à jour, fait par Firefox et Thunderbird eux-mêmes, interroge `raw.githubusercontent.com` (`updates.json`), puis GitHub pour télécharger le `.xpi` : ni texte saisi ni clé API n'y sont envoyés
- Détection de langue locale : réalisée côté client sans appel externe
- Compteurs d'usage stockés uniquement dans le stockage local du navigateur, jamais transmis
- Polices système uniquement (`-apple-system`, `Segoe UI`, etc.)
- Les données saisies ne transitent que vers le serveur API Albert choisi

## Développement

### Tester l'extension non signée avec Firefox Developer Edition

Le fichier `.xpi` distribué est signé par Mozilla, mais pendant le développement il faut charger une version non signée. Firefox standard refuse les extensions non signées ; il faut utiliser **Firefox Developer Edition** (ou Nightly).

1. **Installer Firefox Developer Edition** depuis le [site officiel de Mozilla](https://www.mozilla.org/fr/firefox/developer/)
2. **Désactiver la vérification des signatures** :
   - Ouvrir `about:config` dans la barre d'adresse
   - Accepter l'avertissement
   - Rechercher `xpinstall.signatures.required` et passer la valeur à `false`

   > Cette option n'est disponible que sur Developer Edition, Nightly et ESR : elle n'existe pas sur Firefox standard.

3. **Charger l'extension** via `about:addons` → roue dentée → "Installer un module depuis un fichier..." et sélectionner le `.xpi` non signé

**Alternative : chargement temporaire** (ne persiste pas après redémarrage) :
- Ouvrir `about:debugging#/runtime/this-firefox`
- Cliquer sur "Charger un module complémentaire temporaire..."
- Sélectionner le fichier `manifest.json` à la racine du répertoire source

### Essayer une autre langue d'interface

Sans changer la langue du navigateur : dans `about:debugging`, "Examiner" sur l'extension, puis dans la console :

```js
browser.storage.local.set({langueInterface: "de"})
```

Valeurs : `fr`, `en`, `es`, `de` et `auto` pour suivre de nouveau le navigateur.

### Tester l'extension sous Chromium

Les navigateurs Chromium acceptent les extensions sans signature, en mode développeur :

1. Construire le paquet avec `./build.sh chromium` (ou `build.bat chromium` sous Windows)
2. Ouvrir `chrome://extensions` et activer le "Mode développeur"
3. Cliquer sur "Charger l'extension non empaquetée" et sélectionner le dossier `release-chromium/auguste-chromium/`
4. Après chaque modification du code, relancer le build puis cliquer sur le bouton de rechargement de l'extension

Pour inspecter le service worker (les logs du fond), cliquer sur le lien "service worker" depuis la fiche de l'extension dans `chrome://extensions`.

## Auteur

Olivier Booklage (Académie de Bordeaux)

## Licences

- **Code source** : [licence MIT](LICENSE)
- **Logo** : modifié d'après celui du projet [Albert](https://albert.sites.beta.gouv.fr/) (DINUM), sous [licence Ouverte Etalab 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2.0)
- **Logo Firefox** : sous [Mozilla Public License Version 2](https://www.mozilla.org/en-US/MPL/2.0/)
- **Logo Thunderbird** : sous [licence Creative Commons Attribution 3.0 Non Transposé](https://creativecommons.org/licenses/by/3.0/deed.fr)
- **Logo Chromium** : issu des sources de Chromium, sous [licence BSD](https://chromium.googlesource.com/chromium/src/+/main/LICENSE)
- **Règles anti-tics du prompt de reformulation** : inspirées de [Stop Slop](https://hvpandya.com) (c) 2025 Hardik Pandya, sous licence MIT
- **Logos des éditeurs de modèles** (`sources-commun/icons/editeurs/`) : marques de leurs éditeurs, reprises de la [page des modèles d'Albert API](https://ia.numerique.gouv.fr/outils-ia/albert-api/mod%C3%A8les/)

> Firefox est une marque déposée de la Mozilla Foundation. Thunderbird est une marque déposée de MZLA Technologies Corporation.
