/*
 * test-marche-arret.js
 * Tests : bouton marche/arrêt, dans Firefox.
 *
 * La popup de configuration, les scripts de contenu du manifest et ceux
 * de la composition Thunderbird sont les vrais, avec un bouchon pour
 * browser.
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
const source = (f, cible = FIREFOX) => pathToFileURL([cible, COMMUN]
  .map((d) => path.join(d, f)).find(fs.existsSync)).href;

const bouchon = (stockage) => `<script>
const stockage = ${JSON.stringify(stockage)};
const ecouteurs = [];
let verifications = 0;
window.browser = {
  i18n: { getUILanguage: () => "fr" },
  storage: {
    local: {
      get: async () => ({ ...stockage }),
      set: async (valeurs) => {
        Object.assign(stockage, valeurs);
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
    onMessage: { addListener() {} },
    sendMessage: async (m) => {
      if (m.type === "sitePage") return stockage.pageMuette ? null : "exemple.gouv.fr";
      if (m.type !== "check") return null;
      verifications++;
      return { lang: "fr", corrections: [{ offset: 0, length: 5,
        word: "Cette", type: "spelling", message: "", suggestions: ["Ce"] }] };
    },
  },
};
</script>`;

const pagePopup = (stockage) => fs.readFileSync(POPUP, "utf8").replace("<head>",
  `<head><base href="${pathToFileURL(POPUP).href}">${bouchon(stockage)}`);

const manifest = JSON.parse(
  fs.readFileSync(path.join(FIREFOX, "manifest.json"), "utf8"));
const pageWeb = (stockage) => `<!doctype html><meta charset="utf-8"><body>
<div><textarea id="a" style="width:400px;height:80px">Cette texte est assez long.</textarea></div>
<div><textarea id="b" spellcheck="true" style="width:400px;height:80px"></textarea></div>
${bouchon(stockage)}
${manifest.content_scripts[0].js
    .map((f) => `<script src="${source(f)}"></script>`).join("\n")}
<script>
Albert.DEBOUNCE_MS = 50;
const releve = () => ({
  badges: document.querySelectorAll(".albert-badge").length,
  soulignes: !!Albert.getOrCreateState(document.getElementById("a")).overlay,
  natif: ["a", "b"].map((id) =>
    document.getElementById(id).getAttribute("spellcheck")),
  verifications,
});
</script>`;

const THUNDERBIRD = path.join(RACINE, "sources-thunderbird");
const injection = fs.readFileSync(path.join(THUNDERBIRD, "service",
  "service-compose-scripts.js"), "utf8");
const scriptsCompose = [...injection
  .slice(injection.indexOf("const COMPOSE_JS"), injection.indexOf("const COMPOSE_CSS"))
  .matchAll(/^ {2}"([^"]+\.js)"/gm)].map((m) => m[1]);
const pageCompose = (stockage) => `<!doctype html><meta charset="utf-8">
<body contenteditable="true"><p>Cette texte est assez long.</p></body>
${bouchon(stockage)}
${scriptsCompose
    .map((f) => `<script src="${source(f, THUNDERBIRD)}"></script>`).join("\n")}
<script>
const releve = () => ({
  badges: Albert.uiRoot().querySelectorAll(".albert-badge").length,
  soulignes: document.querySelectorAll("span.albert-error").length,
  texte: document.querySelector("p").textContent,
  verifications,
});
</script>`;

const pause = () => new Promise((resolve) => setTimeout(resolve, 500));

lancerSuite("=== Bouton marche/arrêt ===", {
  popup: pagePopup({ apiBase: "http://127.0.0.1:9" }),
  popupArret: pagePopup({ apiBase: "http://127.0.0.1:9", actif: false }),
  web: pageWeb({}),
  webArret: pageWeb({ actif: false }),
  webExclu: pageWeb({ sitesExclus: [""] }),
  cadres: "<!doctype html>" + [{ sitesExclus: ["exemple.gouv.fr"] },
    { sitesExclus: ["autre.fr"] },
    { sitesExclus: ["exemple.gouv.fr"], pageMuette: true }]
    .map((stockage) => `<iframe srcdoc="${pageWeb(stockage)
      .replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"></iframe>`).join(""),
  compose: pageCompose({}),
  composeArret: pageCompose({ actif: false }),
}, async ({ ouvrir, lire, centre, souris }, pages) => {
  const etatPopup = () => lire(`{
    presse: marche.getAttribute("aria-checked"),
    libelle: document.getElementById("etat-titre").textContent === "À l'arrêt",
    stocke: stockage.actif ?? null }`);

  await ouvrir(pages.popup);
  await pause();
  verifier("popup : en marche par défaut", await etatPopup(),
    { presse: "true", libelle: false, stocke: null });
  verifier("popup : bouton à droite du titre", await lire(`(() => {
    const b = marche.getBoundingClientRect();
    const t = titre.getBoundingClientRect();
    return b.left > t.right && b.right <= document.body.clientWidth;
  })()`), true);
  await souris(await centre("#marche"));
  await pause();
  verifier("popup : un clic arrête", await etatPopup(),
    { presse: "false", libelle: true, stocke: false });
  await souris(await centre("#marche"));
  await pause();
  verifier("popup : un second clic remet en marche", await etatPopup(),
    { presse: "true", libelle: false, stocke: true });

  await ouvrir(pages.popupArret);
  await pause();
  verifier("popup : l'arrêt est retrouvé à l'ouverture", await etatPopup(),
    { presse: "false", libelle: true, stocke: false });

  await ouvrir(pages.web);
  await pause();
  await souris(await centre("#a"));
  /* La fenêtre pilotée est inactive : Firefox n'y émet pas focus. */
  await lire(`a.dispatchEvent(new FocusEvent("focus"))`);
  await pause();
  verifier("page : champ vérifié en marche", await lire("releve()"),
    { badges: 1, soulignes: true, natif: ["false", "false"], verifications: 1 });

  await lire("void browser.storage.local.set({ actif: false }) ?? 0");
  verifier("page : tout disparaît, correcteur natif rétabli",
    await lire("releve()"),
    { badges: 0, soulignes: false, natif: [null, "true"], verifications: 1 });
  await lire(`a.dispatchEvent(new InputEvent("input", { bubbles: true }))`);
  await souris(await centre("#b"));
  await souris(await centre("#a"));
  await pause();
  verifier("page : rien ne part à l'arrêt", await lire("releve()"),
    { badges: 0, soulignes: false, natif: [null, "true"], verifications: 1 });

  await lire("void browser.storage.local.set({ actif: true }) ?? 0");
  await pause();
  verifier("page : le champ actif est revérifié à la remise en marche",
    await lire("releve()"),
    { badges: 1, soulignes: true, natif: ["false", "false"], verifications: 2 });

  await ouvrir(pages.webArret);
  await souris(await centre("#a"));
  await pause();
  verifier("page : ouverte à l'arrêt, rien ne se lance",
    await lire("releve()"),
    { badges: 0, soulignes: false, natif: [null, "true"], verifications: 0 });

  /* Une page file:// n'a pas de nom de site : "" l'exclut. */
  await ouvrir(pages.webExclu);
  await souris(await centre("#a"));
  await pause();
  verifier("site exclu : rien ne se lance",
    await lire("releve()"),
    { badges: 0, soulignes: false, natif: [null, "true"], verifications: 0 });
  await lire("void browser.storage.local.set({ sitesExclus: [] }) ?? 0");
  await pause();
  verifier("site rétabli : la vérification reprend sans recharger",
    await lire("[Albert.actif, releve().badges]"), [true, 1]);
  await lire(`void browser.storage.local.set({ sitesExclus: [""] }) ?? 0`);
  await pause();
  verifier("site exclu pendant l'usage : tout disparaît",
    await lire("[Albert.actif, releve().badges, releve().soulignes]"), [false, 0, false]);

  await ouvrir(pages.cadres);
  await pause();
  verifier("un cadre intégré suit le site de la page, pas le sien",
    await lire("[frames[0].Albert.actif, frames[1].Albert.actif]"), [false, true]);
  await new Promise((resolve) => setTimeout(resolve, 5500));
  verifier("un cadre qui ne connaît pas son site ne vérifie rien",
    await lire("!!frames[2].Albert.actif"), false);

  const texte = "Cette texte est assez long.";
  await ouvrir(pages.compose);
  await pause();
  await pause();
  verifier("composition : message vérifié en marche", await lire("releve()"),
    { badges: 1, soulignes: 1, texte, verifications: 1 });
  await lire("void browser.storage.local.set({ actif: false }) ?? 0");
  await pause();
  verifier("composition : tout disparaît à l'arrêt", await lire("releve()"),
    { badges: 0, soulignes: 0, texte, verifications: 1 });
  await lire("void browser.storage.local.set({ actif: true }) ?? 0");
  await pause();
  verifier("composition : revérifié à la remise en marche",
    await lire("releve()"),
    { badges: 1, soulignes: 1, texte, verifications: 2 });

  await ouvrir(pages.composeArret);
  await pause();
  await pause();
  verifier("composition : ouverte à l'arrêt, rien ne se lance",
    await lire("releve()"),
    { badges: 0, soulignes: 0, texte, verifications: 0 });
});
