/*
 * service-menus.js - Menus contextuels (Firefox).
 *
 * Ce script s'exécute dans le service worker (background script).
 * Il déclare les entrées de menu et traite les clics.
 *
 * Menus contextuels :
 *    - "Reformuler avec Auguste" (contexte : champ éditable).
 *    - "Traduire avec Auguste" (contexte : texte sélectionné).
 *
 * Le routage des messages reçus par le script de fond est assuré
 * par service-dispatch.js, partagé entre les cibles.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

/* --- Menus contextuels --- */

/* Les titres suivent la langue de l'interface. Le sous-menu de
   reformulation a une entrée par persona (util/personas.js). */
function titresDesMenus() {
  return [
    ["albert-reformulate", AlbertI18n.t("menu.reformuler")],
    ...PERSONAS.map((p) => ["albert-reformulate-" + p.id, p.label]),
    ["albert-translate", AlbertI18n.t("menu.traduire")],
  ];
}

/* Titres dans la langue courante, entrées masquées à l'arrêt. */
async function actualiserMenus() {
  const { actif = true } = await browser.storage.local.get("actif");
  for (const [id, title] of titresDesMenus()) {
    /* Avant Chrome 123, update ne renvoie pas de promesse. */
    Promise.resolve()
      .then(() => browser.contextMenus.update(id, { title, visible: actif }))
      .catch((err) => AlbertLog.warn("Menu non actualisé :", err && err.message));
  }
}

AlbertI18n.pret.then(() => {
  for (const [id, title] of titresDesMenus()) {
    const reformulation = id.startsWith("albert-reformulate");
    browser.contextMenus.create({
      id,
      title,
      contexts: reformulation ? ["editable"] : ["selection"],
      ...(id.startsWith("albert-reformulate-")
        ? { parentId: "albert-reformulate" } : {}),
    });
  }
  /* Sous Chromium les menus survivent au service worker : la création
     échoue alors, et seule l'actualisation met les titres à jour. */
  actualiserMenus();
});

browser.storage.onChanged.addListener((changements) => {
  if (changements.langueInterface || changements.actif) actualiserMenus();
});

/* Préfixe d'id qui identifie un clic sur un sous-item de reformulation. */
const REFORMULATE_PREFIX = "albert-reformulate-";

/* Le navigateur n'injecte pas les content scripts dans les boutiques
   d'extensions, les pages internes et les PDF, ni (sous Chromium) dans un
   onglet ouvert avant l'installation : le clic restait sans effet. */
function signalerPageInaccessible(err) {
  AlbertLog.warn("Content script injoignable :", err && err.message);
  browser.notifications.create({
    type: "basic",
    iconUrl: browser.runtime.getURL("icons/icon-48.png"),
    title: "Auguste",
    message: AlbertI18n.t("menu.pageInaccessible"),
  }).catch((e) => AlbertLog.warn("Notification impossible :", e && e.message));
}

browser.contextMenus.onClicked.addListener(async (info, tab) => {
  await AlbertI18n.pret;
  const text = info.selectionText;
  AlbertLog.log("contextMenu cliqué :", info.menuItemId,
    "frameId=" + info.frameId,
    "selectionText.length=" + (text ? text.length : 0));

  if (!text || text.trim().length < 3) {
    AlbertLog.warn("contextMenu: sélection vide ou < 3 caractères, abandon "
      + "(menu cliqué mais aucun message envoyé au content script).",
      { menuItemId: info.menuItemId, selectionText: text });
    return;
  }

  /*
   * Cible explicitement la frame du clic-droit. Sans frameId, le message
   * n'irait qu'à la frame top, ce qui rate les éditeurs en iframe
   * (CKEditor d'EcoleDirecte, Confluence, etc.).
   */
  const sendOpts = typeof info.frameId === "number" ? { frameId: info.frameId } : undefined;

  if (typeof info.menuItemId === "string"
    && info.menuItemId.startsWith(REFORMULATE_PREFIX)) {
    const personaId = info.menuItemId.slice(REFORMULATE_PREFIX.length);
    const persona = getPersonaById(personaId);
    /* Mémoriser le dernier persona utilisé pour pré-cocher l'UI plus tard. */
    browser.storage.local.set({ lastReformulationPersona: persona.id })
      .catch((err) => AlbertLog.warn(
        "Mémorisation du persona impossible :", err && err.message));

    try {
      await browser.tabs.sendMessage(tab.id, { type: "reformulateLoading" }, sendOpts);
    } catch (err) {
      signalerPageInaccessible(err);
      return;
    }

    AlbertLog.log("checkText(reformulation) persona=" + persona.id,
      "longueur=" + text.length);
    const result = await checkText(text, "reformulation", persona.id);
    if (result.error) {
      AlbertLog.warn("checkText(reformulation) erreur :", result.error);
    } else {
      AlbertLog.log("checkText(reformulation) OK,",
        (result.corrections || []).length, "suggestions");
    }
    browser.tabs.sendMessage(tab.id, {
      type: "reformulateResult",
      originalText: text,
      personaLabel: persona.label,
      result,
    }, sendOpts).catch((err) => AlbertLog.error(
      "sendMessage reformulateResult a échoué :", err && err.message,
      "(le toast de chargement va rester affiché jusqu'à expiration)"));
    return;
  }

  if (info.menuItemId === "albert-translate") {
    browser.tabs.sendMessage(tab.id, { type: "translateGetSelection" }, sendOpts)
      .catch(signalerPageInaccessible);
  }
});
