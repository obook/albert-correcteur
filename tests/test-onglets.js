/*
 * test-onglets.js
 * Tests : onglets et messages de la popup, dans Firefox.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { lancerSuite, verifier } = require("./aide-firefox");

const POPUP = path.join(__dirname, "..", "sources-commun",
  "popup-configuration", "popup.html");

/* L'URL ne répond pas : le chargement des modèles échoue aussitôt. */
const CONFIG = { apiBase: "http://127.0.0.1:9", apiKey: "sk-test" };

/* Une API qui sert un seul modèle. */
const API = `window.fetch = async () => ({ ok: true, status: 200,
  json: async () => ({ data: [{ id: "openweight-medium",
    type: "text-generation", aliases: [] }] }) });`;

const page = (stockage, api = "") => fs.readFileSync(POPUP, "utf8").replace("<head>",
  `<head><base href="${pathToFileURL(POPUP).href}"><script>
${api}
const stockage = ${JSON.stringify(stockage)};
window.browser = {
  i18n: { getUILanguage: () => "fr" },
  storage: {
    local: {
      get: async () => ({ ...stockage }),
      set: async (valeurs) => { Object.assign(stockage, valeurs); },
      remove: async (cle) => { delete stockage[cle]; },
    },
    onChanged: { addListener() {} },
  },
  runtime: { getManifest: () => ({ version: "0" }) },
};
</script>`);

const pause = () => new Promise((resolve) => setTimeout(resolve, 400));

lancerSuite("=== Onglets de la popup ===", {
  vierge: page({}),
  configuree: page({ ...CONFIG,
    stats: { fautes: 2, depuis: 1765000000000 } }),
  retour: page({ ...CONFIG, onglet: "onglet-connexion" }),
  premiere: page({}, API),
  enService: page({ ...CONFIG, onglet: "onglet-connexion" }, API),
}, async ({ ouvrir, lire, centre, souris }, pages) => {
  /* L'onglet choisi et les panneaux réellement affichés. */
  const etat = () => lire(`[
    document.querySelector('[role="tab"][aria-selected="true"]').textContent,
    ...[...document.querySelectorAll('[role="tabpanel"]')]
      .filter((p) => p.offsetHeight > 0).map((p) => p.id)]`);
  const REGLAGES = ["Réglages", "panneau-reglages"];
  const CONNEXION = ["Connexion", "panneau-connexion"];

  await ouvrir(pages.vierge);
  await pause();
  verifier("rien de configuré : Connexion", await etat(), CONNEXION);

  await ouvrir(pages.retour);
  await pause();
  verifier("le dernier onglet est retrouvé", await etat(), CONNEXION);

  await ouvrir(pages.configuree);
  await pause();
  verifier("déjà configurée : Réglages", await etat(), REGLAGES);
  verifier("l'échec de connexion se voit aussi depuis Réglages", await lire(`(() => {
    const s = document.getElementById("status");
    return s.classList.contains("err") && s.offsetHeight > 0
      && s.getBoundingClientRect().bottom <= innerHeight;
  })()`), true);

  await souris(await centre("#onglet-connexion"));
  verifier("un clic change d'onglet", await etat(), CONNEXION);
  verifier("le choix est enregistré", await lire("stockage.onglet"),
    "onglet-connexion");

  await lire(`document.activeElement.dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }))`);
  verifier("les flèches changent d'onglet", await etat(), REGLAGES);
  verifier("le focus suit", await lire("document.activeElement.id"),
    "onglet-reglages");

  await souris(await centre("#reset-stats"));
  await souris(await centre("#reset-stats"));
  await pause();
  verifier("remise à zéro : le bloc des compteurs disparaît",
    await lire(`[document.getElementById("stats").hidden,
      "stats" in stockage]`), [true, false]);

  const message = () => lire(`document.getElementById("status").textContent`);

  await ouvrir(pages.premiere);
  await pause();
  await souris(await centre("#save-btn"));
  await pause();
  verifier("première configuration : dit quoi faire ensuite",
    (await message()).startsWith("C'est prêt."), true);
  await souris(await centre("#save-btn"));
  await pause();
  verifier("ensuite : simple confirmation", await message(),
    "Configuration enregistrée.");

  await ouvrir(pages.enService);
  await pause();
  verifier("ouverture normale : aucun message", await message(), "");
  await souris(await centre("#refresh-models"));
  await pause();
  verifier("rechargement : nombre de modèles", await message(),
    "1 modèle disponible");
});
