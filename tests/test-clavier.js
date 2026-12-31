/*
 * test-clavier.js
 * Tests : corrections et réglages accessibles au clavier, dans Firefox.
 *
 * Les scripts de contenu du manifest et la popup de configuration sont
 * les vrais, avec un bouchon pour browser.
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

const RACINE = path.join(__dirname, "..");
const COMMUN = path.join(RACINE, "sources-commun");
const FIREFOX = path.join(RACINE, "sources-firefox");
const POPUP = path.join(COMMUN, "popup-configuration", "popup.html");

/* Même empilement que build.sh : la cible passe avant le commun. */
const source = (f) => pathToFileURL([FIREFOX, COMMUN]
  .map((d) => path.join(d, f)).find(fs.existsSync)).href;

const BOUCHON = `<script>
let verifications = 0;
window.browser = {
  i18n: { getUILanguage: () => "fr" },
  storage: {
    local: {
      get: async () => ({ ignoredWords: ["Pronote"], onglet: "onglet-reglages",
        apiBase: "http://127.0.0.1:9" }),
      set: async () => {},
      remove: async () => {},
    },
    onChanged: { addListener() {} },
  },
  runtime: {
    getManifest: () => ({ version: "0" }),
    getURL: (f) => "${pathToFileURL(COMMUN).href}/" + f,
    onMessage: { addListener() {} },
    sendMessage: async (m) => {
      if (m.type !== "check") return null;
      verifications++;
      return { lang: "fr", corrections: [
        { offset: 0, length: 5, word: "Cette", type: "grammar",
          message: "", suggestions: ["Ce"] },
        { offset: 10, length: 3, word: "est", type: "grammar",
          message: "", suggestions: ["sera"] },
      ] };
    },
  },
};
</script>`;

const manifest = JSON.parse(
  fs.readFileSync(path.join(FIREFOX, "manifest.json"), "utf8"));
const PAGE = `<!doctype html><meta charset="utf-8"><body>
<div><textarea id="a" style="width:400px;height:80px">Cette mot est assez long.</textarea></div>
${BOUCHON}
${manifest.content_scripts[0].css
    .map((f) => `<link rel="stylesheet" href="${source(f)}">`).join("\n")}
${manifest.content_scripts[0].js
    .map((f) => `<script src="${source(f)}"></script>`).join("\n")}
<script>
Albert.DEBOUNCE_MS = 50;
const popup = () => Albert.activePopup;
const actif = () => popup() && popup().getRootNode().activeElement;
const touche = (cible, key) => cible.dispatchEvent(
  new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true }));
const badge = () => document.querySelector(".albert-badge");
</script>`;

const CONFIGURATION = fs.readFileSync(POPUP, "utf8").replace("<head>",
  `<head><base href="${pathToFileURL(POPUP).href}">${BOUCHON}`);

const pause = () => new Promise((resolve) => setTimeout(resolve, 500));

lancerSuite("=== Clavier ===", { page: PAGE, configuration: CONFIGURATION },
  async ({ ouvrir, lire, centre, souris }, pages) => {
    await ouvrir(pages.page);
    await pause();
    await souris(await centre("#a"));
    /* La fenêtre pilotée est inactive : Firefox n'y émet pas focus. */
    await lire(`a.dispatchEvent(new FocusEvent("focus"))`);
    await pause();

    await lire(`(badge().focus(), touche(badge(), "Enter"))`);
    verifier("Entrée sur le badge ouvre la première correction",
      await lire("Albert.activePopupIdx"), 0);
    verifier("sans relancer de vérification", await lire("verifications"), 1);
    verifier("le focus est dans la popup",
      await lire("popup().contains(actif())"), true);
    verifier("le menu de mode est fait de boutons", await lire(
      `[...popup().querySelectorAll(".albert-popup-mode-item")].map((i) => i.tagName)`),
    ["BUTTON", "BUTTON"]);
    verifier("le menu de mode annonce son ouverture", await lire(`(() => {
      const b = popup().querySelector(".albert-popup-mode-btn");
      const avant = b.getAttribute("aria-expanded");
      b.click();
      return [avant, b.getAttribute("aria-expanded")];
    })()`), ["false", "true"]);

    await lire(`(popup().querySelector(".albert-popup-nav-next").focus(), actif().click()) ?? 0`);
    verifier("Suivant passe à la correction suivante",
      await lire("Albert.activePopupIdx"), 1);
    verifier("le focus reste sur Suivant",
      await lire(`actif().classList.contains("albert-popup-nav-next")`), true);

    await lire(`touche(actif(), "Escape")`);
    verifier("Échap ferme et rend le focus au badge",
      await lire("[!popup(), document.activeElement === badge()]"), [true, true]);

    await lire(`touche(badge(), "Enter")`);
    await lire(`popup().querySelector(".albert-popup-suggestion").click() ?? 0`);
    verifier("la suggestion est appliquée", await lire("a.value"),
      "Ce mot est assez long.");

    /* Place du badge : ordre du DOM, donc ordre de tabulation. */
    const place = (html) => lire(`(() => {
      const zone = document.createElement("div");
      zone.innerHTML = ${JSON.stringify(html)};
      document.body.appendChild(zone);
      const champ = zone.querySelector(".champ");
      const b = Albert.ensureBadge(champ);
      b.style.display = "flex";
      const r = b.getBoundingClientRect(), c = champ.getBoundingClientRect();
      const dedans = r.left >= c.left && r.right <= c.right
        && r.top >= c.top && r.bottom <= c.bottom;
      const avant = b.previousElementSibling;
      const lieu = avant ? avant.className || avant.tagName : null;
      zone.remove();
      b.remove();
      return [lieu, dedans];
    })()`);
    const CHAMP = `<textarea class="champ" style="width:300px;height:80px">x</textarea>`;
    verifier("le badge précède le bouton qui suit le champ",
      await place(CHAMP + "<button>Envoyer</button>"), ["champ", true]);
    verifier("le badge reste derrière une étiquette flottante",
      await place(CHAMP + `<label class="flottante">Nom</label><button>Envoyer</button>`),
      ["flottante", true]);
    verifier("le badge sort du label qui entoure le champ",
      await place(`<label class="tour">Nom ${CHAMP}</label><button>Envoyer</button>`),
      ["tour", true]);
    verifier("un champ fixe garde le badge en fin de page",
      await place(`<div style="position:relative;margin:50px"><textarea class="champ" style="position:fixed;top:20px;left:20px;width:300px;height:80px">x</textarea><button>Envoyer</button></div>`),
      ["DIV", true]);
    verifier("un éditeur riche garde le badge en fin de parent",
      await place(`<div style="position:relative"><div class="champ" contenteditable style="width:300px;height:80px">x</div><button class="fin">Envoyer</button></div>`),
      ["fin", true]);

    await ouvrir(pages.configuration);
    await pause();
    verifier("les choix de thème reçoivent le focus", await lire(`(() => {
      afficherEcran("reglages");
      const r = document.querySelector('input[name="theme"][value="light"]');
      r.focus();
      return document.activeElement === r;
    })()`), true);
    verifier("les boutons en symbole ont un nom", await lire(`[
      document.querySelector("#ignored-words button"),
      document.querySelector("#refresh-models"),
    ].map((b) => b.getAttribute("aria-label"))`),
    ["Ne plus ignorer : Pronote", "Recharger les modèles"]);
    verifier("tout élément au clavier a un nom et 24 px de côté", await lire(`(() => {
      const petits = [];
      for (const e of ["premiere", "accueil", "reglages", "connexion", "soutien"]) {
        afficherEcran(e);
        for (const el of document.querySelectorAll("button, input, select, summary")) {
          const cible = el.type === "radio" ? el.nextElementSibling : el;
          const r = cible.getBoundingClientRect();
          if (!r.height || el.classList.contains("lien")) continue;
          const nom = el.getAttribute("aria-label") || el.textContent.trim()
            || (el.labels && el.labels[0] && el.labels[0].textContent.trim());
          if (!nom || r.height < 24 || r.width < 24) petits.push(e + " " + (el.id || nom));
        }
      }
      return petits;
    })()`), []);
  });
