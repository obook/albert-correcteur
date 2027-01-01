/*
 * test-consignes.js
 * Tests : Consigne (prompt) envoyée avec chaque demande, selon le modèle
 * qui répond et la langue reconnue (service-api.js, service-prompts.js).
 *
 * Auteur : O. Booklage
 * Date : janvier 2027
 * Licence : MIT
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { charger } = require("./aide-source");

const PROMPTS = path.join(__dirname, "..", "sources-commun", "prompts");
const lirePrompt = (nom) => fs.readFileSync(path.join(PROMPTS, nom + ".txt"), "utf8");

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

/* Script de fond. statuts : réponses successives de l'API, puis 200.
   envois : demandes reçues par l'API. */
function demarrer(model, statuts = []) {
  const envois = [];
  const ecouteur = { addListener() {} };
  const contexte = charger(["util/i18n.js", "util/i18n/fr.js", "util/blancs.js",
    "util/model-aliases.js", "util/personas.js",
    ...["langue", "prompts", "config", "fallback", "rate-limit"]
      .map((n) => `service/service-${n}.js`),
    "verification/regles-locales.js", "service/service-api.js"]
    .map((f) => "sources-commun/" + f), {
    URL, Intl, AbortSignal,
    browser: {
      i18n: { getUILanguage: () => "fr" },
      runtime: { getURL: (u) => u, onStartup: ecouteur, onInstalled: ecouteur },
      storage: { local: { get: async () => ({ apiKey: "cle", model }) },
        onChanged: ecouteur },
    },
    fetch: async (url, options) => {
      if (url.startsWith("prompts/")) {
        return { ok: true, text: async () => lirePrompt(path.basename(url, ".txt")) };
      }
      const { model: modele, messages } = JSON.parse(options.body);
      envois.push({ modele, consigne: messages[0].content });
      const status = statuts.shift() || 200;
      return { ok: status === 200, status, headers: { get: () => null },
        text: async () => "{}",
        json: async () => ({ choices: [{ message: {
          content: '{"corrections": [], "translation": "Traduit."}' } }] }) };
    },
  });
  return { envois, corriger: (t) => contexte.checkText(t, "correction"),
    traduire: (t, langue) => contexte.translateText(t, langue) };
}

const consigneDe = (nom) => lirePrompt(nom).replace(/\{\{LANG\}\}/g, "français");
const TEXTE = "Voici le texte que nous avons pour vous.";

async function main() {
  console.log("Consigne selon le modèle :");

  await test("Le grand modèle reçoit la consigne courte", async () => {
    const { envois, corriger } = demarrer("openweight-large");
    await corriger(TEXTE);
    assert.strictEqual(envois[0].modele, "openweight-large");
    assert.ok(envois[0].consigne === consigneDe("correction-large"));
  });

  await test("Le modèle de secours reçoit la sienne, pas celle du grand", async () => {
    const { envois, corriger } = demarrer("openweight-large", [429, 429]);
    for (let i = 0; i < 3; i++) await corriger(TEXTE);
    assert.strictEqual(envois[2].modele, "openweight-medium");
    assert.ok(envois[2].consigne === consigneDe("correction"), "consigne du grand modèle");
  });

  console.log("Traduction d'un texte court :");

  await test("Langue incertaine : traduite, sans annoncer le français", async () => {
    const { envois, traduire } = demarrer("openweight-medium");
    const r = await traduire("Reunión de equipo en la sala", "fr");
    assert.strictEqual(r.translation, "Traduit.");
    assert.ok(envois[0].consigne.includes("Langue source détectée : inconnue."));
  });

  await test("Langue reconnue : annoncée au modèle", async () => {
    const { envois, traduire } = demarrer("openweight-medium");
    await traduire("The meeting is in the room.", "fr");
    assert.ok(envois[0].consigne.includes("Langue source détectée : anglais."));
  });

  await test("Texte déjà dans la langue demandée : rendu sans appel", async () => {
    const { envois, traduire } = demarrer("openweight-medium");
    const r = await traduire(TEXTE, "fr");
    assert.deepStrictEqual([r.translation, envois.length], [TEXTE, 0]);
  });

  console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
