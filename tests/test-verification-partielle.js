/*
 * test-verification-partielle.js
 * Tests : Un seul paragraphe modifié, seul ce passage est renvoyé à l'API
 * (albert-check.js). Les corrections doivent rester sur leur mot, même
 * avec des lignes vides entre les paragraphes.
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

/* Modèle simulé : signale chaque mot finissant par "xx", bien placé. */
const signaler = (texte) => [...texte.matchAll(/\S+xx/g)].map((m) =>
  ({ word: m[0], offset: m.index, length: m[0].length, suggestions: ["ok"] }));

/* Un champ vérifié une première fois, puis modifié et revérifié. */
async function modifier(avant, apres) {
  const envois = [];
  const { Albert } = charger(["sources-firefox/etat/albert-state.js",
    "sources-commun/util/blancs.js",
    ...["utils", "offsets", "paragraphes"].map((n) => `sources-firefox/etat/albert-${n}.js`),
    "sources-commun/notification/panne.js",
    "sources-firefox/verification/albert-check.js"], {
    AbortController, setTimeout: () => 0, clearTimeout() {},
    browser: {
      runtime: { getURL: (u) => u, sendMessage: async ({ text }) => {
        envois.push(text);
        return { corrections: signaler(text) };
      } },
      storage: { onChanged: { addListener() {} }, local: { get: async () => ({}) } },
    },
  });
  Object.assign(Albert, { actif: true, loadLimits: async () => {},
    checkRateLimit: () => null, recordRequest() {}, renderCorrections() {} });

  const champ = { value: avant };
  await Albert.triggerCheck(champ);
  const etat = Albert.getOrCreateState(champ);
  /* Comme l'écouteur de frappe de albert-main.js. */
  etat.corrections = Albert.migrateCorrections(etat.corrections, avant, apres);
  champ.value = apres;
  await Albert.triggerCheck(champ);
  return { envois, mots: Array.from(etat.corrections, (c) =>
    apres.slice(c.offset, c.offset + c.length)) };
}

async function main() {
  console.log("Vérification d'un seul paragraphe :");

  await test("Paragraphes collés", async () => {
    const { mots } = await modifier("Un motxx ici.\nDeux mots.\nTrois finxx.",
      "Un motxx ici.\nDeux motsxx.\nTrois finxx.");
    assert.deepStrictEqual(mots, ["motxx", "motsxx", "finxx"]);
  });

  await test("Une ligne vide entre les paragraphes", async () => {
    const { mots } = await modifier("Un motxx ici.\n\nDeux mots.\n\nTrois finxx.",
      "Un motxx ici.\n\nDeux motsxx.\n\nTrois finxx.");
    assert.deepStrictEqual(mots, ["motxx", "motsxx", "finxx"]);
  });

  await test("Faute en début de paragraphe, après trois lignes vides", async () => {
    const { mots } = await modifier("Bonjour.\n\n\n\nDeux mots ici.\n\nFin.",
      "Bonjour.\n\n\n\nDeuxx mots ici.\n\nFin.");
    assert.deepStrictEqual(mots, ["Deuxx"]);
  });

  await test("Seul le passage modifié est envoyé", async () => {
    const { envois } = await modifier("Un.\n\nDeux.\n\nTrois.\n\nQuatre.\n\nCinq.",
      "Un.\n\nDeux.\n\nTrois.\n\nQuatre.\n\nCinqq.");
    assert.strictEqual(envois[1], "Quatre.\n\nCinqq.");
  });

  console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
