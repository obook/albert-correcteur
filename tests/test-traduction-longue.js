/*
 * test-traduction-longue.js
 * Tests : un texte long est traduit en entier ou refusé avec un message.
 *
 * Auteur : O. Booklage
 * Date : janvier 2027
 * Licence : MIT
 */
/* Firefox et Chromium coupaient la sélection à 2 000 caractères sans
 * prévenir : l'agent pouvait envoyer une traduction incomplète.
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");
const lire = (f) => fs.readFileSync(path.join(RACINE, f), "utf8");
const LONG = "Le demandeur transmet son dossier au service. ".repeat(200);

let reussis = 0;
let echoues = 0;

async function test(nom, fn) {
  try {
    await fn();
    console.log(`  ✓ ${nom}`);
    reussis++;
  } catch (e) {
    console.log(`  ✗ ${nom}`);
    console.log(`    ${e.message}`);
    echoues++;
  }
}

/* Texte reçu par la fenêtre de traduction pour une sélection donnée. */
function texteTransmis(selection) {
  let ecouteur;
  let recu;
  const contexte = vm.createContext({
    browser: { runtime: { onMessage: { addListener: (f) => { ecouteur = f; } } } },
    Albert: { log() {}, warn() {}, savedSelection: { text: selection },
      showTranslationPopup: (t) => { recu = t; } },
    location: { href: "" },
  });
  vm.runInContext("var window = globalThis; window.top = window;", contexte);
  vm.runInContext(lire("sources-firefox/popup-contenu/albert-popup-messages.js"), contexte);
  ecouteur({ type: "translateGetSelection" });
  return recu;
}

/* Résultat de translateText quand l'API répond avec ce choix. */
function traduire(choix) {
  const contexte = vm.createContext({
    console: { log() {}, info() {}, warn() {}, error() {} },
    AbortSignal, URL, Intl,
    browser: {
      i18n: { getUILanguage: () => "fr" },
      runtime: { getURL: (u) => u, onStartup: { addListener() {} },
        onInstalled: { addListener() {} } },
      storage: {
        local: { get: async () => ({ apiKey: "cle", model: "openweight-medium",
          apiBase: "https://albert.api.etalab.gouv.fr" }) },
        onChanged: { addListener() {} },
      },
    },
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ choices: [choix] }) }),
  });
  for (const f of ["util/i18n.js", "util/i18n/fr.js", "util/blancs.js", "util/model-aliases.js",
    ...["langue", "config", "fallback", "rate-limit"].map((n) => `service/service-${n}.js`),
    "verification/regles-locales.js", "service/service-api.js"]) {
    vm.runInContext(lire("sources-commun/" + f), contexte);
  }
  vm.runInContext(`buildTranslationPrompt = async () => "";`, contexte);
  return contexte.translateText(LONG, "en");
}

(async () => {
  console.log("Traduction d'un texte long :");

  await test("la sélection est transmise en entier", () => {
    assert.strictEqual(texteTransmis(LONG).length, LONG.length);
  });

  await test("réponse complète : la traduction est rendue", async () => {
    const r = await traduire({ finish_reason: "stop",
      message: { content: '{"translation": "The applicant."}' } });
    assert.strictEqual(r.translation, "The applicant.");
  });

  await test("réponse interrompue par la limite : message clair, pas de texte partiel", async () => {
    const r = await traduire({ finish_reason: "length",
      message: { content: '{"translation": "The appl' } });
    assert.strictEqual(r.translation, undefined);
    assert.strictEqual(r.error,
      "Texte trop long pour être traduit en une fois. Sélectionnez un passage plus court.");
  });

  console.log(`\n${reussis} passé(s), ${echoues} échoué(s)`);
  process.exit(echoues > 0 ? 1 : 0);
})();
