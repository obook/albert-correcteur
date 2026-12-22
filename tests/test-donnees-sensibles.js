/*
 * test-donnees-sensibles.js
 * Tests : URL d'API acceptées (model-aliases.js, service-config.js) et
 * champs jamais envoyés à l'API (albert-fields.js).
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");
const lire = (f) => fs.readFileSync(path.join(RACINE, f), "utf8");
const { apiBaseAutorisee } =
  require(path.join(RACINE, "sources-commun", "util", "model-aliases.js"));

let reussis = 0;
let echoues = 0;

async function test(intitule, corps) {
  try {
    await corps();
    console.log("  ok   " + intitule);
    reussis++;
  } catch (e) {
    console.log("  ECHEC " + intitule + " : " + e.message);
    echoues++;
  }
}

/* loadConfig de production, avec un stockage simulé. */
function chargerConfig(stocke) {
  const contexte = vm.createContext({
    URL, console, AbortSignal,
    LANG_NAMES: { fr: "français" },
    browser: {
      storage: {
        local: { get: async () => ({ ...stocke }), set: async () => {} },
        onChanged: { addListener() {} },
      },
      runtime: {
        onInstalled: { addListener() {} },
        onStartup: { addListener() {} },
      },
    },
  });
  vm.runInContext(lire("sources-commun/util/model-aliases.js")
    + lire("sources-commun/service/service-config.js").replace('"use strict";', ""),
  contexte);
  return contexte.loadConfig();
}

const Albert = {};
vm.runInContext(lire("sources-firefox/etat/albert-fields.js"),
  vm.createContext({ Albert, window: {}, document: {}, console }));
const exclu = (attributs) =>
  Albert.isLoginField({ tagName: "INPUT", type: "text", ...attributs });

(async () => {
  for (const url of ["https://albert.api.etalab.gouv.fr", "http://localhost:8080",
    "http://127.0.0.1:11434/v1"]) {
    await test("URL acceptée : " + url, () => assert.strictEqual(apiBaseAutorisee(url), true));
  }
  for (const url of ["http://exemple.fr", "http://localhost.exemple.fr",
    "http://localhost@exemple.fr", "http://192.168.1.10:8080", "ftp://localhost", "exemple.fr", ""]) {
    await test("URL refusée : " + JSON.stringify(url),
      () => assert.strictEqual(apiBaseAutorisee(url), false));
  }

  await test("une URL http déjà enregistrée ne reçoit ni clé ni texte", async () => {
    const c = await chargerConfig({ apiKey: "sk", apiBase: "http://exemple.fr", model: "m" });
    assert.deepStrictEqual([c.apiKey, c.apiBase, c.model],
      ["", "https://albert.api.etalab.gouv.fr", ""]);
  });
  await test("une URL locale garde sa configuration", async () => {
    const c = await chargerConfig({ apiKey: "sk", apiBase: "http://localhost:8080/", model: "m" });
    assert.deepStrictEqual([c.apiKey, c.apiBase, c.model], ["sk", "http://localhost:8080", "m"]);
  });

  for (const champ of [{ type: "password" }, { autocomplete: "username" },
    { autocomplete: "one-time-code" }, { autocomplete: "billing cc-number" },
    { name: "card_number" }, { id: "cardNumber" }, { id: "numero-carte" },
    { name: "cvv" }, { name: "iban" }]) {
    await test("champ exclu : " + JSON.stringify(champ),
      () => assert.strictEqual(exclu(champ), true));
  }
  for (const champ of [{}, { name: "titre" }, { id: "carte-de-voeux" },
    { name: "discard" }, { autocomplete: "address-line1" }]) {
    await test("champ corrigé : " + JSON.stringify(champ),
      () => assert.strictEqual(exclu(champ), false));
  }

  console.log("\n" + reussis + " test(s) réussi(s), " + echoues + " échec(s)\n");
  process.exit(echoues === 0 ? 0 : 1);
})();
