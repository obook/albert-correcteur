# Fiche de sécurité - Auguste

**Date de mise à jour :** 2026-12-22
**Référentiels :** guide ANSSI de développement sécurisé et règles de développement de la DINUM. Nous avons fait cette évaluation nous-mêmes, en relisant le code.

## Permissions

| Permission | Cible | Usage |
|------------|-------|-------|
| `storage` | Toutes | Clé API, préférences, dictionnaire personnel |
| `contextMenus` | Firefox, Chromium | Menu contextuel (reformuler, traduire) |
| `notifications` | Firefox, Chromium | Prévenir que le menu ne peut pas agir sur la page |
| `menus` | Thunderbird | Menu contextuel |
| `compose` | Thunderbird | Fenêtre de composition, nettoyage du message avant l'envoi |
| `messagesRead`, `messagesModify` | Thunderbird | Traduction dans le message affiché |
| `clipboardWrite` | Thunderbird | Bouton Copier de la traduction |
| `activeTab` | Thunderbird | Sans doute redondante avec `compose` et `messagesModify` (non testé) |
| `https://albert.api.etalab.gouv.fr/*` | Toutes | API Albert |
| `http://127.0.0.1/*`, `http://localhost/*` | Toutes | Serveur local (llm-proxy, Ollama, LM Studio) |

Sous Firefox et Chromium, les scripts de contenu s'exécutent sur toutes les pages (`<all_urls>`), car un champ à corriger peut se trouver n'importe où.

## Réseau

- L'extension n'appelle que l'URL d'API configurée, celle d'Albert par défaut.
- Cette URL doit être en HTTPS. Auguste n'accepte le HTTP que vers la machine elle-même. Il vérifie l'URL à l'enregistrement et avant chaque appel (`apiBaseAutorisee`).
- La clé passe dans l'en-tête `Authorization`, jamais dans l'URL.
- Routes utilisées : `/v1/chat/completions`, `/v1/models`, `/v1/limits` (`/v1/me` en repli) et `/v1/usage`.
- L'extension ne contacte aucun service tiers et n'envoie pas de télémétrie.
- Firefox et Thunderbird cherchent eux-mêmes les mises à jour sur `raw.githubusercontent.com`, puis téléchargent le `.xpi` sur GitHub. Ni texte ni clé n'y sont envoyés.

## Textes envoyés à l'API

Auguste envoie le texte des champs à l'API pendant la saisie, sans attendre un clic. Le bouton marche/arrêt de la popup suspend ces envois.

Il n'envoie pas :

- les champs autres que le texte (mot de passe, courriel, URL, recherche, nombre) ;
- les champs `<input>` reconnus comme identifiant, code à usage unique, carte bancaire ou IBAN, d'après `autocomplete`, `id` et `name`.

Limite : si le site ne nomme pas un champ sensible de façon reconnaissable, Auguste le traite comme un texte ordinaire.

## Stockage

Tout est dans `storage.local`, sans synchronisation :

- clé API, URL de l'API, modèle ;
- marche/arrêt, thème, langue de correction, taille du texte, dernier onglet ouvert ;
- mots ignorés, dernière langue de traduction, dernier style de reformulation ;
- compteurs d'usage, mode clair ou sombre du navigateur (Chromium).

La clé API n'est pas chiffrée : toute personne qui a accès au profil du navigateur peut la lire.

## Menaces et mesures

| Menace | Mesure |
|--------|--------|
| Injection de code (XSS) | Textes de l'utilisateur et de l'API écrits par `textContent` ou `createTextNode`. `innerHTML` ne sert qu'à vider un élément. Ni `eval()` ni `Function()`. |
| Réponse d'API malformée | Structure vérifiée avant usage, message à l'utilisateur si elle est invalide |
| Interception réseau | HTTPS obligatoire hors de la machine locale |
| Script tiers dans les pages de l'extension | CSP `script-src 'self'`, avec `object-src 'none'` (Firefox, Thunderbird) ou `object-src 'self'` (Chromium) |
| Détection de l'extension par un site (Chromium) | Ressources exposées limitées à quatre icônes et trois feuilles de style, avec `use_dynamic_url` |
| Dépassement des limites de l'API | Fenêtre glissante de 60 s, lecture de `Retry-After`, repli sur un modèle plus petit après deux réponses 429 |
| Fuite par la console | Le contenu des réponses illisibles n'est pas journalisé |

Limites :

- le détail d'une erreur HTTP (500 premiers caractères) est écrit dans la console de l'extension et peut citer une partie du texte ;
- l'interface insérée dans une page est dans un shadow DOM ouvert, lisible par les scripts de cette page.

## Développement

- Aucune dépendance dans l'extension livrée. `web-ext`, à version fixée, ne sert qu'à l'envoi à Mozilla.
- Les identifiants de signature sont dans les secrets GitHub, pas dans le dépôt.
- La CI lance les tests avant chaque release et publie les empreintes dans `SHA256SUMS`.
- `tests/test-donnees-sensibles.js` vérifie les URL acceptées et les champs exclus. Aucun test ne porte sur les injections.

## Signaler une faille

Utiliser le [signalement privé de GitHub](https://github.com/obook/albert-correcteur/security/advisories/new) (compte GitHub nécessaire). Ne pas ouvrir de ticket : ils sont publics.

En cas de fuite d'une clé API, la révoquer dans son compte Albert puis en enregistrer une nouvelle.
