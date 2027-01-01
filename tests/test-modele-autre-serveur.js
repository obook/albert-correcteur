/*
 * test-modele-autre-serveur.js
 * Tests : Nom du modèle envoyé à l'API, selon le serveur
 * (service-config.js). Un autre serveur qu'Albert ne connaît pas ses alias.
 *
 * Auteur : O. Booklage
 * Date : janvier 2027
 * Licence : MIT
 */

"use strict";

const assert = require("assert");
const { charger } = require("./aide-source");

let passed = 0;
let failed = 0;

async function verifier(intitule, config, attendu) {
  const ecouteur = { addListener() {} };
  const { loadConfig } = charger(["sources-commun/util/model-aliases.js",
    "sources-commun/service/service-langue.js",
    "sources-commun/service/service-config.js"], {
    URL, AlbertLog: { warn() {} },
    browser: { runtime: { onStartup: ecouteur, onInstalled: ecouteur },
      storage: { local: { get: async () => config }, onChanged: ecouteur } },
  });
  try {
    assert.strictEqual((await loadConfig()).model, attendu);
    console.log(`  ✓ ${intitule}`);
    passed++;
  } catch (e) {
    console.log(`  ✗ ${intitule}`);
    console.log(`    ${e.message}`);
    failed++;
  }
}

const GPT = "openai/gpt-oss-120b";

async function main() {
  console.log("Nom du modèle envoyé :");
  await verifier("Albert, sans URL enregistrée : l'alias", { model: GPT },
    "openweight-large");
  await verifier("Albert, URL avec barre finale : l'alias",
    { model: GPT, apiBase: "https://albert.api.etalab.gouv.fr/" }, "openweight-large");
  await verifier("Autre serveur : le nom choisi, tel quel",
    { model: GPT, apiBase: "http://localhost:11434" }, GPT);
  await verifier("llm-proxy, avec un alias d'Albert : l'alias",
    { model: "openweight-medium", apiBase: "http://127.0.0.1:8080" }, "openweight-medium");
  await verifier("Aucun modèle : vide", { apiBase: "http://localhost:11434" }, "");

  console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
