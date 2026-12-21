/*
 * albert-render-arialive.js - Accessibilité RGAA : zone ARIA live.
 *
 * Gère l'annonce vocale des résultats de correction aux lecteurs
 * d'écran (NVDA, JAWS, VoiceOver). Utilise une zone aria-live=polite
 * cachée visuellement mais lue par les technologies d'assistance.
 *
 * Contient également la fonction clearCorrections() qui supprime
 * toutes les corrections visuelles d'un champ (overlay, badge, spans).
 *
 * Conformité RGAA :
 *   - Critère 7.4 : changements de contenu annoncés via aria-live.
 *   - La zone utilise role="status" et aria-atomic="true".
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

/** Référence vers l'élément DOM de la zone aria-live (singleton). */
Albert._ariaLive = null;

/**
 * Crée la zone aria-live si elle n'existe pas encore.
 *
 * L'élément est masqué visuellement (technique "sr-only") mais
 * reste lisible par les lecteurs d'écran.
 */
Albert._ensureAriaLive = function () {
  /* isConnected : document.contains est faux sous shadow DOM, une zone
     était recréée à chaque annonce. */
  if (Albert._ariaLive && Albert._ariaLive.isConnected) {
    return;
  }
  const el = document.createElement("div");
  el.setAttribute("aria-live", "polite");
  el.setAttribute("aria-atomic", "true");
  el.setAttribute("role", "status");
  el.className = "albert-sr-only";
  el.style.cssText =
    "position:absolute;width:1px;height:1px;overflow:hidden;"
    + "clip:rect(0,0,0,0);white-space:nowrap;border:0;";
  Albert.uiRoot().appendChild(el);
  Albert._ariaLive = el;
};

/**
 * Annonce le nombre d'erreurs détectées via la zone aria-live.
 *
 * @param {number} count - Nombre d'erreurs détectées.
 * @param {string} lang  - Code langue du texte vérifié (fr, en, es, de).
 */
Albert._announceErrors = function (count, lang) {
  const nouvelle = !(Albert._ariaLive && Albert._ariaLive.isConnected);
  Albert._ensureAriaLive();
  const langLabel = Albert.nomLangue(lang);
  const entreParentheses = langLabel ? ` (${langLabel})` : "";
  const texte = count === 0
    ? AlbertI18n.t("annonce.aucune", { langue: entreParentheses })
    : AlbertI18n.tn("annonce.erreurs", count, { langue: entreParentheses });
  /* Un lecteur d'écran ignore une zone insérée avec son texte : la
     première annonce attend que la zone vide soit en place. */
  const zone = Albert._ariaLive;
  zone.lang = AlbertI18n.langue;
  if (nouvelle) setTimeout(() => { zone.textContent = texte; }, 100);
  else zone.textContent = texte;
};

/**
 * Supprime toutes les corrections visuelles d'un champ.
 *
 * Nettoie : l'overlay, le scroll handler, les classes du badge,
 * et les spans albert-error dans les contenteditable simples.
 *
 * @param {HTMLElement} el - Champ de saisie à nettoyer.
 */
Albert.clearCorrections = function (el) {
  const state = Albert.getOrCreateState(el);
  state.corrections = [];
  if (state.overlay) {
    state.overlay.remove();
    state.overlay = null;
  }
  if (state.scrollHandler) {
    el.removeEventListener("scroll", state.scrollHandler);
    state.scrollHandler = null;
  }
  if (state.badge) {
    state.badge.classList.remove("albert-has-errors");
  }
  if (el.isContentEditable && !Albert.isRichEditor(el)) {
    el.querySelectorAll(".albert-error").forEach((mark) => {
      const parent = mark.parentNode;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
  }
};

/**
 * Détache complètement un champ retiré du DOM, ou tout champ à l'arrêt.
 *
 * L'overlay et le badge sont insérés dans le parent positionné du champ,
 * pas dans le champ lui-même : quand une application monopage supprime le
 * champ, ils survivent et s'accumulent en artefacts visuels. Cette
 * fonction libère aussi les timers et l'observateur de redimensionnement.
 *
 * @param {HTMLElement} el - Champ à détacher.
 */
Albert.detachField = function (el) {
  const state = Albert.fieldStates.get(el);
  if (!state) return;

  Albert.clearCorrections(el);

  if (state.badge) {
    state.badge.remove();
    state.badge = null;
  }
  if (state.resizeObserver) {
    state.resizeObserver.disconnect();
    state.resizeObserver = null;
  }
  if (state.observateurVidage) {
    state.observateurVidage.disconnect();
    state.observateurVidage = null;
  }
  clearTimeout(state.timer);
  state.timer = null;
  clearTimeout(state.maxTimer);
  state.maxTimer = null;
  if (state.abortController) {
    state.abortController.abort();
    state.abortController = null;
  }
  if (state.attached) {
    state.ecouteurs.abort();
    /* Rendre au champ le correcteur natif du navigateur. */
    if (state.spellcheckOrigine === null) el.removeAttribute("spellcheck");
    else el.setAttribute("spellcheck", state.spellcheckOrigine);
  }
  state.attached = false;
  state.focused = false;
  /* Sinon un champ rattaché avec le même texte ne serait plus vérifié. */
  state.lastCheckedText = "";
  state.checkedText = "";
};
