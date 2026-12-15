/*
 * test-modele-disparu.js
 * Tests : choix du modèle qui remplace un modèle enregistré qu'Albert
 * ne propose plus (retiré ou renommé sous son id canonique).
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

const assert = require("assert");
const {
  modeleDeRemplacement, MODELE_CONSEILLE,
} = require("../sources-commun/util/model-aliases.js");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  OK  ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ÉCHEC  ${name}\n        ${err.message}`);
    failed++;
  }
}

/* Réponse de /v1/models telle qu'Albert la sert. */
const ALBERT = [
  { id: "openai/gpt-oss-120b", aliases: ["openweight-large"] },
  { id: "mistralai/Mistral-Small-3.2-24B-Instruct-2506", aliases: ["openweight-medium"] },
  { id: "mistralai/Ministral-3-8B-Instruct-2512", aliases: ["openweight-small"] },
];

console.log("\n=== Modèle enregistré disparu ===\n");

test("le modèle conseillé est openweight-medium", () => {
  assert.strictEqual(MODELE_CONSEILLE, "openweight-medium");
});

test("modèle retiré d'Albert : remplacé par le modèle conseillé", () => {
  assert.strictEqual(
    modeleDeRemplacement("AgentPublic/albert-large", ALBERT), "openweight-medium"
  );
});

test("alias présent : rien à remplacer", () => {
  assert.strictEqual(modeleDeRemplacement("openweight-large", ALBERT), null);
});

test("id canonique présent, toute casse : rien à remplacer", () => {
  assert.strictEqual(
    modeleDeRemplacement("mistralai/ministral-3-8b-instruct-2512", ALBERT), null
  );
});

test("aucun modèle enregistré : rien à remplacer", () => {
  assert.strictEqual(modeleDeRemplacement("", ALBERT), null);
});

test("modèle conseillé absent (proxy local) : on ne touche à rien", () => {
  const proxy = [{ id: "llama3.2" }, { id: "mistral" }];
  assert.strictEqual(modeleDeRemplacement("qwen2.5", proxy), null);
});

test("liste vide ou illisible : on ne touche à rien", () => {
  assert.strictEqual(modeleDeRemplacement("openweight-large", []), null);
  assert.strictEqual(modeleDeRemplacement("openweight-large", undefined), null);
});

console.log(`\n${passed} réussi(s), ${failed} échoué(s)\n`);
process.exit(failed > 0 ? 1 : 0);
