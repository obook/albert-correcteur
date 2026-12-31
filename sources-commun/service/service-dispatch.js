/*
 * service-dispatch.js - Routage des messages reçus par le script de fond.
 *
 * Les content scripts (Firefox, Chromium) et les compose scripts
 * (Thunderbird) n'accèdent ni au réseau ni à la configuration : ils
 * passent par ce point d'entrée unique, identique sur les trois cibles.
 *
 * Messages acceptés :
 *   - "check"     -> checkText()      (service-api.js)
 *   - "translate" -> translateText()  (service-api.js)
 *   - "getLimits" -> fetchLimits()    (service-limites.js)
 *   - "sitePage"  -> site de la page qui contient le cadre appelant
 *
 * Chaque branche renvoie true pour garder le canal ouvert le temps de
 * la promesse : sans ce retour, sendResponse serait appelé après la
 * fermeture du canal et la réponse serait perdue.
 *
 * Les menus contextuels restent propres à chaque cible et vivent dans
 * les service-menus.js respectifs, leurs API différant (contextMenus
 * côté navigateur, menus côté Thunderbird).
 *
 * Auteur : O. Booklage
 * Date : août 2026
 * Licence : MIT
 */

"use strict";

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string") return;

  if (message.type === "check") {
    /* Au réveil du script de fond, la langue n'est pas encore lue. */
    AlbertI18n.pret
      .then(() => checkText(message.text, message.mode, undefined, message.lang))
      .then(sendResponse);
    return true;
  }
  if (message.type === "getLimits") {
    fetchLimits().then(sendResponse);
    return true;
  }
  if (message.type === "translate") {
    AlbertI18n.pret
      .then(() => translateText(message.text, message.targetLang))
      .then(sendResponse);
    return true;
  }
  /* Un cadre intégré ne peut pas lire l'adresse de la page : le cadre
     principal la donne. null si Auguste n'y est pas encore chargé. */
  if (message.type === "sitePage") {
    browser.tabs.sendMessage(sender.tab.id, { type: "donnerSite" }, { frameId: 0 })
      .then(sendResponse, () => sendResponse(null));
    return true;
  }
  /* Boutons de la notification de panne. */
  if (message.type === "ouvrir-configuration") {
    /* Lu puis effacé par popup.js : ne vaut que pour cette ouverture. */
    browser.storage.local.set({ ecranDemande: "connexion" })
      .then(() => browser.runtime.openOptionsPage());
    return;
  }
  if (message.type === "ouvrir-etat-albert") {
    /* Depuis Thunderbird, ouvrir le navigateur. */
    if (browser.windows && browser.windows.openDefaultBrowser) {
      browser.windows.openDefaultBrowser(ALBERT_STATUS_URL);
    } else {
      browser.tabs.create({ url: ALBERT_STATUS_URL });
    }
    return;
  }
  /* Copie depuis le script de fond : dans le compose Thunderbird, le
     document injecté ne peut pas écrire dans le presse-papiers, ni par
     navigator.clipboard ni par execCommand. Le fond en a le droit avec
     la permission clipboardWrite. Sans elle (Firefox, Chromium), l'appel
     échoue et le script appelant reçoit ok: false. */
  if (message.type === "copyToClipboard") {
    const clipboard = navigator.clipboard;
    if (!clipboard || !clipboard.writeText) {
      sendResponse({ ok: false });
      return;
    }
    clipboard.writeText(message.text)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err && err.message }));
    return true;
  }
});
