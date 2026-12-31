/*
 * test-taille-texte.js
 * Tests : réglage de la taille du texte, dans Firefox.
 *
 * L'onglet Réglages et la popup de traduction sont les vraies, avec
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
const REGLAGES = path.join(COMMUN, "popup-configuration", "popup.html");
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
    getManifest: () => ({ version: "0" }),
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

/* Relit jusqu'à 5 s : une machine de CI lente ne doit pas faire échouer
   la suite. */
async function verifierBientot(intitule, lecture, attendu) {
  const relever = () => lecture().catch((e) => e.message);
  let obtenu = await relever();
  for (let i = 0; i < 25; i++) {
    if (JSON.stringify(obtenu) === JSON.stringify(attendu)) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
    obtenu = await relever();
  }
  verifier(intitule, obtenu, attendu);
}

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

  /* Sans adresse enregistrée, la popup demande la clé et cache les
     réglages. */
  const ouvrirReglages = async () => {
    await ouvrir(adresses.reglages);
    await lire(`void browser.storage.local.set({ apiBase: "http://127.0.0.1:9" }) || 1`);
    await ouvrir(adresses.reglages);
    await pause();
    await cliquer("reglages");
  };

  await ouvrirReglages();
  await verifierBientot("100 % par défaut", etat, ["100 %", "14px", "false", "false"]);
  verifier("à 100 %, rien à réinitialiser",
    await lire(`document.getElementById("taille-raz").hidden`), true);

  await cliquer("taille-plus", 2);
  await verifierBientot("+ agrandit la page de réglages",
    etat, ["120 %", "16.8px", "false", "false"]);

  await ouvrirReglages();
  await verifierBientot("le choix est retrouvé à la réouverture",
    etat, ["120 %", "16.8px", "false", "false"]);

  await cliquer("taille-raz");
  await verifierBientot("Réinitialiser revient à 100 %",
    etat, ["100 %", "14px", "false", "false"]);

  await cliquer("taille-moins", 2);
  await verifierBientot("- s'arrête à 90 %", etat, ["90 %", "12.6px", "true", "false"]);

  await cliquer("taille-plus", 12);
  await verifierBientot("+ s'arrête à 200 %", etat, ["200 %", "28px", "false", "true"]);
  await verifierBientot("à 200 %, rien ne dépasse, sur aucun écran",
    () => lire(`["premiere", "accueil", "reglages", "connexion", "soutien"].filter((e) => {
      afficherEcran(e);
      return document.body.scrollWidth > document.body.clientWidth;
    })`), []);

  /* Les deux pages partagent leur localStorage. */
  await lire("localStorage.clear() || 1");
  await ouvrir(adresses.popup);
  await pause();
  await verifierBientot("sans réglage, popup et notification gardent 13 px",
    () => lire(`[police(".albert-popup"), police(".albert-toast")]`),
    ["13px", "13px"]);

  await lire(`void browser.storage.local.set({ tailleTexte: 200 }) || 1`);
  await pause();
  await verifierBientot("la popup et la notification ouvertes suivent le réglage",
    () => lire(`[police(".albert-popup"), police(".albert-toast")]`),
    ["26px", "26px"]);

  /* Hors des bornes du réglage : remplace une petite fenêtre, que
     Firefox ne laisse pas redimensionner sans accès système. */
  await lire(`void browser.storage.local.set({ tailleTexte: 400 }) || 1`);
  await ouvrir(adresses.popup);
  await pause();
  await verifierBientot("trop grande pour la fenêtre, la popup tient à l'écran",
    () => lire(`(() => {
      const r = racine().querySelector(".albert-popup").getBoundingClientRect();
      return [r.left >= 0, r.top >= 0, r.right <= innerWidth,
        r.bottom <= innerHeight];
    })()`), [true, true, true, true]);
  await verifierBientot("le texte long défile dans le corps",
    () => lire(`(() => {
      const c = racine().querySelector(".albert-popup-body");
      return c.scrollHeight > c.clientHeight;
    })()`), true);
}

lancerSuite("Taille du texte dans Firefox",
  { reglages: PAGE_REGLAGES, popup: PAGE_POPUP }, derouler);
