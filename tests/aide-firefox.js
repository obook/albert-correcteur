/*
 * aide-firefox.js
 * Pilotage d'un vrai Firefox pour les suites qui ont besoin du rendu ou
 * de vrais clics.
 *
 * Firefox est piloté par WebDriver BiDi, sans dépendance : il faut
 * Firefox et Node 22 (WebSocket intégré). La variable FIREFOX désigne
 * un autre binaire.
 *
 * Limite : les pages de test vivent dans le dossier temporaire, qu'un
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

/* Ouvre la session et renvoie les gestes utiles aux suites. */
async function preparer(envoyer) {
  await envoyer("session.new", { capabilities: {} });
  const { contexts } = await envoyer("browsingContext.getTree");
  const context = contexts[0].context;

  const ouvrir = (url) => envoyer("browsingContext.navigate",
    { context, url, wait: "complete" });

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
    const el = document.querySelector('${selecteur}');
    el.scrollIntoView({ block: "nearest" });
    const r = el.getBoundingClientRect();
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

  return { ouvrir, lire, centre, souris };
}

/**
 * Écrit les pages dans un dossier temporaire, lance Firefox, déroule la
 * suite, affiche le bilan et termine le processus.
 *
 * @param {string} titre - Titre affiché.
 * @param {Object<string, string>} pages - HTML de chaque page, par nom.
 * @param {Function} derouler - Reçoit les gestes et l'adresse des pages.
 */
async function executer(titre, pages, derouler) {
  console.log("\n" + titre + "\n");
  if (typeof WebSocket === "undefined") ignorer("Node 22 ou plus requis");

  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "albert-popup-"));
  const adresses = {};
  for (const [nom, html] of Object.entries(pages)) {
    const fichier = path.join(dossier, nom + ".html");
    fs.writeFileSync(fichier, html);
    adresses[nom] = pathToFileURL(fichier).href;
  }

  const { firefox, adresse } = lancerFirefox(dossier);
  const delai = setTimeout(() => {
    console.log("  ECHEC délai de 60 s dépassé");
    firefox.kill("SIGKILL");
    process.exit(1);
  }, 60000);

  try {
    const envoyer = await connecter(await adresse);
    await derouler(await preparer(envoyer), adresses);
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

function lancerSuite(titre, pages, derouler) {
  executer(titre, pages, derouler).catch((e) => {
    console.log("  ECHEC " + e.message);
    process.exit(1);
  });
}

module.exports = { lancerSuite, verifier };
