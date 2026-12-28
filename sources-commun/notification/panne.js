/*
 * panne.js - Prévient l'utilisateur quand Albert ne répond pas.
 *
 * Après 30 s sans réponse, une notification s'affiche. Si la demande
 * échoue, Auguste n'envoie plus rien avant un clic sur le badge.
 *
 * Dépendances :
 *   - toast.js (Albert.showToast)
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

/* llm-proxy annonce une panne en 28 s au plus : le laisser parler avant. */
Albert.LENTEUR_MS = 30000;

const TOAST_PANNE_MS = 30000;

/* Message de la panne en cours, ou null. */
Albert.panne = null;

/* Vrai si l'utilisateur a déjà été prévenu sur cette page. */
Albert.pannePrevenue = false;

Albert.toastPanne = function (message) {
  Albert.pannePrevenue = true;
  Albert.showToast(message, TOAST_PANNE_MS, [
    [AlbertI18n.t("panne.changer"), "ouvrir-configuration"],
    [AlbertI18n.t("panne.etat"), "ouvrir-etat-albert"],
  ]);
};

/* Arrête les vérifications automatiques. */
Albert.suspendre = function (message) {
  Albert.panne = message;
  if (!Albert.pannePrevenue) Albert.toastPanne(message);
};

/* Sans panne, pannePrevenue ne change pas : un modèle lent afficherait
   sinon une notification à chaque correction. */
Albert.finirPanne = function () {
  if (Albert.panne) Albert.pannePrevenue = false;
  Albert.panne = null;
};

/**
 * Prévient l'utilisateur si la réponse tarde.
 *
 * @param {function(string)} titrer - Change l'infobulle du badge.
 * @returns {number} Minuterie à annuler dès la réponse.
 */
Albert.surveillerSilence = function (titrer) {
  return setTimeout(async () => {
    const { model } = await browser.storage.local.get("model");
    if (!Albert.actif) return;
    const message = AlbertI18n.t("panne.silence", { modele: model });
    titrer(message);
    if (!Albert.pannePrevenue) Albert.toastPanne(message);
  }, Albert.LENTEUR_MS);
};

/* L'autre modèle ou l'autre serveur fonctionne peut-être. */
browser.storage.onChanged.addListener((changements) => {
  if (changements.model || changements.apiBase || changements.apiKey) {
    Albert.panne = null;
    Albert.pannePrevenue = false;
  }
});
