/*
 * test-detect-language.js
 * Tests : Détection automatique de la langue.
 *
 * Auteur : O. Booklage
 * Date : août 2026
 * Licence : MIT
 */

const assert = require("assert");
const { charger } = require("./aide-source");

const { detectLanguage } = charger(["sources-commun/service/service-langue.js"]);

/* -- Tests -- */

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (e) {
    console.log(`  ✗ ${name}`);
    console.log(`    ${e.message}`);
    failed++;
  }
}

console.log("Détection de langue :");

test("Français - phrase simple", () => {
  assert.strictEqual(detectLanguage("Bonjour, je suis content de vous revoir dans le jardin."), "fr");
});

test("Français - texte avec erreurs", () => {
  assert.strictEqual(detectLanguage("Bonnjour a tous ! Je suis contant de vous revoir."), "fr");
});

test("Français - texte court avec assez de marqueurs", () => {
  assert.strictEqual(detectLanguage("Les enfants sont dans la cour."), "fr");
});

test("Anglais - phrase simple", () => {
  assert.strictEqual(detectLanguage("The children are playing in the garden with their friends."), "en");
});

test("Anglais - texte avec erreurs", () => {
  assert.strictEqual(detectLanguage("I was very hapyy to see that the informations was correct."), "en");
});

test("Espagnol - phrase simple", () => {
  assert.strictEqual(detectLanguage("Los niños están en el parque con sus amigos."), "es");
});

test("Espagnol - texte avec erreurs", () => {
  assert.strictEqual(detectLanguage("Ayer yo fue al mercado y compré mucho frutas para la familia."), "es");
});

test("Allemand - phrase simple", () => {
  assert.strictEqual(detectLanguage("Die Kinder sind in der Schule und sie lernen viel."), "de");
});

test("Allemand - texte avec erreurs", () => {
  assert.strictEqual(detectLanguage("Ich habe gestern ein sehr gutes Buch gelest und das war toll."), "de");
});

test("Texte trop court - fallback français", () => {
  assert.strictEqual(detectLanguage("Hello world"), "fr");
});

test("Texte vide - fallback français", () => {
  assert.strictEqual(detectLanguage(""), "fr");
});

test("Un seul mot - fallback français", () => {
  assert.strictEqual(detectLanguage("Bonjour"), "fr");
});

test("Ponctuation ignorée", () => {
  assert.strictEqual(detectLanguage("Les enfants, dans la cour, sont contents!"), "fr");
});

test("Majuscules ignorées", () => {
  assert.strictEqual(detectLanguage("THE CHILDREN ARE PLAYING IN THE GARDEN."), "en");
});

test("Mélange - majorité française", () => {
  assert.strictEqual(detectLanguage("Le projet est dans le repository et les tests sont OK."), "fr");
});

test("Mélange - majorité anglaise", () => {
  assert.strictEqual(detectLanguage("The project is in the repository and the tests are OK."), "en");
});

console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
process.exit(failed > 0 ? 1 : 0);
