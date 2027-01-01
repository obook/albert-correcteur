/*
 * test-traduction-ordre.js
 * Tests : Deux traductions demandées de suite, réponses dans le désordre
 * (popup-traduction.js).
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

/* Une popup de traduction. demandes : de quoi répondre, par langue. */
function ouvrir() {
  const element = () => ({ textContent: "", style: {}, setAttribute() {},
    closest: () => ({ isConnected: false }) });
  const p = { demandes: {}, toasts: [], comptes: 0, elements: {
    resultat: element(), copie: element(), chargement: element(), direction: element() } };
  const { Albert } = charger(["sources-commun/popup-contenu/popup-traduction.js"], {
    Albert: { nomLangue: (code) => code, showToast: (m) => p.toasts.push(m),
      toastPanne: (m) => p.toasts.push(m), compterUsage: () => { p.comptes++; } },
    AlbertI18n: { t: (cle) => cle },
    browser: {
      storage: { local: { set: async () => {}, get: async () => ({}) },
        onChanged: { addListener() {} } },
      runtime: { sendMessage: ({ targetLang }) => new Promise((repondre) => {
        p.demandes[targetLang] = repondre;
      }) },
    },
  });
  p.traduire = (langue) => { Albert.doTranslate("Bonjour", langue, p.elements); };
  p.repondre = async (langue, reponse) => {
    p.demandes[langue](reponse);
    await new Promise((r) => setImmediate(r));
  };
  return p;
}

async function main() {
  console.log("Ordre des traductions :");

  await test("La réponse la plus lente ne remplace pas la bonne", async () => {
    const p = ouvrir();
    p.traduire("en");
    p.traduire("es");
    await p.repondre("es", { translation: "Hola", langSource: "fr" });
    await p.repondre("en", { translation: "Hello", langSource: "fr" });
    assert.strictEqual(p.elements.resultat.textContent, "Hola");
    assert.strictEqual(p.elements.direction.textContent, "fr → es");
    assert.strictEqual(p.comptes, 1, "une seule traduction comptée");
  });

  await test("L'ancienne réponse n'efface pas \"Traduction en cours\"", async () => {
    const p = ouvrir();
    p.traduire("en");
    p.traduire("es");
    await p.repondre("en", { translation: "Hello", langSource: "fr" });
    assert.strictEqual(p.elements.resultat.textContent, "");
    assert.strictEqual(p.elements.chargement.textContent, "traduction.enCours");
  });

  await test("L'erreur d'une demande remplacée n'est pas affichée", async () => {
    const p = ouvrir();
    p.traduire("en");
    p.traduire("es");
    await p.repondre("en", { error: "Limite atteinte." });
    assert.deepStrictEqual(p.toasts, []);
  });

  await test("Une seule demande : affichée", async () => {
    const p = ouvrir();
    p.traduire("en");
    await p.repondre("en", { translation: "Hello", langSource: "fr" });
    assert.strictEqual(p.elements.resultat.textContent, "Hello");
    assert.strictEqual(p.elements.chargement.textContent, "");
  });

  console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
