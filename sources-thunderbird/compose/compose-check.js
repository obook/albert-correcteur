/*
 * compose-check.js - Envoi de la vérification au service worker (Thunderbird).
 *
 * Envoie le texte du corps du message au service worker pour
 * correction via browser.runtime.sendMessage. Utilise un pattern
 * "discard stale result" : si une nouvelle requête est lancée
 * avant que la précédente ne revienne, le résultat périmé est ignoré.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

Albert.pendingAbort = null;

/* Minuterie de la pause demandée par l'API (quota, surcharge), ou null. */
Albert.pauseQuota = null;

Albert.finirPauseQuota = function () {
  clearTimeout(Albert.pauseQuota);
  Albert.pauseQuota = null;
};

/* Arrête les envois automatiques, puis vérifie le texte en attente. */
Albert.commencerPauseQuota = function (secondes) {
  Albert.finirPauseQuota();
  Albert.pauseQuota = setTimeout(() => {
    Albert.pauseQuota = null;
    if (Albert.actif) Albert.scheduleCheck();
  }, secondes * 1000);
};

/* force : clic sur le badge, seul envoi permis pendant une panne ou une
   pause. */
Albert.requestCheck = function (text, force) {
  const state = Albert.composeState;
  if (!state || !Albert.actif) return;

  if (state.checkedText === text) {
    Albert.log("requestCheck ignoré : texte identique au dernier vérifié (", text.length, "car.)");
    /* Modifié puis rétabli : la frappe a retiré les soulignements. */
    if (Albert.badgeState === null) Albert.renderCorrections(state.corrections);
    return;
  }

  if ((Albert.panne || Albert.pauseQuota) && !force) {
    Albert.setBadgeState("error");
    return;
  }

  if (!Albert.checkRateLimit()) {
    Albert.warn("requestCheck reporté : rate-limit local atteint (", Albert.requestWindow.total(), "/", Albert.limits && Albert.limits.rpm, "rpm)");
    Albert.lastError = { message: AlbertI18n.t("compose.limitePresque"), retryAfter: null, timestamp: Date.now() };
    Albert.showToast(AlbertI18n.t("compose.limitePresque"));
    return;
  }

  /* On ne peut pas annuler le sendMessage en cours, mais on marque
   * le contrôleur précédent comme "aborted" pour ignorer son résultat
   * quand il arrivera (pattern "discard stale result"). */
  if (Albert.pendingAbort) {
    Albert.log("requestCheck : abandon de la requête précédente (stale)");
    Albert.pendingAbort.abort();
  }
  const controller = new AbortController();
  Albert.pendingAbort = controller;

  Albert.setBadgeState("loading");
  Albert.recordRequest();
  Albert.log("requestCheck : envoi au service worker (", text.length, "car.)");

  const lenteur = Albert.surveillerSilence((message) => {
    if (Albert.pendingAbort === controller) Albert.titrerBadge(message);
  });

  browser.runtime.sendMessage({
    type: "check", text: text, mode: "correction",
  }).finally(() => clearTimeout(lenteur)).then((result) => {
    /* Requête abandonnée : ne garder que l'annonce d'une panne. */
    if (controller.signal.aborted && !(result && result.panne)) {
      Albert.log("requestCheck : résultat ignoré (requête abandonnée)");
      return;
    }
    if (Albert.pendingAbort === controller) Albert.pendingAbort = null;

    if (!result) {
      Albert.error("requestCheck : réponse vide du service worker");
      Albert.lastError = { message: AlbertI18n.t("compose.reponseVide"), retryAfter: null, timestamp: Date.now() };
      Albert.setBadgeState("error");
      Albert.showToast(AlbertI18n.t("compose.reponseVide"));
      return;
    }

    if (result.error) {
      Albert.warn("requestCheck : erreur API :", result.error, result.retryAfter ? "(retryAfter=" + result.retryAfter + "s)" : "");
      /* Ne pas réafficher la même erreur à chaque pause de frappe. */
      const dejaDit = Albert.lastError && Albert.lastError.message === result.error;
      Albert.lastError = { message: result.error, retryAfter: result.retryAfter || null, timestamp: Date.now() };
      if (result.panne) Albert.suspendre(result.error);
      Albert.setBadgeState("error");
      if (result.panne) return;
      if (result.retryAfter) {
        Albert.commencerPauseQuota(result.retryAfter);
        Albert.showToast(result.error, result.retryAfter * 1000);
      } else if (!dejaDit) {
        Albert.showToast(result.error);
      }
      return;
    }

    Albert.lastError = null;
    Albert.finirPanne();
    Albert.finirPauseQuota();

    /* Texte modifié pendant l'attente : ces corrections ne valent plus.
       Sans frappe (signature insérée), rien n'est encore programmé. */
    if (Albert.getBodyText() !== text) {
      Albert.log("requestCheck : résultat ignoré (texte modifié entre-temps)");
      if (!Albert.debounceTimer) Albert.scheduleCheck();
      return;
    }
    state.checkedText = text;

    /* Les offsets valent pour le texte soumis, amputé des citations :
       les ramener vers innerText avant tout affichage, sinon
       soulignements et remplacements visent le mauvais mot. Le
       découpage n'est utilisable que s'il correspond au texte envoyé ;
       sinon les offsets sont pris tels quels, ce qui revient au
       comportement d'avant l'exclusion des citations. */
    const hors = Albert.horsCitation;
    const corrections = (hors && hors.texte === text)
      ? Albert.ramenerOffsets(result.corrections, hors.gardees)
      : result.corrections;

    const filtered = Albert.filterIgnoredCorrections(corrections);
    Albert.log("requestCheck : OK,", filtered.length, "correction(s) après filtrage (", (result.corrections || []).length, "brutes)");
    Albert.derniereDuree = result.duree;
    if (Albert.composeState) Albert.composeState.lang = result.lang || "fr";
    Albert.renderCorrections(filtered);
  }).catch((err) => {
    if (controller.signal.aborted) {
      Albert.log("requestCheck : exception sur requête abandonnée - ignorée");
      return;
    }
    Albert.error("requestCheck : exception sendMessage :", err);
    const msg = (err && err.message)
      ? err.message : AlbertI18n.t("compose.reseau");
    Albert.lastError = { message: msg, retryAfter: null, timestamp: Date.now() };
    Albert.setBadgeState("error");
    Albert.showToast(AlbertI18n.t("compose.erreur", { message: msg }));
  });
};
