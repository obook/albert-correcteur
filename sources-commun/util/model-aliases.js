/*
 * model-aliases.js - Normalisation des identifiants de modèle Albert.
 *
 * Source de vérité unique partagée entre le service worker
 * (sources-commun/service/) et la popup de configuration
 * (sources-commun/popup-configuration/) pour la table
 * canonique -> alias et la fonction de normalisation.
 *
 * Albert API expose chaque modèle de chat sous deux formes :
 *   - un id canonique  : "mistralai/Mistral-Small-3.2-24B-Instruct-2506"
 *   - un alias stable  : "openweight-medium"
 *
 * Le projet manipule systématiquement l'alias en interne, pour ne pas
 * dépendre des renommages côté fournisseur. Cette table sert à
 * normaliser une configuration héritée enregistrée sous l'id canonique.
 *
 * Chargé :
 *   - dans le service worker via manifest.background.scripts
 *   - dans popup.html via <script src="...">
 *
 * Auteur : O. Booklage
 * Date : mai 2026
 * Licence : MIT
 */

"use strict";

/* URL de l'API Albert par défaut. Déclarée ici, avec les autres
   constantes partagées, pour qu'un changement d'URL n'ait qu'un seul
   point d'application : elle était auparavant écrite à l'identique dans
   le service worker et dans la popup de configuration. */
const DEFAULT_API_BASE = "https://albert.api.etalab.gouv.fr";

/**
 * Indique si la clé et les textes peuvent partir vers cette URL : en HTTPS,
 * ou en HTTP vers la machine elle-même (llm-proxy, Ollama, LM Studio).
 *
 * @param {string} url - URL de l'API.
 * @returns {boolean}
 */
function apiBaseAutorisee(url) {
  let adresse;
  try {
    adresse = new URL(url);
  } catch {
    return false;
  }
  return adresse.protocol === "https:" || (adresse.protocol === "http:"
    && ["localhost", "127.0.0.1", "[::1]"].includes(adresse.hostname));
}

/* Modèle conseillé : présélectionné dans la popup et repli quand le
   modèle enregistré disparaît d'Albert. openweight-medium est nettement
   plus rapide que le large et assez fiable pour la correction courante. */
const MODELE_CONSEILLE = "openweight-medium";

/* Clés en minuscules pour permettre une recherche insensible à la casse. */
const CANONICAL_TO_ALIAS = {
  "openai/gpt-oss-120b": "openweight-large",
  "mistralai/mistral-small-3.2-24b-instruct-2506": "openweight-medium",
  "mistralai/ministral-3-8b-instruct-2512": "openweight-small",
  "qwen/qwen3-coder-30b-a3b-instruct": "openweight-code",
};

/**
 * Normalise un identifiant de modèle vers son alias serveur stable.
 *
 * - Un id canonique connu (toute casse) est converti en alias.
 * - Un alias déjà reconnu est renvoyé en minuscules.
 * - Tout autre identifiant est renvoyé tel quel.
 *
 * @param {string} id - Alias ou id canonique du modèle.
 * @returns {string}
 */
function normalizeModelId(id) {
  if (!id) return id;
  const lower = id.toLowerCase();
  if (lower in CANONICAL_TO_ALIAS) return CANONICAL_TO_ALIAS[lower];
  if (lower.startsWith("openweight-")) return lower;
  return id;
}

/**
 * Nom à employer pour le modèle enregistré, selon le serveur.
 *
 * Les alias sont propres à Albert : un autre serveur peut servir
 * "openai/gpt-oss-120b" sous ce seul nom et répondre 404 à l'alias.
 *
 * @param {string} modele  - Modèle enregistré.
 * @param {string} apiBase - URL enregistrée, vide pour Albert.
 * @returns {string}
 */
function modeleEnService(modele, apiBase) {
  const base = (apiBase || DEFAULT_API_BASE).replace(/\/+$/, "");
  return base === DEFAULT_API_BASE ? normalizeModelId(modele || "") : modele || "";
}

/**
 * Modèle à enregistrer à la place d'un modèle qu'Albert ne sert plus.
 *
 * Un modèle retiré ou renommé sous son id canonique fait échouer toute
 * correction, sans que la popup le dise tant qu'on ne l'ouvre pas. On
 * bascule alors sur le modèle conseillé, mais seulement s'il figure dans
 * la liste : un proxy local ne le sert pas, et son choix reste intact.
 *
 * @param {string} modele   - Modèle enregistré (alias ou id canonique).
 * @param {Array}  entrees  - Champ `data` de /v1/models.
 * @returns {?string} Le modèle conseillé, ou null s'il n'y a rien à changer.
 */
function modeleDeRemplacement(modele, entrees) {
  if (!modele || !Array.isArray(entrees)) return null;
  const noms = new Set(entrees.flatMap((m) => [m.id]
    .concat(Array.isArray(m.aliases) ? m.aliases : [])
    .filter((n) => typeof n === "string")
    .map((n) => normalizeModelId(n).toLowerCase())));
  if (!noms.has(MODELE_CONSEILLE)) return null;
  return noms.has(normalizeModelId(modele).toLowerCase()) ? null : MODELE_CONSEILLE;
}

/**
 * Plafonds du compte qui s'appliquent vraiment à un modèle donné.
 *
 * Albert publie ses limites par routeur sans jamais nommer le modèle
 * (/v1/me) et ses modèles sans jamais nommer le routeur
 * (/v1/models). Les deux listes suivent le même ordre de création : le
 * routeur de rang N porte les plafonds du modèle de rang N. C'est la
 * règle qu'applique llm-proxy, vérifiée sur le compte : le rang 1 sort
 * les plafonds documentés d'openweight-large, le rang 2 ceux
 * d'openweight-code ; les deux routeurs à 2000 rpm tombent sur les
 * modèles d'embeddings et de reclassement.
 *
 * L'appariement n'est tenté que si les deux listes ont la même longueur.
 * Sinon la déduction serait une invention : l'appelant retombe alors sur
 * le minimum tous routeurs confondus, qui sous-estime sans mentir.
 *
 * @param {Array} limits   - Champ `limits` de /v1/me.
 * @param {Array} models   - Champ `data` de /v1/models.
 * @param {string} modelId - Alias ou id canonique du modèle cherché.
 * @returns {{rpm, rpd, tpm, tpd}|null} null si le rattachement échoue.
 */
function limitsForModel(limits, models, modelId) {
  /* /v1/limits (Albert 0.9.6) nomme le modèle de chaque plafond : pas
     besoin de deviner par le rang. */
  if ((limits || []).some((l) => l.model)) return limitsParNom(limits, models, modelId);

  const routeurs = new Map();
  for (const l of limits || []) {
    if (!routeurs.has(l.router_id)) routeurs.set(l.router_id, {});
    routeurs.get(l.router_id)[l.type] = l.value;
  }

  const rangs = [...routeurs.keys()].sort((a, b) => a - b);
  const modeles = [...(models || [])].sort((a, b) => a.created - b.created);
  if (rangs.length === 0 || rangs.length !== modeles.length) return null;

  /* Le modèle est cherché sous tous ses noms : la configuration retient
     l'alias, l'API sert l'id canonique, un proxy sert le sien. */
  const cherche = normalizeModelId(modelId || "").toLowerCase();
  if (!cherche) return null;
  const rang = modeles.findIndex((m) => [m.id]
    .concat(Array.isArray(m.aliases) ? m.aliases : [])
    .some((nom) => typeof nom === "string"
      && normalizeModelId(nom).toLowerCase() === cherche));

  return rang < 0 ? null : routeurs.get(rangs[rang]);
}

/* Plafonds d'un modèle dans les entrées de /v1/limits, cherché sous tous
   ses noms : la configuration retient l'alias, l'API nomme le modèle par
   l'id de /v1/models, un proxy sert le sien. */
function limitsParNom(limits, models, modelId) {
  const cherche = normalizeModelId(modelId || "").toLowerCase();
  if (!cherche) return null;
  const memeNom = (nom) => typeof nom === "string"
    && normalizeModelId(nom).toLowerCase() === cherche;
  const modele = (models || []).find((m) => [m.id]
    .concat(Array.isArray(m.aliases) ? m.aliases : []).some(memeNom));

  const plafonds = {};
  for (const l of limits) {
    if (memeNom(l.model) || (modele && l.model === modele.id)) plafonds[l.type] = l.value;
  }
  return Object.keys(plafonds).length ? plafonds : null;
}

/**
 * Lit les plafonds du compte, à plat : [{ router_id, model, type, value }].
 *
 * Albert 0.9.6 les publie sur /v1/limits, modèle par modèle, et ne les
 * met plus dans /v1/me. Les versions antérieures et llm-proxy, qui ne
 * relaie pas /v1/limits, les donnent encore sur /v1/me, sans nom de
 * modèle : repli sur cette route.
 *
 * @returns {Promise<{status: number, limits: Array}>} status 200 si l'une
 *   des deux routes a répondu, sinon le statut de /v1/me.
 */
async function lireLimitesCompte(apiBase, headers, signal) {
  const reponse = await fetch(`${apiBase}/v1/limits`, { headers, signal });
  if (reponse.ok) {
    const { data } = await reponse.json();
    return {
      status: 200,
      limits: (data || []).flatMap((m) => (m.limits || []).map((l) => ({
        router_id: m.router_id, model: m.model, type: l.type, value: l.value,
      }))),
    };
  }
  const repli = await fetch(`${apiBase}/v1/me`, { headers, signal });
  if (!repli.ok) return { status: repli.status, limits: [] };
  return { status: 200, limits: (await repli.json()).limits || [] };
}

/**
 * Le plus bas plafond de chaque type, tous routeurs confondus.
 *
 * Repli quand le rattachement échoue : sous-estimer le quota ralentit
 * la frappe, le surestimer déclenche des 429. Un `null` vaut "illimité"
 * et cède donc devant n'importe quelle valeur chiffrée.
 *
 * @param {Array} rawLimits - Champ `limits` de /v1/me.
 * @returns {Object} Objet { rpm, rpd, tpm, tpd }.
 */
function limitsMinimum(rawLimits) {
  const limits = {};
  for (const l of rawLimits || []) {
    if (!(l.type in limits) || limits[l.type] === null) {
      limits[l.type] = l.value;
    } else if (l.value !== null) {
      limits[l.type] = Math.min(limits[l.type], l.value);
    }
  }
  return limits;
}

/* Export pour les tests Node. En navigateur, les scripts classiques
   partagent déjà la portée globale : rien à publier. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    normalizeModelId, limitsForModel, limitsMinimum, lireLimitesCompte,
    modeleDeRemplacement, apiBaseAutorisee, DEFAULT_API_BASE, MODELE_CONSEILLE,
  };
}
