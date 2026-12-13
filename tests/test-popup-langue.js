/*
 * test-popup-langue.js
 * Tests : choix de la langue et déplacement de la popup de traduction,
 * avec de vrais clics dans Firefox.
 *
 * Les autres suites tournent sans DOM et ne voient pas la capture du
 * pointeur : en 0.9.13, elle a rendu la liste des langues inutilisable
 * sans qu'aucun test échoue. Un clic simulé en JavaScript ne la
 * reproduit pas non plus. Firefox est piloté par WebDriver BiDi, sans
 * dépendance : il faut Firefox et Node 22 (WebSocket intégré). La
 * variable FIREFOX désigne un autre binaire.
 *
 * Limite : la page de test vit dans le dossier temporaire, qu'un
 * Firefox en paquet snap ne peut pas lire.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const assert = require("assert");
const { spawn } = require("child_process");
const { once } = require("events");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");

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

let reussis = 0;
let echoues = 0;

function verifier(intitule, obtenu, attendu) {
  try {
    assert.deepStrictEqual(obtenu, attendu);
    console.log("  ok   " + intitule);
    reussis++;
  } catch (e) {
    console.log("  ECHEC " + intitule + " : attendu "
      + JSON.stringify(attendu) + ", obtenu " + JSON.stringify(obtenu));
    echoues++;
  }
}

/* En CI, une suite sautée en silence ne protégerait plus rien. */
function ignorer(raison) {
  console.log((process.env.CI ? "  ECHEC " : "  ignoré : ") + raison);
  process.exit(process.env.CI ? 1 : 0);
}

function lancerFirefox(profil) {
  const firefox = spawn(process.env.FIREFOX || "firefox",
    ["--headless", "--no-remote", "--profile", profil,
      "--remote-debugging-port=0"],
    { stdio: ["ignore", "ignore", "pipe"] });
  const adresse = new Promise((resolve, reject) => {
    let sortie = "";
    firefox.stderr.on("data", (donnees) => {
      sortie += donnees;
      const trouve = sortie.match(/WebDriver BiDi listening on (ws:\S+)/);
      if (trouve) resolve(trouve[1]);
    });
    firefox.on("error", reject);
    firefox.on("exit", () => reject(new Error("Firefox arrêté : " + sortie)));
  });
  return { firefox, adresse };
}

/* Renvoie la fonction qui envoie une commande WebDriver BiDi. */
async function connecter(adresse) {
  const socket = new WebSocket(adresse + "/session");
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  const attentes = new Map();
  let numero = 0;
  socket.onmessage = ({ data }) => {
    const reponse = JSON.parse(data);
    const attente = attentes.get(reponse.id);
    if (!attente) return;
    attentes.delete(reponse.id);
    if (reponse.type === "success") attente.resolve(reponse.result);
    else attente.reject(new Error(reponse.error + " : " + reponse.message));
  };
  return (method, params = {}) => new Promise((resolve, reject) => {
    attentes.set(++numero, { resolve, reject });
    socket.send(JSON.stringify({ id: numero, method, params }));
  });
}

async function derouler(envoyer, adressePage) {
  await envoyer("session.new", { capabilities: {} });
  const { contexts } = await envoyer("browsingContext.getTree");
  const context = contexts[0].context;
  await envoyer("browsingContext.navigate",
    { context, url: adressePage, wait: "complete" });

  const lire = async (expression) => {
    const r = await envoyer("script.evaluate", {
      expression: `JSON.stringify(${expression})`,
      target: { context },
      awaitPromise: false,
    });
    assert.strictEqual(r.type, "success", "échec de : " + expression);
    return JSON.parse(r.result.value);
  };

  const centre = (selecteur) => lire(`(() => {
    const r = document.querySelector('${selecteur}').getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2),
      y: Math.round(r.y + r.height / 2) };
  })()`);

  /* Appui, déplacement éventuel et relâchement, comme à la souris. */
  const souris = (depart, arrivee = depart) =>
    envoyer("input.performActions", {
      context,
      actions: [{ type: "pointer", id: "souris", actions: [
        { type: "pointerMove", ...depart },
        { type: "pointerDown", button: 0 },
        { type: "pointerMove", ...arrivee },
        { type: "pointerUp", button: 0 },
      ] }],
    });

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
}

async function main() {
  if (typeof WebSocket === "undefined") ignorer("Node 22 ou plus requis");

  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "albert-popup-"));
  const page = path.join(dossier, "page.html");
  fs.writeFileSync(page, PAGE);

  const { firefox, adresse } = lancerFirefox(dossier);
  const delai = setTimeout(() => {
    console.log("  ECHEC délai de 60 s dépassé");
    firefox.kill("SIGKILL");
    process.exit(1);
  }, 60000);

  try {
    const envoyer = await connecter(await adresse);
    await derouler(envoyer, pathToFileURL(page).href);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    fs.rmSync(dossier, { recursive: true, force: true });
    ignorer("Firefox introuvable");
  } finally {
    clearTimeout(delai);
    if (firefox.pid && firefox.exitCode === null) {
      const fin = once(firefox, "exit");
      firefox.kill();
      await fin;
    }
    fs.rmSync(dossier, { recursive: true, force: true, maxRetries: 5 });
  }

  console.log("\n" + reussis + " test(s) réussi(s), "
    + echoues + " échec(s)\n");
  process.exit(echoues === 0 ? 0 : 1);
}

console.log("\nPopup de traduction dans Firefox\n");

main().catch((e) => {
  console.log("  ECHEC " + e.message);
  process.exit(1);
});
