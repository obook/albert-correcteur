/*
 * albert-popup-messages.js - Réception des messages du service worker.
 *
 * Écoute les messages envoyés par le service worker (service-menus.js)
 * via browser.runtime.onMessage et les dispatche vers la bonne popup :
 *   - reformulateLoading  → toast « Reformulation en cours… »
 *   - reformulateResult   → showReformulationPopup()
 *   - translateGetSelection → showTranslationPopup()
 *   - donnerSite          → réponse : site de la page
 *
 * Ces messages sont déclenchés par les menus contextuels
 * "Reformuler avec Auguste" et "Traduire avec Auguste".
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  Albert.log("onMessage:", message.type,
    window.top !== window ? "(iframe " + location.href + ")" : "");

  /* Demandé par la popup de configuration et par les cadres intégrés. */
  if (message.type === "donnerSite") {
    sendResponse(location.host);
    return;
  }

  if (message.type === "reformulateLoading") {
    Albert.showToast(AlbertI18n.t("toast.reformulationEnCours"), 300000);
    return;
  }

  if (message.type === "reformulateResult") {
    if (message.result.error) {
      Albert.warn("reformulateResult avec erreur :", message.result.error);
      if (message.result.panne) Albert.toastPanne(message.result.error);
      else Albert.showToast(message.result.error, 5000);
      return;
    }
    const suggestions = message.result.corrections || [];
    Albert.log("reformulateResult OK,", suggestions.length, "suggestions",
      "savedSelection=" + (Albert.savedSelection ? Albert.savedSelection.type : "null"));
    if (!Albert.savedSelection) {
      Albert.warn("reformulateResult : aucune s\u00e9lection sauvegard\u00e9e, "
        + "le clic sur une suggestion ne pourra pas remplacer le texte. "
        + "L'\u00e9v\u00e9nement contextmenu n'a peut-\u00eatre pas \u00e9t\u00e9 capt\u00e9 dans ce cadre.");
    }
    Albert.showReformulationPopup(message.originalText, suggestions,
      message.personaLabel, message.result.lang);
  }

  if (message.type === "translateGetSelection") {
    const saved = Albert.savedSelection;
    const fullText = saved ? saved.text : window.getSelection().toString();
    if (!fullText || fullText.trim().length < 3) {
      Albert.showToast(AlbertI18n.t("toast.selectionnez"), 3000);
      return;
    }
    const textToTranslate = fullText.length > 2000 ? fullText.slice(0, 2000) : fullText;
    Albert.showTranslationPopup(textToTranslate);
  }
});
