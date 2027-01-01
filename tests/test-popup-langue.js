/*
 * test-popup-langue.js
 * Tests : choix de la langue et déplacement de la popup de traduction,
 * avec de vrais clics dans Firefox.
 *
 * Les autres suites tournent sans DOM et ne voient pas la capture du
 * pointeur : en 0.9.13, elle a rendu la liste des langues inutilisable
 * sans qu'aucun test échoue. Un clic simulé en JavaScript ne la
 * reproduit pas non plus. Firefox est piloté par aide-firefox.js.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const path = require("path");
const { pathToFileURL } = require("url");
const { lancerSuite, verifier } = require("./aide-firefox");

const COMMUN = path.join(__dirname, "..", "sources-commun");
const source = (...p) => pathToFileURL(path.join(COMMUN, ...p)).href;

/* La popup réelle, avec des bouchons pour browser et Albert. */
const PAGE = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${source("css", "popup-dark.css")}">
<body>
<script>
window.envois = [];
window.browser = {
  i18n: { getUILanguage: () => "fr" },
  storage: { local: { get: async (cle) =>
      cle === "langueInterface" ? { langueInterface: "en" } : {},
    set: async () => {},
    remove: async () => {} }, onChanged: { addListener() {} } },
  runtime: { sendMessage: async (m) => {
    envois.push(m.targetLang);
    return { translation: "ok" };
  } },
};
window.Albert = {
  LANG_LABELS: { fr: "Français", en: "Anglais", es: "Espagnol" },
  nomLangue: (c) => c, getPopupThemeClass: () => "",
  uiRoot: () => document.body,
  trapFocus() {}, restoreFocus() {}, showToast() {},
};
</script>
<script src="${source("util", "i18n.js")}"></script>
<script src="${source("util", "i18n", "fr.js")}"></script>
<script src="${source("util", "i18n", "en.js")}"></script>
<script src="${source("popup-contenu", "popup-layout.js")}"></script>
<script src="${source("util", "stats.js")}"></script>
<script src="${source("popup-contenu", "popup-traduction.js")}"></script>
<script>AlbertI18n.pret.then(() => Albert.showTranslationPopup("bonjour"));
</script>`;

async function derouler({ ouvrir, lire, centre, souris }, adresses) {
  await ouvrir(adresses.page);

  await souris(await centre(".albert-popup-langue-select"));
  await souris(await centre('[data-langue="es"]'));
  verifier("cliquer une langue relance la traduction",
    await lire("envois"), ["en", "es"]);
  verifier("le choix referme la liste",
    await lire("document.querySelector('[role=listbox]').hidden"), true);

  verifier("le réglage en anglais traduit la popup et la déclare",
    await lire(`[document.querySelector(".albert-popup-traduction").lang,
      document.querySelector(".albert-popup-suggestion").textContent,
      document.querySelector(".albert-popup-translation-result").lang]`),
    ["en", "Copy", "es"]);

  const avant = await centre(".albert-popup-traduction");
  const prise = await centre(".albert-popup-icon");
  await souris(prise, { x: prise.x + 40, y: prise.y + 30 });
  const apres = await centre(".albert-popup-traduction");
  verifier("le bandeau déplace toujours la popup",
    [apres.x - avant.x, apres.y - avant.y], [40, 30]);

  await lire(`(browser.runtime.sendMessage = async () => ({
    translation: "Su expediente está completo. ".repeat(400) }), 1)`);
  await souris(await centre(".albert-popup-langue-select"));
  await souris(await centre('[data-langue="es"]'));
  verifier("après une longue traduction, la popup tient dans la fenêtre",
    await lire(`(() => {
      const r = document.querySelector(".albert-popup-traduction").getBoundingClientRect();
      return [r.height > innerHeight / 2, r.top >= 0, r.bottom <= innerHeight];
    })()`), [true, true, true]);
}

lancerSuite("Popup de traduction dans Firefox", { page: PAGE }, derouler);
