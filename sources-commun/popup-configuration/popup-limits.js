/*
 * popup-limits.js - Affichage des limites du compte API.
 *
 * Deux sections affichées dans le bloc "Limites du compte" :
 *
 *   1. Plafonds du modèle sélectionné (depuis /v1/limits, sinon /v1/me)
 *      Quotas rpm/rpd/tpm/tpd, rattachés au modèle par
 *      [[limitsForModel]]. Si le rattachement échoue, la valeur la
 *      plus restrictive du compte est affichée, sous un titre qui le
 *      dit : elle appartient alors à un autre modèle.
 *
 *   2. Usage journalier réel (depuis /v1/usage)
 *      Requêtes et tokens consommés depuis minuit UTC pour le modèle
 *      sélectionné. Albert les compte sous le nom de son routeur :
 *      /v1/models fournit tous les noms du modèle, et chacun est
 *      interrogé, ce qui vaut aussi derrière un proxy qui renomme.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

const limitsSection = document.getElementById("limits-section");
const limitsInfo = document.getElementById("limits-info");

const LIMIT_LABELS = {
  get rpm() { return AlbertI18n.t("limites.rpm"); },
  get rpd() { return AlbertI18n.t("limites.rpd"); },
  get tpm() { return AlbertI18n.t("limites.tpm"); },
  get tpd() { return AlbertI18n.t("limites.tpd"); },
};

/**
 * Formate une valeur de quota pour l'affichage.
 *
 * @param {number|null} value - Valeur brute (null = illimité).
 * @returns {string}
 */
function formatLimitValue(value) {
  if (value === null || value === undefined) {
    return AlbertI18n.t("limites.illimite");
  }
  return value.toLocaleString(AlbertI18n.langue);
}

/**
 * Liste des modèles servis, vide si l'appel échoue.
 *
 * Elle sert deux fois : à rattacher les plafonds du compte au modèle
 * choisi et à retrouver ses autres noms pour l'usage du jour.
 *
 * Le nom est explicite parce que les scripts de la popup partagent un
 * seul espace de noms : appelée fetchModels, elle écrasait la fonction
 * homonyme de popup-models.js, chargée juste avant, et le bouton de
 * rechargement comme l'enregistrement partaient dans celle-ci, qui
 * renvoie un tableau au lieu de remplir la liste déroulante.
 *
 * @param {string} apiBase - URL de base de l'API.
 * @param {string} apiKey  - Clé API.
 * @returns {Promise<Array>}
 */
async function listerModelesApi(apiBase, apiKey) {
  try {
    const response = await fetch(`${apiBase}/v1/models`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.data || [];
  } catch {
    /* Les deux appelants savent se passer de la liste. */
    return [];
  }
}

/**
 * Renvoie tous les noms (id et alias) que /v1/models attache au
 * modèle sélectionné, dans leur casse d'origine.
 *
 * /v1/usage filtre par nom exact du routeur, qui n'est pas forcément
 * celui du <select> : l'API Albert sert son id canonique, un proxy sert
 * le sien, préfixé. Interroger l'ensemble des noms évite de parier sur
 * un espace de noms plutôt qu'un autre.
 *
 * @param {Array} models         - Champ `data` de /v1/models.
 * @param {string} selectedModel - Identifiant choisi dans le <select>.
 * @returns {Set<string>}
 */
function modelNames(models, selectedModel) {
  const choisi = selectedModel.toLowerCase();
  const noms = new Set([selectedModel]);
  for (const m of models) {
    const entree = [m.id]
      .concat(Array.isArray(m.aliases) ? m.aliases : [])
      .filter((n) => typeof n === "string" && n);
    if (entree.some((n) => n.toLowerCase() === choisi)) {
      for (const n of entree) noms.add(n);
    }
  }
  return noms;
}

/**
 * Calcule l'usage journalier (rpd, tpd) pour un modèle depuis /v1/usage.
 * Renvoie null si l'endpoint n'est pas disponible.
 *
 * Albert renvoie un total par jour UTC et par nom exact de routeur :
 * une requête par nom, et le plus grand total. Aujourd'hui un seul nom
 * répond ; si Albert résout un jour les alias, une somme doublerait.
 *
 * @param {string} apiBase  - URL de base de l'API.
 * @param {string} apiKey  - Clé API.
 * @param {Set<string>} noms - Noms du modèle, dans leur casse d'origine.
 * @returns {Promise<{rpdUsed: number, tpdUsed: number} | null>}
 */
async function fetchDailyUsageForModel(apiBase, apiKey, noms) {
  if (!noms || noms.size === 0) return null;

  const maintenant = new Date();
  const utcMidnight = Math.floor(
    Date.UTC(
      maintenant.getUTCFullYear(),
      maintenant.getUTCMonth(),
      maintenant.getUTCDate()
    ) / 1000
  );
  const fin = Math.floor(maintenant.getTime() / 1000);

  try {
    const reponses = await Promise.all([...noms].map((nom) => fetch(
      `${apiBase}/v1/usage?start_time=${utcMidnight}&end_time=${fin}`
        + `&model=${encodeURIComponent(nom)}`,
      { headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {} }
    )));
    if (reponses.some((r) => !r.ok)) return null;

    const nombre = (v) => (typeof v === "number" ? v : 0);
    let rpdUsed = 0;
    let tpdUsed = 0;
    for (const response of reponses) {
      const data = await response.json();
      let rpd = 0;
      let tpd = 0;
      for (const jour of Array.isArray(data.data) ? data.data : []) {
        if (!jour) continue;
        rpd += nombre(jour.requests);
        /* Le quota tpd côté Albert couvre prompt + completion. Sommer les
           deux pour ne pas sous-évaluer l'usage affiché. */
        tpd += nombre(jour.prompt_tokens) + nombre(jour.completion_tokens);
      }
      rpdUsed = Math.max(rpdUsed, rpd);
      tpdUsed = Math.max(tpdUsed, tpd);
    }
    return { rpdUsed, tpdUsed };
  } catch {
    return null;
  }
}

/**
 * Affiche un message unique dans la section, laissée repliée.
 *
 * Un échec muet était indiscernable d'une extension cassée : la section
 * disparaissait sans dire pourquoi.
 *
 * @param {string} texte - Motif de l'absence de limites.
 */
function showLimitsMessage(texte) {
  limitsInfo.textContent = texte;
  limitsSection.hidden = false;
}

/* Titre d'une partie du détail. */
function ajouterTitre(texte) {
  const titre = document.createElement("div");
  titre.className = "tier-section-title";
  titre.textContent = texte;
  limitsInfo.appendChild(titre);
}

/* Une ligne "libellé, valeur" du détail. */
function ajouterLigne(type, valeur) {
  const ligne = document.createElement("div");
  ligne.className = "limit-row";
  const libelle = document.createElement("span");
  libelle.textContent = LIMIT_LABELS[type] || type;
  const nombre = document.createElement("span");
  nombre.className = "limit-value";
  nombre.textContent = valeur;
  ligne.appendChild(libelle);
  ligne.appendChild(nombre);
  limitsInfo.appendChild(ligne);
}

/**
 * Affiche la jauge des requêtes du jour, au-dessus du détail replié.
 *
 * @param {number} utilise - Requêtes envoyées depuis minuit UTC.
 * @param {number} plafond - Requêtes permises par jour.
 */
function afficherJauge(utilise, plafond) {
  const jauge = document.getElementById("usage-jauge");
  jauge.max = plafond;
  jauge.value = Math.min(utilise, plafond);
  document.getElementById("usage-texte").textContent = AlbertI18n.tn("limites.jauge",
    utilise, { n:formatLimitValue(utilise), max: formatLimitValue(plafond) });
  document.getElementById("usage").hidden = false;
}

let derniereLectureLimites = 0;

/**
 * Récupère et affiche les limites du compte dans la section dédiée.
 *
 * Deux sections : limites du compte, usage journalier réel pour le
 * modèle sélectionné. Deux lectures peuvent se croiser quand on change
 * vite de modèle : seule la dernière lancée s'affiche.
 */
async function fetchAndShowLimits() {
  const lecture = ++derniereLectureLimites;
  const depassee = () => lecture !== derniereLectureLimites;
  const { cle: apiKey, base: apiBase } = saisie();
  document.getElementById("usage").hidden = true;

  /* Clé facultative pour un proxy (llm-proxy), qui ajoute la sienne.
     Sans clé ni URL personnalisée, Albert répondrait 401. */
  if (!apiKey && apiBase === DEFAULT_API_BASE) return;
  if (!apiBaseAutorisee(apiBase)) return;
  try {
    const { status, limits: rawLimits } = await lireLimitesCompte(apiBase,
      apiKey ? { Authorization: `Bearer ${apiKey}` } : {});
    if (depassee()) return;
    if (status === 401 || status === 403) {
      /* Le bloc d'état dit déjà que la clé est refusée. */
      limitsSection.hidden = true;
      return;
    }
    if (status !== 200) {
      /* Ces routes sont propres à Albert : un endpoint compatible OpenAI
         répond 404 sans que rien ne soit en panne. */
      showLimitsMessage(status === 404
        ? AlbertI18n.t("limites.nonPubliees")
        : AlbertI18n.t("limites.indisponiblesHttp", { statut: status }));
      return;
    }

    if (rawLimits.length === 0) {
      showLimitsMessage(AlbertI18n.t("limites.aucune"));
      return;
    }

    const modelSelect = document.getElementById("model");
    const selectedModel = modelSelect ? modelSelect.value : "";
    const models = await listerModelesApi(apiBase, apiKey);
    if (depassee()) return;

    /*
     * Les plafonds du modèle choisi, rattachés par [[limitsForModel]].
     * À défaut, le plus bas du compte : c'est celui d'un autre modèle,
     * d'où le titre qui change pour ne pas le faire passer pour le sien.
     */
    const parModele = limitsForModel(rawLimits, models, selectedModel);
    const merged = parModele || limitsMinimum(rawLimits);

    limitsInfo.textContent = "";
    ajouterTitre(AlbertI18n.t(parModele
      ? "limites.plafondsModele" : "limites.plusBas"));
    for (const [type, value] of Object.entries(merged)) {
      ajouterLigne(type, formatLimitValue(value));
    }

    /*
     * Section "Usage du jour" : interroger /v1/usage sous chacun
     * des noms du modèle, car Albert indexe l'usage par nom de
     * routeur.
     */
    if (selectedModel) {
      const noms = modelNames(models, selectedModel);
      const usage = await fetchDailyUsageForModel(apiBase, apiKey, noms);
      if (depassee()) return;
      if (usage) {
        /* Le plafond d'un autre modèle fausserait la jauge. */
        if (parModele && merged.rpd) afficherJauge(usage.rpdUsed, merged.rpd);
        ajouterTitre(AlbertI18n.t("limites.usage"));
        for (const [type, utilise] of [["rpd", usage.rpdUsed], ["tpd", usage.tpdUsed]]) {
          const plafond = merged[type] ? " / " + formatLimitValue(merged[type]) : "";
          ajouterLigne(type, formatLimitValue(utilise) + plafond);
        }
      }
    }

    /* La section porte l'attribut hidden : la lever par style.display
       ne suffit pas, la règle UA [hidden] est en !important. */
    limitsSection.hidden = false;
  } catch (err) {
    if (depassee()) return;
    showLimitsMessage(AlbertI18n.t("limites.indisponibles", { detail: err.message }));
  }
}
