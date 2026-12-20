/*
 * test-taille-texte.js
 * Tests : réglage de la taille du texte, dans Firefox.
 *
 * La page de paramètres et la popup de traduction sont les vraies, avec
 * un bouchon pour browser. Le stockage du bouchon passe par
 * localStorage, pour vérifier que le choix survit à la fermeture.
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

const COMMUN = path.join(__dirname, "..", "sources-commun");
const REGLAGES = path.join(COMMUN, "popup-configuration", "popup-settings.html");
const source = (...p) => pathToFileURL(path.join(COMMUN, ...p)).href;

const BOUCHON = `<script>
const ecouteurs = [];
window.browser = {
  i18n: { getUILanguage: () => "fr" },
  storage: {
    local: {
      get: async () => JSON.parse(localStorage.getItem("albert") || "{}"),
      set: async (valeurs) => {
        const tout = JSON.parse(localStorage.getItem("albert") || "{}");
        localStorage.setItem("albert",
          JSON.stringify(Object.assign(tout, valeurs)));
        const changements = {};
        for (const cle in valeurs) changements[cle] = { newValue: valeurs[cle] };
        ecouteurs.forEach((f) => f(changements));
      },
      remove: async () => {},
    },
    onChanged: { addListener: (f) => ecouteurs.push(f) },
  },
  runtime: {
    getURL: (f) => "${pathToFileURL(COMMUN).href}/" + f,
    sendMessage: async () => ({ translation: "Un texte assez long. ".repeat(150) }),
  },
};
</script>`;

const PAGE_REGLAGES = fs.readFileSync(REGLAGES, "utf8").replace("<head>",
  `<head><base href="${pathToFileURL(REGLAGES).href}">${BOUCHON}`);

/* La page hôte fixe sa propre taille : elle ne doit pas peser. */
const PAGE_POPUP = `<!doctype html><meta charset="utf-8">
<style>html { font-size: 40px; }</style><body><p>Page</p>
${BOUCHON}
<script>
window.Albert = {
  UI_CSS: ["css/popup-dark.css", "css/popup-light.css", "css/toast.css"],
  LANG_LABELS: { fr: "Français", en: "Anglais" },
  nomLangue: (c) => c, getPopupThemeClass: () => "",
  trapFocus() {}, restoreFocus() {},
};
</script>
${["util/i18n.js", "util/i18n/fr.js", "util/ui-root.js", "util/stats.js",
    "notification/toast.js", "popup-contenu/popup-layout.js",
    "popup-contenu/popup-traduction.js"]
    .map((f) => `<script src="${source(f)}"></script>`).join("\n")}
<script>
AlbertI18n.pret.then(() => {
  Albert.showTranslationPopup("bonjour");
  Albert.showToast("Message");
});
const racine = () => document.querySelector("albert-ui").shadowRoot;
const police = (s) => getComputedStyle(racine().querySelector(s)).fontSize;
</script>`;

/* Laisse passer les lectures asynchrones et le chargement des feuilles. */
const pause = () => new Promise((resolve) => setTimeout(resolve, 400));

async function derouler({ ouvrir, lire, centre, souris }, adresses) {
  const etat = () => lire(`[
    document.getElementById("taille-valeur").textContent,
    getComputedStyle(document.body).fontSize,
    document.getElementById("taille-moins").getAttribute("aria-disabled"),
    document.getElementById("taille-plus").getAttribute("aria-disabled")]`);
  const cliquer = async (id, fois = 1) => {
    for (let i = 0; i < fois; i++) {
      await souris(await centre("#" + id));
      await pause();
    }
  };

  await ouvrir(adresses.reglages);
  await pause();
  verifier("100 % par défaut", await etat(), ["100 %", "13px", "false", "false"]);

  await cliquer("taille-plus", 2);
  verifier("+ agrandit la page de réglages",
    await etat(), ["120 %", "15.6px", "false", "false"]);

  await ouvrir(adresses.reglages);
  await pause();
  verifier("le choix est retrouvé à la réouverture",
    await etat(), ["120 %", "15.6px", "false", "false"]);

  await cliquer("taille-raz");
  verifier("Réinitialiser revient à 100 %",
    await etat(), ["100 %", "13px", "false", "false"]);

  await cliquer("taille-moins", 2);
  verifier("- s'arrête à 90 %", await etat(), ["90 %", "11.7px", "true", "false"]);

  await cliquer("taille-plus", 12);
  verifier("+ s'arrête à 200 %", await etat(), ["200 %", "26px", "false", "true"]);
  verifier("à 200 %, rien ne dépasse de la page de réglages",
    await lire("document.body.scrollWidth <= document.body.clientWidth"), true);

  /* Les deux pages partagent leur localStorage. */
  await lire("localStorage.clear() || 1");
  await ouvrir(adresses.popup);
  await pause();
  verifier("sans réglage, popup et notification gardent 13 px",
    await lire(`[police(".albert-popup"), police(".albert-toast")]`),
    ["13px", "13px"]);

  await lire(`void browser.storage.local.set({ tailleTexte: 200 }) || 1`);
  await pause();
  verifier("la popup et la notification ouvertes suivent le réglage",
    await lire(`[police(".albert-popup"), police(".albert-toast")]`),
    ["26px", "26px"]);

  /* Hors des bornes du réglage : remplace une petite fenêtre, que
     Firefox ne laisse pas redimensionner sans accès système. */
  await lire(`void browser.storage.local.set({ tailleTexte: 400 }) || 1`);
  await ouvrir(adresses.popup);
  await pause();
  verifier("trop grande pour la fenêtre, la popup tient à l'écran",
    await lire(`(() => {
      const r = racine().querySelector(".albert-popup").getBoundingClientRect();
      return [r.left >= 0, r.top >= 0, r.right <= innerWidth,
        r.bottom <= innerHeight];
    })()`), [true, true, true, true]);
  verifier("le texte long défile dans le corps",
    await lire(`(() => {
      const c = racine().querySelector(".albert-popup-body");
      return c.scrollHeight > c.clientHeight;
    })()`), true);
}

lancerSuite("Taille du texte dans Firefox",
  { reglages: PAGE_REGLAGES, popup: PAGE_POPUP }, derouler);
