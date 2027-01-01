/*
 * albert-utils.js - Accès au contenu des champs, état et dictionnaire personnel.
 *
 * Fonctions transversales conservées dans ce fichier après le découpage :
 *
 *   - getTextContent(el)    : extrait le texte brut d'un champ (input,
 *                             textarea, contenteditable).
 *   - getOrCreateState(el)  : renvoie ou crée l'objet d'état attaché à
 *                             un champ (WeakMap Albert.fieldStates).
 *   - sleep(ms)             : pause asynchrone.
 *   - Dictionnaire personnel : loadIgnoredWords, ignoreWord, suivi des
 *                             changements faits dans un autre onglet.
 *
 * Les fonctions plus volumineuses ont été déplacées :
 *   - Détection des champs        -> albert-fields.js
 *   - Découpage en paragraphes    -> albert-paragraphes.js
 *   - Migration / recalibrage     -> albert-offsets.js
 *
 * Dépendances :
 *   - albert-state.js (objet global Albert)
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

// ===============================================================
//  ACCÈS AU CONTENU ET À L'ÉTAT
// ===============================================================

/**
 * Récupère le texte d'un champ, peu importe son type.
 *
 * @param {HTMLElement} el - Champ de saisie.
 * @returns {string} Texte saisi.
 */
Albert.getTextContent = function (el) {
  if (el.value !== undefined) return el.value;
  return el.innerText || el.textContent || "";
};

/**
 * Récupère ou crée l'état associé à un champ.
 *
 * Chaque champ texte possède un objet d'état stocké dans une WeakMap.
 * L'état contient : timers de debounce, corrections en cours, overlay,
 * badge, texte vérifié, etc.
 *
 * @param {HTMLElement} el - Champ de saisie.
 * @returns {Object} État du champ (créé si inexistant).
 */
Albert.getOrCreateState = function (el) {
  if (!Albert.fieldStates.has(el)) {
    Albert.fieldStates.set(el, {
      timer: null, corrections: [], overlay: null, badge: null,
      attached: false, focused: false, lastCheckedText: "",
      checkedText: "", scrollHandler: null,
    });
  }
  return Albert.fieldStates.get(el);
};

/**
 * Pause asynchrone.
 *
 * @param {number} ms - Durée en millisecondes.
 * @returns {Promise<void>} Promesse résolue après le délai.
 */
Albert.sleep = function (ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Renvoie l'élément où accrocher badge et overlay pour un champ donné.
 *
 * Un <body> n'a pas d'offsetParent. Quand le champ est le corps
 * éditable d'une iframe d'éditeur (Zimbra, TinyMCE, CKEditor 4), le
 * repli sur document.body désignait le champ lui-même : le badge et
 * les soulignements atterrissaient dans le texte à corriger, rognés
 * par son overflow. Les poser dans <html>, hors du contenu éditable.
 *
 * @param {HTMLElement} el - Champ de saisie.
 * @returns {HTMLElement} Parent positionné à utiliser.
 */
Albert.positionedParent = function (el) {
  if (el.offsetParent) return el.offsetParent;
  const doc = el.ownerDocument;
  return el === doc.body ? doc.documentElement : doc.body;
};

// ===============================================================
//  DICTIONNAIRE PERSONNEL (MOTS IGNORÉS)
// ===============================================================

Albert.loadIgnoredWords = async function () {
  const result = await browser.storage.local.get("ignoredWords");
  Albert.ignoredWords = new Set(result.ignoredWords || []);
};

/* La liste est réécrite en entier : la relire d'abord, sinon les mots
   ajoutés ou retirés ailleurs seraient perdus. */
Albert.ignoreWord = async function (word) {
  await Albert.loadIgnoredWords();
  Albert.ignoredWords.add(word.toLowerCase());
  await browser.storage.local.set({ ignoredWords: [...Albert.ignoredWords] });
};

/* Mot ajouté dans un autre onglet ou retiré dans les réglages. Un mot
   retiré est de nouveau signalé à la prochaine vérification du champ. */
browser.storage.onChanged.addListener((changements) => {
  if (!changements.ignoredWords) return;
  Albert.ignoredWords = new Set(changements.ignoredWords.newValue || []);
  for (const el of Albert.trackedFields) {
    const state = Albert.getOrCreateState(el);
    if (!state.corrections) continue;
    const restantes = Albert.filterIgnoredCorrections(
      state.corrections, Albert.getTextContent(el));
    if (restantes.length === state.corrections.length) continue;
    state.corrections = restantes;
    Albert.renderCorrections(el);
  }
});

/* Charger le dictionnaire au démarrage. Note : l'appel n'est pas await,
   il y a donc une fenêtre courte (< quelques ms) pendant laquelle
   Albert.ignoredWords est encore le Set vide initialisé par
   albert-state.js. Aucun filterIgnoredCorrections ne peut courir
   pendant cette fenêtre car la première vérification ne se lance
   qu'après un focus ou une frappe utilisateur. */
Albert.loadIgnoredWords();

/* Temps de réponse d'Albert pour l'infobulle du badge ("" si inconnu). */
Albert.texteDuree = function (ms) {
  if (typeof ms !== "number") return "";
  return AlbertI18n.t("badge.duree",
    { secondes: Math.max(1, Math.round(ms / 1000)) });
};
