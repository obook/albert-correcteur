/*
 * service-config.js - Chargement de la configuration depuis le storage.
 *
 * Lit la clé API, l'URL de base et le modèle depuis
 * browser.storage.local. Utilisé par tous les modules du service
 * worker (service-api.js, service-limites.js).
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

/*
 * --- Logs de diagnostic du service worker ---
 *
 * Activable depuis la console "background" (about:debugging → Inspecter) :
 *   AlbertLog.DEBUG = true
 *
 * log/info ne s'expriment que si DEBUG est vrai.
 * warn et error sont toujours actifs pour ne pas masquer un crash.
 */
const AlbertLog = {
  DEBUG: false,
  log(...args)   { if (this.DEBUG) console.info("[Albert sw]", ...args); },
  info(...args)  { if (this.DEBUG) console.info("[Albert sw]", ...args); },
  warn(...args)  { console.warn("[Albert sw]", ...args); },
  error(...args) { console.error("[Albert sw]", ...args); },
};

/* DEFAULT_API_BASE est déclarée dans util/model-aliases.js, chargé
   avant ce script dans le service worker. */

/** URL par défaut de l'API Albert (DINUM / Etalab). */

/*
 * La fonction modeleEnService est fournie par util/model-aliases.js,
 * chargé avant ce fichier dans manifest.background.scripts.
 */

/**
 * Charge la configuration de l'extension depuis le storage local.
 *
 * Chez Albert, le modèle est normalisé en alias pour que tous les
 * consommateurs (repli, limites) manipulent une clé stable. Un autre
 * serveur reçoit le nom choisi, tel quel ([[modeleEnService]]).
 *
 * @returns {Promise<{apiKey: string, apiBase: string, model: string, langue: string}>}
 */
async function loadConfig() {
  const result = await browser.storage.local.get(["apiKey", "apiBase", "model", "langue"]);
  /* URL refusée, enregistrée avant ce contrôle : valoir "non configuré"
     bloque tous les appels, et la popup affiche le motif. */
  if (result.apiBase && !apiBaseAutorisee(result.apiBase)) {
    result.apiKey = result.apiBase = result.model = "";
  }
  return {
    apiKey: result.apiKey || "",
    apiBase: (result.apiBase || DEFAULT_API_BASE).replace(/\/+$/, ""),
    model: modeleEnService(result.model, result.apiBase),
    /* Langue de correction par défaut : "auto" (devinée) ou un code connu
       de service-langue.js. Toute autre valeur stockée retombe sur "auto". */
    langue: LANG_NAMES[result.langue] ? result.langue : "auto",
  };
}

/**
 * Remplace le modèle enregistré par le modèle conseillé quand Albert ne
 * le sert plus ([[modeleDeRemplacement]]).
 *
 * Sans cela, un modèle retiré ou renommé laissait l'extension en panne
 * jusqu'à ce que l'utilisateur ouvre la popup et enregistre à nouveau.
 * Le changement du storage prévient les autres modules (limites, cache).
 *
 * @returns {Promise<?string>} Le nouveau modèle, ou null si rien n'a changé
 *   (modèle présent, liste injoignable, modèle conseillé absent).
 */
async function remplacerModeleDisparu() {
  const config = await loadConfig();
  if (!config.model) return null;
  try {
    const reponse = await fetch(`${config.apiBase}/v1/models`, {
      headers: config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {},
      signal: AbortSignal.timeout(10000),
    });
    if (!reponse.ok) return null;
    const nouveau = modeleDeRemplacement(config.model, (await reponse.json()).data);
    if (!nouveau) return null;
    await browser.storage.local.set({ model: nouveau });
    AlbertLog.warn("Modèle", config.model, "absent d'Albert, remplacé par", nouveau);
    return nouveau;
  } catch (err) {
    AlbertLog.warn("remplacerModeleDisparu:", err && err.message);
    return null;
  }
}

/* Vérification au lancement du navigateur et à chaque mise à jour de
   l'extension, pour ne pas attendre une première correction en échec. */
browser.runtime.onStartup.addListener(remplacerModeleDisparu);
browser.runtime.onInstalled.addListener(remplacerModeleDisparu);
