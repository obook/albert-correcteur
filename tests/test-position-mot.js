/*
 * test-position-mot.js
 * Tests : Mot visé par une correction (script de fond et Thunderbird).
 *
 * Le code testé est celui de l'extension, pas une copie.
 *
 * Auteur : O. Booklage
 * Date : janvier 2027
 * Licence : MIT
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");

let passed = 0;
let failed = 0;

async function test(nom, fn) {
  try {
    await fn();
    console.log(`  ✓ ${nom}`);
    passed++;
  } catch (e) {
    console.log(`  ✗ ${nom}`);
    console.log(`    ${e.message}`);
    failed++;
  }
}

function charger(contexte, fichiers) {
  vm.createContext(contexte);
  for (const f of fichiers) {
    vm.runInContext(fs.readFileSync(path.join(RACINE, f), "utf8"), contexte);
  }
  return contexte;
}

/* --- Thunderbird --- */

const Albert = {};
charger({ Albert, self: { Albert } }, ["sources-commun/util/blancs.js",
  "sources-thunderbird/compose/compose-utils.js"]);
const trouver = (texte, mot, offset) => Albert.findRealOffset(texte, mot, offset);

/* --- Script de fond, avec une réponse simulée du modèle --- */

async function corriger(texte, correction) {
  const contenu = JSON.stringify({ corrections: [correction] });
  const contexte = charger({
    console: { log() {}, info() {}, warn() {}, error() {} },
    AbortSignal, URL, Intl,
    browser: {
      i18n: { getUILanguage: () => "fr" },
      runtime: { getURL: (u) => u, onStartup: { addListener() {} },
        onInstalled: { addListener() {} } },
      storage: {
        local: { get: async () => ({ apiKey: "cle", model: "openweight-medium" }) },
        onChanged: { addListener() {} },
      },
    },
    fetch: async () => ({ ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ choices: [{ message: { content: contenu } }] }) }),
  }, ["sources-commun/util/i18n.js", "sources-commun/util/i18n/fr.js",
    "sources-commun/util/blancs.js", "sources-commun/util/model-aliases.js",
    ...["langue", "config", "fallback", "rate-limit"]
      .map((n) => `sources-commun/service/service-${n}.js`),
    "sources-commun/verification/regles-locales.js",
    "sources-commun/service/service-api.js"]);
  vm.runInContext("buildPrompt = async () => \"\";", contexte);
  const { corrections } = await contexte.checkText(texte, "correction", "fr");
  return Array.from(corrections, (c) => [c.word, c.offset, c.length]);
}

async function main() {
  console.log("Mot visé par une correction :");

  await test("Thunderbird : \"a\" ne vise pas le \"a\" de \"vais\"", () => {
    assert.strictEqual(trouver("Je vais a Paris", "a", 8), 8);
  });

  await test("Thunderbird : mot répété, l'occurrence signalée", () => {
    assert.strictEqual(trouver("la la la la", "la", 6), 6);
  });

  await test("Thunderbird : position approchée, l'occurrence la plus proche", () => {
    assert.strictEqual(trouver("faute ici et une faute là-bas", "faute", 19), 17);
  });

  await test("Thunderbird : position approchée, un mot entier d'abord", () => {
    assert.strictEqual(trouver("Je vais a Paris", "a", 5), 8);
  });

  await test("Thunderbird : lettres accentuées comprises dans le mot", () => {
    assert.strictEqual(trouver("Thérésa dit que sa va", "sa", 6), 16);
  });

  await test("Thunderbird : mot absent", () => {
    assert.strictEqual(trouver("Je vais à Paris", "Lyon", 3), -1);
  });

  await test("Thunderbird : fragment de mot, à défaut de mot entier", () => {
    assert.strictEqual(trouver("les chevals", "als", 8), 8);
  });

  await test("Thunderbird : espace insécable du message", () => {
    assert.strictEqual(trouver("Il vient\u00a0: a midi", "vient :", 3), 3);
  });

  await test("Script de fond : position approchée, un mot entier d'abord", async () => {
    assert.deepStrictEqual(await corriger("Je vais a Paris demain matin.",
      { word: "a", offset: 6, length: 1, suggestions: ["à"], type: "grammar" }),
    [["a", 8, 1]]);
  });

  console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
