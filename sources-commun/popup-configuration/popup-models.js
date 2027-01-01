/*
 * popup-models.js - Chargement et sélection des modèles depuis l'API.
 *
 * Interroge l'endpoint /v1/models pour lister les modèles de chat
 * disponibles sur le compte. Accepte les modèles texte
 * ("text-generation") et les modèles multimodaux ("image-text-to-text"),
 * et garde par sécurité tout modèle qui porte un alias openweight-*
 * connu, quel que soit son type.
 *
 * Préfère systématiquement l'alias serveur (openweight-large/medium/
 * small) à l'id canonique afin que le projet manipule un identifiant
 * stable, indépendant des renommages côté fournisseur.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

/* MODELE_CONSEILLE vient de util/model-aliases.js : le service worker
   s'en sert aussi pour remplacer un modèle disparu. */
const RECOMMENDED_MODEL = MODELE_CONSEILLE;

/* Pas de durée : elle varie trop avec la charge d'Albert. */
const MODEL_DESCRIPTIONS = {
  /* Accesseurs : le texte suit la langue au moment de la lecture. */
  get "openweight-large"() { return AlbertI18n.t("modele.large"); },
  get "openweight-medium"() { return AlbertI18n.t("modele.medium"); },
  get "openweight-small"() { return AlbertI18n.t("modele.small"); },
  get "openweight-code"() { return AlbertI18n.t("modele.code"); },
};

/*
 * CANONICAL_TO_ALIAS et normalizeModelId sont fournis par
 * util/model-aliases.js, chargé dans popup.html avant ce script.
 */

/*
 * Types de tâche acceptés comme "modèle de chat" côté API.
 *
 * Albert renvoie un champ `type` aligné sur les pipelines HuggingFace :
 *   - "text-generation"      pour les modèles texte purs (gpt-oss-120b,
 *                            Ministral-3-8B)
 *   - "image-text-to-text"   pour les modèles multimodaux qui acceptent
 *                            aussi du texte seul (Mistral-Small-3.2-24B)
 *
 * Un modèle multimodal reste parfaitement utilisable en mode texte
 * pour la correction orthographique : on l'inclut donc dans la liste.
 */
const CHAT_TYPES = new Set(["text-generation", "image-text-to-text"]);

/*
 * Modèles écartés malgré un type accepté.
 *
 * Les modèles de reconnaissance de texte dans l'image sont annoncés
 * comme "image-text-to-text", exactement comme les modèles de chat
 * multimodaux : rien dans la réponse de l'API ne les distingue, et ils
 * encombraient la liste sans pouvoir servir à la correction.
 *
 * Embeddings, rerank et audio sont aussi écartés par leur nom : un proxy
 * peut servir sa liste sans type de tâche (llm-proxy pendant une panne
 * d'Albert), et ils passaient alors pour des modèles de chat.
 *
 * ponytail: filtrage sur le nom, à remplacer le jour où l'API expose
 * une capacité par modèle.
 */
const MODELES_HORS_SUJET = /ocr|embed|rerank|bge|whisper|audio|tts/i;

/**
 * Indique si une entrée de /v1/models est utilisable pour la correction.
 *
 * Le type de tâche est propre à Albert. Un endpoint compatible OpenAI,
 * proxy local ou autre, n'annonce rien de tel : ses entrées portent au
 * mieux `type: "model"`, et il ne sert que des modèles de conversation.
 *
 * @param {{id: string, type?: string, aliases?: string[]}} m
 * @returns {boolean}
 */
function estModeleDeChat(m) {
  const noms = [m.id].concat(Array.isArray(m.aliases) ? m.aliases : []);
  if (noms.some((n) => typeof n === "string" && MODELES_HORS_SUJET.test(n))) {
    return false;
  }
  /* Un proxy compatible OpenAI met "model" dans `type` (le type de
     l'objet, comme chez OpenAI) et range le type de tâche dans
     `model_type` : sans cette lecture, ses modèles de transcription et
     d'embeddings passaient pour des modèles de chat. */
  const tache = m.model_type || m.type;
  if (CHAT_TYPES.has(tache)) return true;
  if (!tache || tache === "model") return true;
  if (Array.isArray(m.aliases)) {
    return m.aliases.some((a) => a in MODEL_DESCRIPTIONS);
  }
  return false;
}

const modelSelect = document.getElementById("model");
const refreshBtn = document.getElementById("refresh-models");
const modelLogo = document.getElementById("model-logo");

/* Logos des éditeurs (repris d'albert-go et de la page des modèles
   d'Albert API), reconnus au nom réel du modèle : l'alias
   openweight-large ne dit pas qu'il s'agit d'un modèle OpenAI. */
const EDITEURS = [
  ["qwen", /qwen/i],
  ["deepseek", /deepseek/i],
  ["openai", /openai|gpt/i],
  ["mistral", /mistral|ministral|magistral|codestral|devstral|pixtral/i],
  ["gemma", /gemma|google/i],
];

/* Alias affiché -> id et alias renvoyés par l'API, remplie par fetchModels. */
const nomsReels = new Map();

/**
 * Affiche à gauche du <select> le logo de l'éditeur du modèle choisi, et
 * dessous son identifiant technique, cité par les messages d'erreur.
 * Un <option> natif ne peut pas porter d'image.
 */
function majLogoModele() {
  const id = modelSelect.value;
  modelLogo.hidden = !id;
  const technique = document.getElementById("model-id");
  technique.textContent = id;
  /* Sans description, le libellé est déjà l'identifiant. */
  technique.hidden = !(id in MODEL_DESCRIPTIONS);
  if (!id) return;
  const reel = nomsReels.get(id) || id;
  const trouve = EDITEURS.find(([, motif]) => motif.test(reel));
  modelLogo.src = trouve
    ? `../icons/editeurs/${trouve[0]}.png`
    : "../icons/editeurs/inconnu.svg";
}

modelSelect.addEventListener("change", majLogoModele);

/**
 * Renvoie l'identifiant à afficher pour un modèle de la réponse API.
 *
 * Préfère, dans l'ordre :
 *   1. un alias documenté ([[MODEL_DESCRIPTIONS]]),
 *   2. n'importe quel alias respectant la convention `openweight-*`
 *      (filet face à un futur alias non encore documenté côté projet),
 *   3. l'id canonique en dernier recours.
 *
 * @param {{id: string, aliases?: string[]}} m - Entrée de /v1/models.
 * @returns {string}
 */
function preferredIdFor(m) {
  if (!Array.isArray(m.aliases)) return m.id;

  for (const alias of m.aliases) {
    if (typeof alias === "string" && alias in MODEL_DESCRIPTIONS) {
      return alias;
    }
  }
  for (const alias of m.aliases) {
    if (typeof alias === "string"
      && alias.toLowerCase().startsWith("openweight-")) {
      return alias.toLowerCase();
    }
  }
  return m.id;
}

/**
 * Construit le libellé affiché pour un modèle : ce qu'il apporte, ou son
 * identifiant s'il n'est pas documenté.
 *
 * @param {string} id              - Identifiant du modèle (alias de préférence).
 * @param {string} [recommendedId] - Id du modèle recommandé.
 * @returns {string} Libellé (ex. : "Équilibré (recommandé)").
 */
function modelLabel(id, recommendedId) {
  const nom = MODEL_DESCRIPTIONS[id] || id;
  return id === recommendedId
    ? `${nom} ${AlbertI18n.t("modele.recommande")}` : nom;
}

/* Le conseillé en tête, puis du plus rapide au plus lent, puis les autres. */
const ORDRE_MODELES = [RECOMMENDED_MODEL, "openweight-small", "openweight-large"];

function comparerModeles(a, b) {
  const rang = (id) => (ORDRE_MODELES.includes(id)
    ? ORDRE_MODELES.indexOf(id) : ORDRE_MODELES.length);
  return rang(a) - rang(b) || a.localeCompare(b);
}

/* Remplace la liste par une seule entrée sans valeur (état ou erreur). */
function remplirListe(texte) {
  modelSelect.innerHTML = "";
  const option = document.createElement("option");
  option.value = "";
  option.textContent = texte;
  modelSelect.appendChild(option);
}

/* Au-delà, le serveur est tenu pour en panne. */
const DELAI_MODELES_S = 10;

/* Essai de connexion en cours. Un nouvel essai ou Retour l'annule : sa
   réponse, arrivée trop tard, ne doit plus rien changer. */
let essai = null;

function annulerEssai() {
  if (essai) essai.abort();
  essai = null;
}

/**
 * Charge les modèles disponibles depuis l'API et remplit le <select>.
 *
 * Filtre les modèles de type "text-generation", remplace chaque id
 * canonique par son alias serveur quand l'alias est connu, et
 * présélectionne le modèle sauvegardé (après normalisation) ou le
 * modèle recommandé.
 *
 * @returns {Promise<boolean>} Vrai si la liste a été remplie. Faux en
 *   cas d'échec, dont signalerServeur a déjà affiché le motif, ou si
 *   l'essai a été annulé : l'appelant n'a rien à ajouter.
 */
async function fetchModels() {
  annulerEssai();
  const { cle: apiKey, base: apiBase } = Object.assign(essayee, saisie());

  const echec = (etat, motif, liste = "modele.erreurChargement") => {
    signalerServeur(etat, motif);
    remplirListe(AlbertI18n.t(liste));
    return false;
  };

  if (!apiBaseAutorisee(apiBase)) {
    return echec("erreur", AlbertI18n.t("popup.urlRefusee"));
  }

  const courant = essai = new AbortController();
  const delai = setTimeout(() => courant.abort(), DELAI_MODELES_S * 1000);
  signalerServeur("attente");
  remplirListe(AlbertI18n.t("modele.chargement"));

  try {
    /* Clé facultative : un proxy local (llm-proxy, Ollama, LM Studio)
       sert /v1/models sans authentification, et un en-tête Bearer vide
       le ferait répondre 401. */
    const response = await fetch(`${apiBase}/v1/models`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      signal: courant.signal,
    });
    if (essai !== courant) return false;

    if (!response.ok) {
      const { status } = response;
      if (status === 401 || status === 403) return echec("cle", "");
      const motif = AlbertI18n.t("modele.erreurApi", { statut: status });
      if (status >= 500) return echec("panne", motif);
      return echec("erreur", status === 404
        ? AlbertI18n.t("popup.reponseInattendue") + " " + motif : motif);
    }

    /* Un portail d'accès au réseau répond 200 avec une page HTML. */
    const data = await response.json().catch(() => null);
    if (essai !== courant) return false;
    if (courant.signal.aborted) throw new Error("délai dépassé");
    if (!data || !Array.isArray(data.data)) {
      return echec("erreur", AlbertI18n.t("popup.reponseInattendue"));
    }
    const rawModels = data.data.filter(estModeleDeChat);

    /* Déduplique au cas où plusieurs entrées partageraient le même alias. */
    const seen = new Set();
    const models = [];
    for (const m of rawModels) {
      const id = preferredIdFor(m);
      if (seen.has(id)) continue;
      seen.add(id);
      models.push(id);
      nomsReels.set(id, [m.id, ...(m.aliases || [])].join(" "));
    }
    models.sort(comparerModeles);

    if (models.length === 0) {
      /* Seul chemin d'échec qui restait muet : le bouton de rechargement
         semblait sans effet, et l'enregistrement accusait la clé API
         alors que la réponse était valide mais vide après filtrage. */
      return echec("erreur",
        AlbertI18n.t("modele.aucunUtilisable", { n: data.data.length }),
        "modele.aucunDisponible");
    }

    const { model = "" } = await browser.storage.local.get("model");
    if (essai !== courant) return false;
    /* Le nom enregistré d'abord : un autre serveur ignore l'alias. */
    const saved = models.includes(model) ? model : normalizeModelId(model);
    const savedAvailable = saved && models.includes(saved);

    const recommendedId = models.includes(RECOMMENDED_MODEL)
      ? RECOMMENDED_MODEL
      : "";

    /* Le modèle enregistré n'est pas servi et rien ne le remplace : ne
       pas laisser le navigateur montrer le premier de la liste, qui n'est
       pas celui en service. */
    const introuvable = saved && !savedAvailable && !recommendedId;
    if (introuvable) remplirListe(AlbertI18n.t("modele.choisir"));
    else modelSelect.innerHTML = "";
    for (const id of models) {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = modelLabel(id, recommendedId);
      opt.selected = id === (savedAvailable ? saved : recommendedId);
      modelSelect.appendChild(opt);
    }

    signalerServeur(introuvable ? "modele" : "connecte");
    return true;
  } catch {
    if (essai !== courant) return false;
    if (courant.signal.aborted) {
      return echec("panne", AlbertI18n.t("popup.delai", { secondes: DELAI_MODELES_S }));
    }
    /* Réseau coupé : le serveur n'y est pour rien. */
    return echec(navigator.onLine ? "panne" : "erreur",
      AlbertI18n.t("modele.erreurReseau") + ".", "modele.erreurReseau");
  } finally {
    clearTimeout(delai);
    if (essai === courant) majLogoModele();
  }
}

refreshBtn.addEventListener("click", async () => {
  /* Un nouvel essai annulerait l'enregistrement en cours. */
  if (enregistrementEnCours) return;
  if (await fetchModels()) {
    const n = [...modelSelect.options].filter((o) => o.value).length;
    confirmer("model-confirmation", AlbertI18n.tn("modele.disponibles", n));
  }
  /* Rafraîchir aussi les limites : une sélection programmatique du
     <select> ne déclenche pas l'event 'change'. */
  fetchAndShowLimits();
});
