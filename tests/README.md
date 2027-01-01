# Tests unitaires

Tests automatisés pour Auguste. Aucune dépendance externe : les tests n'utilisent que `assert` (Node.js natif). `test-popup-langue.js` et `test-taille-texte.js` demandent en plus Firefox et Node 22 (pilotage dans `aide-firefox.js`) ; sans eux ils sont ignorés, sauf en CI où ils échouent.

## Lancer les tests

```bash
./tests/run-all.sh
```

Ou un seul fichier :

```bash
node tests/test-detect-language.js
```

## Écrire un test

Tester le code de l'extension, jamais une copie : une copie reste au vert quand le vrai code change. `aide-source.js` charge les fichiers voulus dans Node, avec des bouchons pour le navigateur et une heure simulée.

## Contrat de l'API d'Albert

```bash
node tests/contrat-api-albert.js
```

Les suites simulent les réponses d'Albert et restent au vert quand Albert change son format. Ce script lit le schéma public de l'API (`openapi.json`, sans clé) et vérifie les routes et les champs que le code utilise. Il passe par le réseau : `run-all.sh` ne le lance pas, la CI le lance chaque lundi (`contrat-api.yml`).

## Suites de tests

| Fichier | Tests | Ce qui est vérifié |
|---------|-------|--------------------|
| `test-structure.js` | 62 | Arborescence du projet, manifest.json (permissions, icônes, scripts), dossiers métier, fichiers supprimés, licence |
| `test-ecrans.js` | 77 | Popup de configuration dans Firefox : première ouverture, états de la connexion, enregistrement, réglages, site ouvert |
| `test-contrastes.js` | 4 | Contrastes des textes et des composants de la popup de configuration, dans les deux thèmes |
| `test-taille-texte.js` | 12 | Réglage de la taille du texte dans Firefox : bornes, mémorisation, popup et notification, défilement |
| `test-parse-rate-limit-429.js` | 25 | Lecture du Retry-After (en-tête HTTP, champ JSON `retry_after`, message texte), limite journalière alignée sur minuit UTC, type de limite (rpm/rpd/tpm/tpd), message affiché |
| `test-pannes.js` | 12 | Panne d'Albert : notification après 30 s, arrêt des envois, reprise au clic, message de llm-proxy, modèle surchargé, coche réservée à un texte vérifié |
| `test-verification-partielle.js` | 4 | Un seul paragraphe modifié : corrections sur le bon mot, avec ou sans lignes vides |
| `test-consignes.js` | 5 | Consigne envoyée selon le modèle qui répond et la langue reconnue |
| `test-traduction-ordre.js` | 8 | Deux traductions demandées de suite, réponses dans le désordre, langue déjà traduite |
| `test-modele-autre-serveur.js` | 5 | Nom du modèle envoyé à Albert ou à un autre serveur |
| `test-prompt-templates.js` | 18 | Fichiers prompts (correction, reformulation, traduction), placeholders, substitution des langues |
| `test-detect-language.js` | 16 | Détection de langue (FR/EN/ES/DE), repli sur le français, casse, ponctuation, mélanges |
| `test-popup-langue.js` | 5 | Popup de traduction cliquée dans Firefox : choix de la langue, déplacement par le bandeau, longue traduction gardée à l'écran |
| `test-traduction-longue.js` | 3 | Texte long traduit en entier, message si la réponse de l'API est interrompue |
| `test-i18n.js` | 16 | Interface en quatre langues : choix de la langue, dictionnaires complets, aucun texte en dur |
| `test-pluriel.js` | 16 | Pluralisation française : règles en -eu, -au, -al et leurs exceptions |
| `test-regles-locales.js` | 19 | Fautes signalées sans l'API ("tout les", "sa va") et phrases correctes à ne pas toucher |
| `test-position-mot.js` | 9 | Mot visé par une correction, dans le script de fond et dans Thunderbird |
| `test-compose-envois.js` | 8 | Envois automatiques de Thunderbird : pas de doublon, texte tapé pendant l'attente, frappe annulée, pause après un quota atteint |
| `test-curseur-thunderbird.js` | 8 | Curseur gardé en place quand les soulignements de Thunderbird changent, mesuré dans Firefox |
| `test-clavier.js` | 16 | Corrections et réglages au clavier dans Firefox : place du badge, ouverture, focus, noms des boutons |
| `test-donnees-sensibles.js` | 26 | URL d'API acceptées et champs jamais envoyés à l'API |
| `test-a-majuscule.js` | 10 | "A" sans accent en début de phrase ("A quel", "A demain", "A bientôt") et textes à ne pas signaler |
| `test-model-selection.js` | 15 | Identifiant préféré d'un modèle, libellé du sélecteur, présélection du modèle recommandé |
| `test-debounce-rpm.js` | 13 | Calcul du debounce adaptatif depuis le rpm du compte |
| `test-find-real-offset.js` | 13 | Recherche d'offset réel, décalage après corrections, mots dupliqués, proximité |
| `test-auto-fallback.js` | 11 | Auto-fallback de modèle après deux 429 consécutifs (large -> medium -> small), fenêtre 60 s, reset sur succès |
| `test-inner-text-segments.js` | 11 | Correspondance entre les offsets de innerText et les nœuds texte, mesurée sur Gecko |
| `test-rate-limit.js` | 11 | Limites de débit (rpm/rpd) avec fenêtre glissante `Albert.RollingWindow`, changement de jour, temps d'attente |
| `test-recalibrate-offsets.js` | 11 | Recalibrage des offsets renvoyés par le LLM |
| `test-rolling-window.js` | 11 | Classe `Albert.RollingWindow` : `add`, `total`, `secondsUntilNextSlot`, `reset`, éviction d'événements |
| `test-merge-limits.js` | 9 | Fusion des limites API (regroupement par type, valeur minimale, null/illimité) |
| `test-personas.js` | 9 | Personas de reformulation : identifiants, libellés, ton associé |
| `test-trim-suggestion.js` | 9 | Nettoyage des suggestions du LLM |
| `test-filter-ignored.js` | 10 | Dictionnaire personnel : filtrage des mots ignorés, casse, partage entre onglets |

**Total** : 49 suites, dont les principales sont décrites ici.

## Corpus d'intégration

`tests/run-correction-corpus.sh` mesure le taux de détection des fautes par modèle Albert sur un jeu de phrases de référence (`tests/corpus/correction-samples.json`). Contrairement aux suites unitaires, ce test interroge l'API réelle et nécessite une clé.

```bash
# Tester tous les modèles (large, medium, small)
ALBERT_API_KEY=sk-xxx ./tests/run-correction-corpus.sh

# Limiter à un modèle
ALBERT_API_KEY=sk-xxx ./tests/run-correction-corpus.sh openweight-medium
```

La clé est lue uniquement dans la variable d'environnement (jamais passée en argument). Si la clé est rejetée à la première requête, le script s'arrête immédiatement plutôt que d'épuiser le corpus.

Le script utilise le bon fichier de prompt selon le modèle (cf. `service-prompts.js`), affiche par phrase la détection sous la forme `trouvés/attendus`, signale les faux positifs sur les phrases correctes et calcule un taux de détection global par modèle. Il permet de mesurer l'effet d'une modification de prompt avant intégration.

## Pipeline CI/CD

Les tests sont exécutés automatiquement par GitHub Actions sur chaque tag `v*` (voir `.github/workflows/release.yml`). Le workflow enchaîne ensuite les builds Firefox, Thunderbird et Chromium, l'envoi à Mozilla, la création de la release et la mise à jour de `updates.json`. Le `.xpi` Firefox est ajouté par `signature.yml` une fois signé.
