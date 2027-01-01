# Journal des modifications

Toutes les modifications notables de ce projet sont consignées dans ce fichier.

Le format s'inspire de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/)
et le projet suit le [versionnage sémantique](https://semver.org/lang/fr/).

## [Non publié]

### Corrigé
- Dans Thunderbird, le curseur ne saute plus au bord du mot quand un
  soulignement apparaît ou disparaît.
- Dans Thunderbird, les soulignements reviennent quand on annule une frappe, par
  exemple un espace tapé puis effacé.

## [1.4.1] - 2027-01-01

### Modifié
- Revenir à une langue déjà traduite l'affiche aussitôt, sans nouvel appel, tant
  que la fenêtre de traduction est ouverte.

### Corrigé
- Dans Firefox et Chromium, modifier un texte qui contient des lignes vides ne
  décale plus les corrections et n'en fait plus disparaître.
- Un texte court en espagnol n'est plus pris pour du français et rendu sans
  traduction.
- Quand le grand modèle est saturé, le modèle de secours reçoit la consigne
  faite pour lui.
- Dans Firefox et Chromium, le badge n'affiche plus la coche quand la
  vérification a échoué ou a été interrompue. Il reste gris.
- Changer vite de langue de traduction n'affiche plus la mauvaise traduction.
- Sur un autre serveur qu'Albert, le modèle "openai/gpt-oss-120b" fonctionne.
  Auguste le demandait sous un nom propre à Albert.

## [1.4.0] - 2027-01-01

### Ajouté
- Le ton de reformulation "Clair", pour écrire aux usagers.
- Une documentation en PDF, ouverte par le lien "Aide" de la popup.

### Modifié
- Les tons de reformulation ont des noms plus courts : Neutre, Administratif,
  Professionnel, Concis et Clair.
- "Vérifier sur ce site" devient "Activé sur ce site".
- La liste des modèles n'affiche plus de durée, trop variable.
- L'accueil s'ouvre sur le bilan. Un problème de connexion s'affiche avant lui.
- Sous "Connecté", l'accueil écrit "Modèle : Équilibré" au lieu de "Équilibré".
- Le temps économisé s'écrit "environ 44 min", sans le symbole "≈". Le message
  de quota épuisé ne l'utilise plus non plus.
- Sur un site coupé, l'accueil explique mieux ce qui reste possible par le clic
  droit.
- Réglages, Aide, Soutenir le projet et Code source sont des boutons, à la
  place des liens. "Code source" passe des réglages à "Soutenir le projet".
- Le texte des boutons est noir au lieu de bleu, clair en thème sombre.
- Pour remettre les compteurs à zéro, le bouton rouge "Effacer" devient
  "Confirmer", sans couleur d'alerte.
- La traduction connaît des termes administratifs courants : recours gracieux,
  arrêté, titre de séjour.

### Retiré
- Les tons "Pédagogique pour élève" et "Bienveillant pour parent", réservés à
  l'école.

### Corrigé
- Dans Thunderbird, corriger un mot court pouvait modifier un autre mot : dans
  "Je vais a Paris", le "a" de "vais" était remplacé.
- Auguste ne signale plus "sa tombe", "Thérésa", "avant tout les élèves" ni
  "pas du tout les mêmes". Il n'écrit plus "vsœux" ou "quatres".
- "Tout les jours" en début de phrase garde sa majuscule une fois corrigé.
- Dans Firefox et Chromium, un mot ignoré dans un onglet l'est aussi dans les
  autres et n'est plus perdu. Un mot retiré des réglages ne revient plus.
- Dans Thunderbird, un texte n'est plus envoyé deux fois si Albert tarde. Ce qui
  est tapé pendant l'attente est vérifié à son tour. Après un quota atteint, les
  envois automatiques attendent la fin du délai.
- Le gras ajouté par le modèle est retiré des traductions et des
  reformulations.
- Dans Firefox et Chromium, la traduction ne coupe plus le texte à 2 000
  caractères. Si un texte est trop long pour Albert, un message le dit.

## [1.3.0] - 2026-12-31

### Ajouté
- Dans Firefox et Chromium, "Vérifier sur ce site" coupe la vérification sur
  le site ouvert, cadres intégrés compris. Le clic droit pour reformuler ou
  traduire reste disponible. Les sites exclus sont listés dans les réglages.
- La popup de configuration dit si Auguste est connecté, à l'arrêt, si le
  modèle n'est plus servi, si la clé est refusée ou si le serveur ne répond pas.
- À la première ouverture, elle indique à quel serveur partiront les textes.
- L'usage du jour s'affiche en jauge.
- Un bouton ouvre PayPal pour soutenir le projet, à côté du QR code.

### Modifié
- L'accueil de la popup montre l'état, le site ouvert, le bilan et l'usage du
  jour. Les réglages, la connexion et le soutien au projet ont chacun leur
  écran, à la place des onglets.
- À la première ouverture, seule la clé est demandée. Le modèle conseillé est
  choisi d'office.
- Une clé ou une URL modifiée est vérifiée avant d'être enregistrée.
- Le modèle est enregistré dès qu'il est choisi. La liste dit ce que chacun
  apporte (équilibré, rapide, approfondi) et le conseillé vient en tête.
- Sans choix enregistré, le thème suit celui du système. Il était sombre.
- Les limites du compte n'affichent plus les sigles rpd et tpd.
- Dans la popup de configuration, chaque message s'affiche à l'endroit de
  l'action. Plus aucun ne recouvre la page.
- Le sous-titre devient "Le correcteur avec Albert API".

## [1.2.0] - 2026-12-28

### Ajouté
- Si Albert ne répond pas après 30 secondes, une notification prévient d'une
  panne possible. Ses boutons ouvrent le choix du modèle et la page d'état
  d'Albert.

### Modifié
- Quand Albert est en panne, Auguste arrête ses envois automatiques. Un clic
  sur le badge ambre relance la vérification.
- Auguste affiche le message de panne de llm-proxy.
- Auguste distingue un modèle surchargé d'une panne.

### Corrigé
- La même erreur s'affichait à chaque vérification.
- Dans Thunderbird, le badge devenait rouge en cas d'erreur, comme pour une
  faute. Il est maintenant ambre et explique l'erreur au survol.
- Le cadre ambre du badge cachait le focus au clavier.
- "A quel endroit ?", "A demain" et "A bientôt" en début de phrase n'étaient
  pas signalés : il faut "À".
- Dans Firefox et Chromium, les corrections ne s'ouvraient qu'à la souris.
  Entrée ou Espace sur le badge ouvre maintenant la première.
- Dans un champ simple, Tab passait par les autres boutons de la page avant
  d'atteindre le badge. Le badge vient maintenant avant eux.
- Le menu Correcteur / Reformuler et le choix du thème étaient inaccessibles au
  clavier.
- Les boutons "⊘", "✕" et "↻" ont un nom lisible par les lecteurs d'écran.
- Les boutons bleus, les croix de fermeture et les bordures des champs étaient
  trop pâles.

### Sécurité
- L'URL de l'API doit être en https://. Le http:// reste accepté vers
  localhost et 127.0.0.1. Si vous utilisiez une autre adresse http://,
  remplacez-la dans la configuration.
- Auguste n'envoie plus à l'API les champs de carte bancaire, d'IBAN et de code
  à usage unique qu'il reconnaît.
- Auguste ne recopie plus dans la console les réponses illisibles de l'API.

## [1.1.0] - 2026-12-21

### Ajouté
- Un bouton marche/arrêt à droite du titre, dans la popup de configuration.
  À l'arrêt, plus aucun texte n'est vérifié : badges, soulignements et entrées
  du menu contextuel disparaissent, le correcteur du navigateur est rétabli et
  l'icône de la barre d'outils devient grise. L'effet est immédiat dans les
  pages déjà ouvertes, et le choix est conservé au redémarrage.

### Modifié
- La popup de configuration a deux onglets, Connexion et Réglages, qui
  remplacent la page Paramètres. Elle s'ouvre sur Connexion tant que rien
  n'est configuré, puis sur le dernier onglet utilisé.
- Après la première configuration, la popup dit quoi faire ensuite.
- Le nombre de modèles disponibles ne s'affiche plus à chaque ouverture,
  seulement après un clic sur le bouton de rechargement.
- La reformulation ne transforme plus "il a été décidé" en "nous avons
  décidé" quand le texte ne dit pas qui décide.
- Les explications des fautes de participe passé et de "et / est" sont plus
  claires, sans flèches.

### Corrigé
- Avant Chrome 148, la popup de configuration ne répondait pas : impossible
  d'enregistrer la clé.
- Dans les champs, le badge était presque transparent : la coche verte et la
  croix rouge se confondaient. Il est maintenant deux fois plus opaque, et
  s'affiche en couleurs pleines au survol.
- Dans Firefox, le badge pouvait rester gris alors que des erreurs étaient
  soulignées dans le champ.
- Sur WhatsApp Web, la croix rouge restait affichée après l'envoi d'un
  message, sur le champ vide.
- Un mot en capitales sans son accent ("DROLE", "ECOLE") n'était pas signalé
  au milieu d'une phrase en minuscules. Le modèle large proposait la
  correction en minuscules.

## [1.0.1] - 2026-12-20

### Corrigé
- Sur x.com, le champ de rédaction n'était plus reconnu : c'est devenu un
  textarea qui ne mesure que 20 px de haut tant qu'il est vide, sous le seuil
  de 28 px. Le seuil de hauteur ne vaut plus pour les textarea.

### Modifié
- L'extension s'appelle "Auguste" dans Chrome, Firefox et Thunderbird, au lieu
  de "Auguste - Correcteur avec l'IA Albert".
- Les fichiers des releases s'appellent `auguste-*` au lieu de
  `albert-correcteur-*`.

## [1.0.0] - 2026-12-20

### Modifié
- Albert Correcteur s'appelle maintenant Auguste. Les réglages, la clé et
  les mises à jour sont conservés. "Albert" ne désigne plus que l'API.
- Nouveau logo, tiré de celui d'Albert : une coche remplace la branche
  gauche. Le badge est gris avant la vérification, puis montre une croix
  rouge s'il y a des fautes ou une coche verte sinon.

## [0.9.19] - 2026-12-20

### Ajouté
- La taille du texte se règle dans les paramètres, de 90 à 200 %, avec les
  boutons - et + et un bouton Réinitialiser. Le choix est enregistré et
  s'applique à la fenêtre de réglage, aux popups et aux notifications, sans
  recharger les pages ouvertes. Une popup plus haute que la fenêtre défile.

### Corrigé
- Chrome : l'icône de la barre d'outils passe en version claire quand le
  navigateur est en mode sombre, comme sous Firefox et Thunderbird.

## [0.9.18] - 2026-12-15

### Corrigé
- Un modèle qu'Albert ne propose plus est remplacé par openweight-medium.
  L'extension vérifie la liste des modèles au démarrage, à l'installation
  et quand Albert répond 404, puis refait l'appel. Avant, chaque correction
  échouait tant qu'on ne réenregistrait pas la configuration.
- Thunderbird : dans une réponse rédigée en texte brut, la citation n'est
  plus envoyée à Albert ni soulignée.

### Ajouté
- Test de contrat de l'API d'Albert, lancé chaque lundi par la CI : il lit
  le schéma public et vérifie les routes et les champs dont l'extension
  dépend. Les tests unitaires, qui simulent Albert, n'avaient pas vu le
  déplacement des limites vers `/v1/limits`.

## [0.9.17] - 2026-12-13

### Corrigé
- Les limites du compte s'affichent de nouveau. Depuis la version 0.9.6 de
  son API, Albert les publie sur `/v1/limits` et non plus sur `/v1/me` :
  la fenêtre de réglage annonçait "Aucune limite déclarée" et le délai de
  vérification retombait sur sa valeur par défaut. `/v1/me` reste lu en
  repli, pour llm-proxy et les versions antérieures d'Albert.

## [0.9.16] - 2026-12-13

### Ajouté
- L'interface existe en français, anglais, espagnol et allemand. Elle suit
  la langue du navigateur, avec le français par défaut.
- La fenêtre de réglage montre ce que l'extension a apporté : fautes
  corrigées, textes reformulés et traduits, avec une estimation du temps
  de relecture économisé. Les compteurs restent sur l'appareil et se remettent
  à zéro depuis les paramètres.

### Modifié
- Le modèle recommandé et présélectionné est openweight-medium, plus
  rapide que le large. Un modèle déjà enregistré est conservé.
- Les .xpi disent dans leur nom s'ils sont signés : "-signe" pour
  Firefox, "-non-signe" pour les autres. Un seul fichier chacun.
- Le titre de la fenêtre de réglage affiche la version précédée d'un "v".
- Les consignes de reformulation et de traduction écartent la virgule avant
  "et", le tiret long et le changement de guillemets. Les tons "formel" et
  "pédagogique" évitent le vocabulaire pompeux et les phrases hachées.
- Les messages de correction citent les mots entre apostrophes droites, ce
  qui évite d'avoir à échapper des guillemets dans le JSON renvoyé.

### Corrigé
- Le .xpi Firefox n'est ajouté à la release qu'une fois signé par
  Mozilla, automatiquement.

## [0.9.15] - 2026-12-05

### Corrigé
- Dans la popup de traduction, cliquer sur une langue de la liste ne faisait
  rien depuis la 0.9.13 : le déplacement par le bandeau captait le clic.

## [0.9.14] - 2026-12-02

### Corrigé
- Sur Pronote, les popups de reformulation et de traduction restaient
  dans le cadre de l'éditeur : rognées, elles ne bougeaient qu'à
  l'horizontale. Elles s'ouvrent maintenant par-dessus la page.

## [0.9.13] - 2026-12-02

### Corrigé
- Sur Pronote, la popup ne se déplaçait pas : la page bloquait les
  événements de la souris. Tout le bandeau sert aussi de poignée.

## [0.9.12] - 2026-11-28

### Retiré
- Permission `activeTab` sous Chromium et Firefox : l'extension ne s'en
  servait pas et le Chrome Web Store a refusé la 0.9.11 pour cela.

## [0.9.11] - 2026-11-25

### Ajouté
- Page de règles de confidentialité sur le site, exigée par le
  Chrome Web Store.

### Retiré
- Recherche par le sens dans une table Grist : l'option, cachée et
  désactivée, n'a jamais servi.

## [0.9.10] - 2026-11-24

### Corrigé
- Sur un thème sombre de Firefox ou de Thunderbird, l'icône de l'extension
  passe en couleurs claires : son bleu foncé se voyait mal.

### Modifié
- Le libellé de la clé API ne mentionne plus l'endpoint local.

## [0.9.9] - 2026-11-24

### Corrigé
- En thème sombre, les logos des éditeurs de modèles étaient peu visibles,
  celui d'OpenAI en particulier.

## [0.9.8] - 2026-11-24

### Corrigé
- Depuis la version 0.9.3 de l'API d'Albert, la fenêtre de configuration
  affichait "Cet endpoint ne publie pas les limites du compte." au lieu
  des quotas et de l'usage du jour. Elle les affiche de nouveau.
- Sans ces quotas, l'extension ne ralentissait plus les corrections avant
  d'atteindre la limite de requêtes par minute.

### Supprimé
- Les paliers EXP/PROD recopiés de la page tarifs d'Albert, qui ne
  suivaient pas ses changements.

## [0.9.7] - 2026-11-23

### Ajouté
- Une animation accompagne l'attente de la traduction. Les lecteurs d'écran
  annoncent cette attente.

### Corrigé
- Le menu des langues de la traduction restait blanc avec le thème sombre.
- Dans Firefox et Chromium, on ne pouvait pas sélectionner une partie du
  texte traduit.

## [0.9.6] - 2026-11-18

### Ajouté
- La fenêtre de configuration affiche le numéro de version.
- Le logo de l'éditeur du modèle choisi s'affiche à côté du menu des
  modèles.

### Modifié
- Quand Albert est en panne ou en maintenance, le message le dit et donne
  l'adresse de la page d'état. Un modèle introuvable est nommé.
- Le prompt de reformulation interdit d'inventer des faits et liste les
  tics d'écriture des IA à éviter. Sur 12 textes de test, l'effet n'est
  pas mesurable : medium et large n'en produisaient déjà pas, small les
  garde.
- La version pour navigateurs Chromium (Chrome, Edge, Brave...) s'appelle
  désormais Chromium et non plus Brave.

### Corrigé
- Pendant une panne d'Albert, le menu des modèles listait aussi les
  modèles d'embeddings, de rerank et d'audio.

## [0.9.5] - 2026-11-18

### Ajouté
- L'infobulle du badge indique le temps de réponse d'Albert, pour voir
  si l'attente vient du modèle.
- La liste des modèles indique le temps de réponse typique de chacun :
  environ 2 s pour small, 6 s pour medium, 30 s pour large.

### Corrigé
- Retour au prompt de correction complet pour les modèles medium et
  small : la version allégée de la 0.9.4 ratait plus de fautes.

## [0.9.4] - 2026-11-18

### Modifié
- Avec le modèle large, les soulignements arrivaient après plus de
  20 secondes. Le modèle raisonne désormais moins longtemps avant de
  répondre.
- Le prompt de correction des modèles medium et small passe de 22 Ko à
  6 Ko, pour des réponses plus rapides. L'ancien reste dans
  correction-complet.txt.

## [0.9.3] - 2026-11-16

### Ajouté
- Choix de la langue de correction : une langue par défaut dans les
  paramètres (automatique, français, anglais, espagnol, allemand) et un
  sélecteur dans la popup de correction pour le champ courant. Sur un texte
  anglais court, les suggestions étaient traduites en français.
- Thunderbird : le bouton Albert revient dans la fenêtre de rédaction, en
  plus de celui de la barre principale.

### Corrigé
- Après une erreur de l'API, le badge superposait encart ambre, bulle et
  points tournants. L'encart ne pulse plus et chaque relance repart d'un
  badge propre.
- Thunderbird : l'icône Albert n'apparaissait pas dans la rédaction quand
  l'API ne répondait pas. Les lectures des limites et des modèles ont un
  délai maximal de 10 secondes.
- Thunderbird : la popup de correction d'un mot proche du haut de l'éditeur
  passait sous la barre de mise en forme.

## [0.9.2] - 2026-11-15

### Ajouté
- Une notification signale que le menu contextuel ne peut pas agir sur la
  page : boutique d'extensions, pages internes du navigateur, PDF. Elle
  demande la permission `notifications`.
- La publication s'arrête si la version du tag diffère de celle des
  manifests ou du site.

### Corrigé
- Brave : la fenêtre de traduction ne s'ouvrait pas.
- Avec un proxy local (llm-proxy), les limites du compte s'affichent sans
  clé API. Sans clé ni adresse personnalisée, l'extension n'interroge plus
  Albert.
- Après une correction, Ctrl+Z restaurait le texte d'avant la correction
  et effaçait la saisie faite depuis.
- Les soulignements des zones de texte se décalaient à chaque frappe.
- Une reformulation remplaçait du texte sans rapport si le champ avait
  changé pendant son chargement. Sous Thunderbird, elle remplaçait la
  sélection courante au lieu de celle faite au clic sur le menu.
- Les messages temporaires ne se fermaient plus seuls. Les lecteurs d'écran
  recevaient une nouvelle zone d'annonce à chaque vérification.
- Après un dépassement de quota (429), chaque pause de frappe relançait une
  requête refusée. Une vérification demandée pendant une requête en cours
  était perdue.

## [0.9.1] - 2026-11-14

### Modifié
- Le projet est hébergé sur GitHub. Les mises à jour automatiques de Firefox
  et de Thunderbird, les téléchargements et le site de présentation passent
  par GitHub.

## [0.9.0] - 2026-11-14

### Ajouté
- La langue de traduction se choisit dans une liste déroulante au lieu de
  quatre boutons. La liste est faite maison : dans la fenêtre de rédaction de
  Thunderbird, un `<select>` ne s'ouvre pas au clic.
- Recherche par le sens dans une table Grist, à partir de la fenêtre de
  l'extension. L'option reste cachée et désactivée tant que la déclaration de
  collecte de données AMO n'est pas revue.

### Corrigé
- Sur x.com, l'ascenseur du champ de rédaction recouvrait le badge et les
  points tournants de la vérification. Le badge garde maintenant une marge
  avec le bord du champ et l'animation d'attente tient dans ses 16 px : le
  logo s'efface, deux points tournent à sa place.
- Traduire un texte vers sa propre langue le réécrivait en français. Le texte
  est maintenant rendu tel quel.
- Le lien de demande de clé API pointait vers l'ancien site Albert.

## [0.8.7] - 2026-11-04

### Corrigé
- Dans les bulletins de Pronote, cliquer sur une suggestion ne corrigeait pas
  l'appréciation : la case se fermait dès l'ouverture de la popup. Les popups
  de correction et de reformulation laissent maintenant la case ouverte. Au
  clavier, Tab fait entrer dans la popup.

## [0.8.6] - 2026-11-03

### Corrigé
- Dans un éditeur placé dans une iframe, comme le cahier de textes de Pronote,
  le cadre coupait la popup de correction : les suggestions restaient cachées
  et impossibles à cliquer. La popup s'affiche maintenant dans la page.

## [0.8.5] - 2026-10-23

### Corrigé
- Sur Facebook, dans un post ouvert depuis le fil, cliquer sur un mot souligné
  n'affichait rien quand l'extension "Tracking & Ad Removal on FaceBk" était
  active : elle arrêtait le clic avant qu'il n'atteigne le soulignement.
  L'extension capte maintenant le clic au niveau de la fenêtre.

## [0.8.4] - 2026-10-03

### Corrigé
- Dans une fenêtre modale, comme le cahier de texte d'EcoleDirecte, cliquer sur
  un mot souligné n'affichait rien : la popup s'ouvrait derrière la modale.
- Avec un serveur local sans clé API, la liste des modèles restait vide. La clé
  devient facultative.
- Thunderbird : le texte du badge et des notifications partait avec le
  courriel.
- Thunderbird : un texte collé au-dessus de la citation n'était pas vérifié.
- Le délai entre deux corrections pendant la frappe était deux fois trop long.
  L'extension lisait les quotas du compte en gardant le plus bas tous modèles
  confondus, soit 50 requêtes par minute sur un compte où openweight-code en
  autorise 100 : le debounce s'établissait à 3 000 ms au lieu de 1 500 ms.
  Albert ne nomme le modèle ni dans `/v1/me/info` ni le routeur dans
  `/v1/models`, mais les deux listes suivent le même ordre de création : les
  plafonds sont maintenant rattachés par rang, comme le fait llm-proxy. Quand
  les deux listes n'ont pas la même longueur, le plus bas plafond du compte
  reste appliqué et la popup indique qu'il n'appartient pas au modèle affiché.
- Des fautes n'étaient jamais signalées, sans trace ni dans la console ni dans
  le badge. Une règle de filtrage exigeait qu'une suggestion garde le "s"
  final du mot erroné, ce qui écartait toute correction consistant à le
  retirer ou à le remplacer : les pluriels en -aux ("chevals" pour
  "chevaux"), les composés à second élément invariable ("timbres-postes"
  pour "timbres-poste") et les mots invariables mal orthographiés
  ("parmis", "malgrés").

### Modifié
- Thunderbird ne soumet plus le texte cité ni la signature à l'API. Dans une
  réponse, ils représentent l'essentiel du corps : sur un fil ordinaire, 8 157
  des 8 623 caractères envoyés à chaque frappe. Le modèle mettait d'autant
  plus de temps à répondre et le badge tournait assez longtemps pour laisser
  croire que rien n'était corrigé. Seul le texte rédigé part maintenant et
  les offsets sont ramenés vers le corps du message avant l'affichage des
  soulignements.
- Le lien de demande de clé pointe vers albert.playground.etalab.gouv.fr.

## [0.8.3] - 2026-08-30

### Corrigé
- Un rectangle blanc apparaissait dans le coin haut gauche de la page. Le
  conteneur des éléments d'interface porte `contenteditable="false"` pour
  Thunderbird et les sites qui habillent leurs champs éditables avec un
  sélecteur `[contenteditable]` l'attrapaient au passage. Il est maintenant
  isolé des styles de la page.

## [0.8.2] - 2026-08-30

### Corrigé
- Sur x.com et les éditeurs de même famille, une correction s'écrivait dans le
  paragraphe où l'utilisateur avait laissé son curseur, en y recopiant la ligne
  corrigée. La sélection était posée trop tôt après le retour du focus dans
  l'éditeur, qui l'ignorait.
- Une correction appliquée après une autre pouvait viser une autre occurrence
  du même mot : le soulignement gardait la correction telle qu'elle était au
  moment du rendu, sans ses offsets recalibrés.
- Un champ trop petit portant `role="textbox"` recevait un badge : cet attribut
  dispensait du seuil de taille.

### Ajouté
- Une page d'essai `exemple/test-draftjs.html` monte un vrai Draft.js, avec
  blocs vides et rendu concurrent, pour reproduire ce que la structure simulée
  ne montre pas.

## [0.8.1] - 2026-08-30

### Corrigé
- Les webmails qui montent leur zone de rédaction dans une iframe sans URL
  (Roundcube, Zimbra, TinyMCE) n'étaient pas pris en charge du tout : ni badge,
  ni correction. Le script n'y était pas injecté.
- Un corps de document en designMode, forme classique de Zimbra, n'était pas
  reconnu comme champ texte.
- Dans ces éditeurs, badge, soulignements, popups et zone ARIA étaient insérés
  dans le corps du message : ils partaient avec le courriel et l'overflow du
  champ rognait les soulignements, invisibles.
- Les soulignements dérivaient dès le deuxième paragraphe d'un message, et
  tombaient à côté sur un mot en gras ou dans un lien.
- La popup de correction remontait hors de l'écran quand l'éditeur était plus
  petit qu'elle.

### Ajouté
- L'interface (popups, notifications) est isolée dans un shadow DOM. Les CSS
  de la page ne peuvent plus la déformer.
- Une page d'essai `exemple/test-iframes.html` couvre douze formes de champ en
  iframe.

## [0.8.0] - 2026-08-29

### Ajouté
- Les paliers documentés du modèle "code" (openweight-code) s'affichent dans
  le panneau des limites, qui n'indiquait rien pour ce modèle.
- Un lanceur `exemple/servir-test.sh` sert la page de test en HTTP et l'ouvre
  dans le navigateur. Les extensions ne s'injectent pas dans une page ouverte
  en file://.

### Corrigé
- Les corrections portant sur un passage à espace insécable étaient refusées
  avec "le texte a changé". Le cas est fréquent en français, où l'insécable
  précède ; : ! ? et habite les guillemets et les séparateurs de milliers.
- Une correction appliquée décalait mal les suivantes quand le mot n'était pas
  exactement là où le modèle l'annonçait. Le clic suivant tombait à côté.
- Sur x.com et les éditeurs de même famille, le remplacement s'écrivait
  parfois en fin de texte au lieu du mot visé.
- Un champ qui s'agrandit au focus ne recevait jamais son badge : il était
  mesuré trop tôt, avant son agrandissement.
- Ce même champ se repliait au clic sur un mot souligné, sur le badge ou dans
  la popup, qui lui prenaient le focus.
- Configuration : le gestionnaire de mots de passe de Firefox se proposait sur
  le champ "URL de l'API", qu'il prenait pour un identifiant.

## [0.7.0] - 2026-08-26

### Modifié
- Thunderbird : "Traduire avec Albert" en lecture de message affiche la popup
  dans le message lui-même, au lieu d'ouvrir une fenêtre à part. L'extension
  demande la permission "lire et modifier vos courriels tels qu'ils vous sont
  présentés", nécessaire à cette injection.
- Thunderbird : un seul bouton "Albert", dans la barre principale. Le bouton
  de la fenêtre de rédaction ouvrait le même panneau de configuration ; le
  badge et les menus contextuels y restent.
- Une seule popup de traduction pour Firefox, Brave et Thunderbird. Chaque
  cible avait la sienne, avec des écarts : bandeau, thème automatique ignoré,
  langues recopiées, pas de déplacement à la souris côté Thunderbird.
- Traduction : le choix de la langue se fait par des boutons. Dans la fenêtre
  de rédaction de Thunderbird, une liste déroulante ne s'ouvrait pas au clic.

### Corrigé
- Les popups ne peuvent plus être déplacées hors de la fenêtre et ne sautent
  plus d'une demi-largeur quand on saisit la poignée.
- Thunderbird : le bouton "Copier" de la traduction ne copiait rien depuis la
  fenêtre de rédaction. La copie passe par le script de fond.
- Thunderbird : dans la fenêtre de rédaction, les boutons et listes des
  popups déplaçaient le curseur d'édition au lieu d'agir.
- Thunderbird : chaque reformulation laissait deux écouteurs de souris actifs
  jusqu'à la fermeture de la fenêtre.
- Traduction : si Albert ne répond pas, "Traduction en cours" ne reste plus
  affiché sans fin.

## [0.6.6] - 2026-08-26

### Corrigé
- Configuration : le champ "Clé de l'API" affichait un mot de passe enregistré
  dans le navigateur à la place de la clé chargée depuis le stockage.
  Enregistrer depuis ce panneau remplaçait alors la vraie clé. Firefox et
  Thunderbird ignorent `autocomplete="off"` sur un champ de mot de passe ; le
  champ utilise maintenant `new-password`.

## [0.6.5] - 2026-08-26

### Corrigé
- Le délai d'attente d'une réponse de l'API passe de 30 à 300 secondes.
  openweight-large dépasse souvent 30 secondes et, derrière un proxy, l'attente
  peut aller plus loin. Les messages "Reformulation en cours" durent aussi
  longtemps.
- Thunderbird : deux badges pouvaient se superposer dans la fenêtre de
  composition. Une seconde injection des scripts repartait d'un état neuf et
  ajoutait un badge alors que le premier était toujours affiché.

## [0.6.4] - 2026-08-25

### Corrigé
- Configuration : le bloc "Limites du compte" ne s'affichait plus. La section
  porte l'attribut `hidden` depuis la mise en conformité HTML et le style en
  ligne qui servait à la révéler ne peut pas passer devant.
- Paramètres : le message "Aucun mot ignoré" avait disparu pour la même raison.
- Configuration : l'usage du jour restait à zéro dès que l'URL de l'API pointait
  sur un proxy, qui renomme les modèles. La correspondance se fait maintenant
  sur tous les noms d'un modèle, pas sur un seul identifiant.
- Configuration : l'usage du jour s'arrêtait à dix requêtes, l'API n'en renvoie
  pas davantage sans paramètre. Les événements sont maintenant paginés depuis
  minuit UTC.
- Configuration : quand les limites ne sont pas disponibles, la raison est
  affichée au lieu d'un bloc qui disparaît sans rien dire.

## [0.6.3] - 2026-08-25

### Modifié
- Configuration : l'URL de l'API passe avant la clé et le libellé "Clé API
  Albert" devient "Clé de l'API" puisque l'URL peut viser un autre serveur.

## [0.6.2] - 2026-08-24

### Corrigé
- Configuration : la liste des modèles restait vide quand l'URL de l'API
  pointait sur un proxy local compatible OpenAI. Le filtre réclamait le
  type de tâche ("text-generation") que seule l'API Albert publie ; une
  entrée sans ce champ est maintenant retenue. Les modèles de
  reconnaissance de texte dans l'image restent écartés.

## [0.6.1] - 2026-08-06

### Corrigé
- Thunderbird : l'extension était morte au chargement du compose avec
  l'erreur "Albert.buildInnerTextSegments is not a function". L'objet
  Albert, déclaré en constante lexicale, n'existait pas sur window et les
  modules partagés avec Firefox s'accrochaient à un second objet isolé.
- Thunderbird : un cadre clair entourait le badge. L'icône passait par une
  balise img dont la source moz-extension:// restait vide dans la fenêtre
  de composition ; elle est désormais posée en image de fond par la feuille
  de style.
- Thunderbird : le badge disparaissait quand le corps du message était vidé
  (sélection totale puis suppression, annulation, brouillon rechargé). Le
  badge, les popups et les notifications vivent maintenant dans un
  conteneur accroché à la racine du document, hors du corps éditable, et un
  observateur reconstruit le badge s'il disparaît malgré tout.
- Soulignements et remplacements décalés de plusieurs dizaines de
  caractères sur les longues réponses avec citation. La table de
  correspondance entre le texte analysé et les nœuds du document comptait
  les retours à la ligne de mise en forme du HTML sérialisé, que le rendu
  ignore. Elle est désormais mesurée sur le texte réel, plus rien n'est
  supposé.
- Thunderbird : l'erreur "Index or size is negative..." interrompait tout
  le rendu des soulignements quand deux corrections se chevauchaient et le
  clic sur le badge semblait sans effet.
- Thunderbird : un remplacement dont la position ne couvre plus exactement
  le mot erroné est refusé avec un message, au lieu d'écrire au mauvais
  endroit.
- Firefox : sur x.com, la suggestion cliquée s'insérait en fin de texte au
  lieu de remplacer le mot. Les éditeurs à modèle interne (Draft.js)
  synchronisent leur curseur après coup : l'insertion attend cette
  synchronisation et vérifie que la sélection couvre bien le mot.
- Configuration : les modèles de reconnaissance de texte dans l'image
  (OCR), inutilisables pour la correction, n'apparaissent plus dans la
  liste des modèles.

## [0.6.0] - 2026-08-05

### Corrigé
- Les vérifications s'arrêtaient dès qu'une correction était affichée : la
  migration des offsets écrasait le repère qui sert à éviter les requêtes en
  double, si bien que plus aucune analyse ne partait tant que le champ n'était
  pas vidé. C'est la cause principale du symptôme "ça marche, puis ça ne
  marche plus".
- Les appels à l'API ont désormais un délai maximal de 30 secondes. Sans lui,
  une requête acceptée mais jamais servie laissait le badge en chargement
  pendant plusieurs minutes.
- Thunderbird : les popups, notifications et annonces destinées aux lecteurs
  d'écran sont retirées du corps du message avant l'envoi. Un envoi effectué
  pendant qu'une popup était ouverte expédiait son contenu au destinataire.
- Thunderbird : après application d'une suggestion, le mot corrigé restait
  souligné en rouge et la navigation entre erreurs ne répondait plus.
- La reformulation passe par la chaîne d'événements attendue par les éditeurs
  riches (Draft.js, Lexical, CKEditor, ProseMirror). La modification directe du
  document laissait ces éditeurs désynchronisés et le texte d'origine
  réapparaissait au rendu suivant.
- Les positions des soulignements sont recalculées selon le comportement réel
  du moteur de rendu, mesuré plutôt que supposé : un paragraphe insère deux
  sauts de ligne et non un. Sur un long courriel, l'écart accumulé faisait
  disparaître les soulignements des derniers paragraphes.
- Traduction dans Thunderbird : la sélection est transmise avec la demande, car
  la fermeture du menu contextuel l'annulait parfois avant lecture.
- L'injection dans les fenêtres de composition attend la fin du chargement au
  lieu d'un délai fixe, trop court pour une réponse à un courriel volumineux.
- Le bouton "Copier" de la traduction signale un échec au lieu d'annoncer une
  copie qui n'a pas eu lieu.
- Le pluriel de "lieu" est de nouveau "lieux".
- Les soulignements couvrent les mots à cheval sur plusieurs balises, par
  exemple une portion en gras ou dans un lien.

### Modifié
- Les exemples des prompts envoyés au modèle contenaient des positions et des
  longueurs fausses, ainsi qu'une règle sur "tout" adverbe que son propre
  exemple contredisait. Le modèle prend ces exemples pour référence : les
  corriger améliore directement la qualité des suggestions.
- Code partagé entre les trois cibles au lieu d'être dupliqué : notifications,
  piège de focus, routage des messages, styles du badge, noms des langues et
  calcul des positions.
- Préférence de langue de traduction commune à Firefox et Thunderbird. La
  valeur enregistrée sous l'ancien nom est reprise automatiquement.

### Ajouté
- Thunderbird : permission d'écriture dans le presse-papiers, nécessaire au
  bouton "Copier" de la popup de traduction. La mise à jour demandera votre
  accord.

## [0.5.2] - 2026-06-25

### Corrigé
- Enregistrement de la clé API : le bouton "Enregistrer" refusait de
  sauvegarder la nouvelle clé tant qu'aucun modèle n'était sélectionné, or la
  liste des modèles ne pouvait pas se charger avec une clé expirée. L'ancienne
  clé restait alors active et les corrections continuaient d'échouer. Le bouton
  recharge désormais les modèles avec la clé saisie avant de renoncer.
- Messages d'erreur plus clairs en cas de clé invalide ou non autorisée
  (codes 401 et 403) : un message invite à vérifier la clé au lieu du message
  générique.

## [0.5.1] - 2026-06-17

### Corrigé
- Soulignement des erreurs dans les champs de saisie mono-ligne
  (`<input type="text">`) : sur un texte long qui défile horizontalement, le
  soulignement était mal positionné. L'alignement et la synchronisation du
  défilement sont rétablis.

## [0.5.0] - 2026-06-11

### Ajouté
- Bloc "Soutenir le développement" dans la popup de configuration : QR code
  PayPal et texte d'invitation au don, sur le modèle de l'extension Edepp.
- La mise à jour automatique de l'extension est différée jusqu'au prochain
  démarrage du navigateur (`service-update.js`, chargé sur les trois
  cibles). Sans ce report, le navigateur appliquait la mise à jour à
  chaud : les scripts de contenu des pages ouvertes devenaient orphelins
  et les boutons Albert restaient inertes jusqu'au rechargement manuel
  de chaque page.

## [0.4.0] - 2026-06-07

### Ajouté
- Portage de l'extension pour Brave et les navigateurs Chromium : manifest
  Manifest V3, service worker (`sources-brave/`), script `build-brave.sh` et
  cible `build-brave` dans la CI. Les content scripts de Firefox sont réutilisés
  tels quels.
- Accès à l'API `browser.*` sous Brave via un shim maison d'une ligne
  (`browser-shim.js`), sans aucune dépendance tierce.

### Corrigé
- Badge cassé sous Brave : ajout des icônes SVG dans `web_accessible_resources`,
  requis par le Manifest V3 pour les ressources injectées dans la page.

### Sécurité
- Protection contre la détection de l'extension par les sites (`use_dynamic_url`
  sous Brave) : l'URL des ressources exposées devient un jeton tournant.

### Accessibilité
- Ajout d'un élément `<title>` aux pages `popup.html` (Configuration) et
  `popup-settings.html` (Paramètres).
- Mise en conformité des contrastes de couleur (WCAG 2.1 AA) dans le thème
  des popups : descriptions de réglages, séparateurs de pied de page,
  messages d'erreur et messages de succès passent désormais le seuil 4.5:1.
- Ajout de noms accessibles (`role="textbox"` et `aria-label`) sur les champs
  `contenteditable` de la page d'exemple `exemple/test.html`.

### Modifié
- Remplacement des styles en ligne `display:none` par l'attribut HTML `hidden`
  dans les popups.
- Ajout de l'attribut `type` au bouton de bascule de thème de la page d'exemple.

## [0.3.5] - 2026-05-26
- Montée de version de maintenance.

## [0.3.4] - 2026-05-19
### Corrigé
- Fuite du mot "Albert" en fin de courriel dans Thunderbird.

## [0.3.3] - 2026-05-19
### Ajouté
- Affichage du badge dans Tchap dès l'ouverture du composeur.

## [0.3.2] - 2026-05-19
### Ajouté
- Affichage du badge EcoleDirecte au premier focus.

## [0.3.1] - 2026-05-18
- Montée de version de maintenance.

## [0.3.0] - 2026-05-17
### Modifié
- Amélioration de la détection sur les petits modèles et refonte interne.

## [0.2.30] - 2026-05-13
- Publication de maintenance.

## [0.2.29] - 2026-05-08
### Corrigé
- Inclusion indésirable du badge Albert dans le courriel envoyé (Thunderbird).

## [0.2.28] - 2026-05-07
### Ajouté
- Thème sombre/clair appliqué à la popup de configuration.

## [0.2.27] - 2026-05-03
### Modifié
- Gestion renforcée des quotas Albert.

## [0.2.26] - 2026-05-01
### Ajouté
- État visuel de panne de l'API avec relance manuelle du badge.

## [0.2.25] - 2026-04-06
- Montée de version de maintenance.

## [0.2.24] - 2026-04-05
### Corrigé
- Remplacement au mauvais offset dans les éditeurs riches.

## [0.2.23] - 2026-04-04
### Corrigé
- Correction du fonctionnement sur WhatsApp Web, de l'accentuation et de la
  qualité du code.

## [0.2.22] - 2026-04-03
### Corrigé
- Filtrage limité aux seuls modèles de génération de texte (text-generation).

## [0.2.21] - 2026-04-02
### Ajouté
- Animation radar du badge et logo bicolore pendant la recherche.
### Modifié
- Réduction du debounce.

## [0.2.20] - 2026-04-02
### Ajouté
- Sélection intelligente des modèles et badge initial rouge.
### Corrigé
- Correction du comportement dans les champs contenteditable.

## [0.2.19] - 2026-03-29
### Modifié
- Enrichissement des prompts et amélioration de la qualité du code.
### Corrigé
- Correction de la fonction de reformulation.

## [0.2.18] - 2026-03-28
### Ajouté
- Conformité RGAA/ANSSI, exclusion des champs d'authentification, prise en
  charge de CTRL+Z, migration des offsets et vérification incrémentale.

## [0.2.17] - 2026-03-28
### Corrigé
- Correction des soulignements dans Thunderbird et amélioration du prompt.

## [0.2.16] - 2026-03-28
### Ajouté
- Extension Thunderbird et refactorisation du code partagé.
### Corrigé
- Corrections du prompt.

## [0.2.15] - 2026-03-28
### Corrigé
- Compensation de la marge verticale des éditeurs riches (CKEditor/EcoleDirecte).

## [0.2.14] - 2026-03-28
### Corrigé
- Correction du décalage des soulignements et recalibrage des offsets renvoyés
  par le modèle.

## [0.2.13] - 2026-03-27
### Modifié
- Refonte de l'architecture, accessibilité RGAA et debounce adaptatif.

## [0.2.12] - 2026-03-22
### Modifié
- Revue de code, renommages et correction de la description.

## [0.2.10] - 2026-03-22
### Modifié
- Robustification du remplacement dans les éditeurs riches.

## [0.2.9] - 2026-03-22
### Corrigé
- Correction du remplacement dans les contenteditable simples.

## [0.2.8] - 2026-03-19
### Modifié
- Chaîne d'intégration continue : suppression de release via API.

## [0.2.7] - 2026-03-19
- Montée de version (la v0.2.6 ayant été retirée d'AMO).

## [0.2.5] - 2026-03-19
### Corrigé
- Correction du remplacement de mots dans CKEditor (EcoleDirecte).

## [0.2.4] - 2026-03-18
### Corrigé
- Correction de la traduction des textes longs et techniques.

## [0.2.3] - 2026-03-18
### Modifié
- Signature Mozilla du fichier .xpi via web-ext sign (distribution unlisted).

## [0.2.2] - 2026-03-18
### Ajouté
- Mises à jour automatiques pour Firefox.
### Corrigé
- Correction du lien de téléchargement.

## [0.2.1] - 2026-03-18
### Ajouté
- Compatibilité avec les éditeurs React (x.com, Draft.js, Lexical).

## [0.2.0] - 2026-03-17
### Ajouté
- Fonction de traduction et refactorisation des popups.
### Modifié
- Amélioration de la documentation.

## [0.1.4] - 2026-03-17
### Ajouté
- Affichage du badge au focus et icônes d'état erreur/ok.
### Modifié
- Suppression du halo.

## [0.1.3] - 2026-03-17
### Modifié
- Compatibilité Firefox ESR 128+ (DGFIP).

## [0.1.2] - 2026-03-17
### Corrigé
- Icônes PNG pour la compatibilité AMO.

## [0.1.1] - 2026-03-17
### Corrigé
- Icônes PNG pour la compatibilité AMO.

## [0.1.0] - 2026-03-17
### Ajouté
- Première version publiée de l'extension Albert Correcteur.

[Non publié]: https://forge.apps.education.fr/booklageolivier/albert-correcteur/-/compare/v0.3.5...main
[0.3.5]: https://forge.apps.education.fr/booklageolivier/albert-correcteur/-/releases/v0.3.5
