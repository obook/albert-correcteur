/*
 * test-filter-ignored.js
 * Tests : Mots ignorés (dictionnaire personnel), filtrage et partage
 * entre onglets (albert-utils.js, albert-offsets.js).
 *
 * Auteur : O. Booklage
 * Date : août 2026
 * Licence : MIT
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (e) {
    console.log(`  ✗ ${name}`);
    console.log(`    ${e.message}`);
    failed++;
  }
}

const copie = (v) => JSON.parse(JSON.stringify(v));

/* Stockage commun aux onglets : chaque écriture les prévient tous. */
function creerStockage(mots = []) {
  const ecouteurs = [];
  const stockage = {
    mots,
    onChanged: { addListener: (f) => ecouteurs.push(f) },
    local: {
      get: async () => copie({ ignoredWords: stockage.mots }),
      set: async ({ ignoredWords }) => {
        stockage.mots = copie(ignoredWords);
        ecouteurs.forEach((f) => f({ ignoredWords: { newValue: copie(ignoredWords) } }));
      },
    },
  };
  return stockage;
}

/* Un onglet, avec le code de l'extension. rendus : champs redessinés. */
async function ouvrirOnglet(storage = creerStockage()) {
  const rendus = [];
  const Albert = { fieldStates: new WeakMap(), trackedFields: new Set(),
    ignoredWords: new Set(), renderCorrections: (el) => rendus.push(el) };
  const contexte = vm.createContext({ Albert, browser: { storage } });
  for (const f of ["albert-utils.js", "albert-offsets.js"]) {
    vm.runInContext(fs.readFileSync(
      path.join(__dirname, "..", "sources-firefox", "etat", f), "utf8"), contexte);
  }
  /* Laisse finir la lecture du dictionnaire au démarrage. */
  await new Promise((r) => setImmediate(r));
  return { Albert, rendus };
}

/* Mots encore signalés dans le texte, une fois les mots ignorés retirés. */
async function filtrer(texte, signales, ignores) {
  const { Albert } = await ouvrirOnglet(creerStockage(ignores));
  const corrections = signales.map((mot) =>
    ({ offset: texte.indexOf(mot), length: mot.length }));
  return Albert.filterIgnoredCorrections(corrections, texte)
    .map((c) => texte.slice(c.offset, c.offset + c.length));
}

async function main() {
  console.log("Filtrage des mots ignorés :");

  await test("Aucun mot ignoré : tout passe", async () => {
    assert.deepStrictEqual(await filtrer("Bonnjour a tous", ["Bonnjour", "a"], []),
      ["Bonnjour", "a"]);
  });

  await test("Un mot ignoré : filtré", async () => {
    assert.deepStrictEqual(
      await filtrer("Bonnjour a tous", ["Bonnjour", "a"], ["bonnjour"]), ["a"]);
  });

  await test("Tous les mots ignorés : liste vide", async () => {
    assert.deepStrictEqual(
      await filtrer("Bonnjour a", ["Bonnjour", "a"], ["bonnjour", "a"]), []);
  });

  await test("Mot en majuscules : filtré aussi", async () => {
    assert.deepStrictEqual(
      await filtrer("BONNJOUR a tous", ["BONNJOUR"], ["bonnjour"]), []);
  });

  await test("Mot absent du dictionnaire : conservé", async () => {
    assert.deepStrictEqual(
      await filtrer("Bonnjour a tous", ["Bonnjour"], ["xyz"]), ["Bonnjour"]);
  });

  await test("Aucune correction : résultat vide", async () => {
    assert.deepStrictEqual(await filtrer("texte", [], ["mot"]), []);
  });

  console.log("Partage entre onglets :");

  await test("Un mot ignoré dans un onglet l'est dans l'autre", async () => {
    const stockage = creerStockage();
    const [un, deux] = [await ouvrirOnglet(stockage), await ouvrirOnglet(stockage)];
    await un.Albert.ignoreWord("Chorus");
    assert.ok(deux.Albert.ignoredWords.has("chorus"));
  });

  await test("Deux onglets ajoutent un mot : aucun n'est perdu", async () => {
    const stockage = creerStockage();
    const [un, deux] = [await ouvrirOnglet(stockage), await ouvrirOnglet(stockage)];
    await un.Albert.ignoreWord("Chorus");
    await deux.Albert.ignoreWord("Tchap");
    assert.deepStrictEqual(stockage.mots, ["chorus", "tchap"]);
  });

  await test("Un mot retiré dans les réglages ne revient pas", async () => {
    const stockage = creerStockage(["chorus"]);
    const { Albert } = await ouvrirOnglet(stockage);
    await stockage.local.set({ ignoredWords: [] });
    await Albert.ignoreWord("Tchap");
    assert.deepStrictEqual(stockage.mots, ["tchap"]);
  });

  await test("Le soulignement disparaît dans l'autre onglet", async () => {
    const stockage = creerStockage();
    const [un, deux] = [await ouvrirOnglet(stockage), await ouvrirOnglet(stockage)];
    const [avec, sans] = [{ value: "Voir Chorus." }, { value: "Un mott." }];
    deux.Albert.trackedFields.add(avec).add(sans);
    deux.Albert.getOrCreateState(avec).corrections = [{ offset: 5, length: 6 }];
    deux.Albert.getOrCreateState(sans).corrections = [{ offset: 3, length: 4 }];
    await un.Albert.ignoreWord("Chorus");
    assert.strictEqual(deux.Albert.getOrCreateState(avec).corrections.length, 0);
    assert.strictEqual(deux.Albert.getOrCreateState(sans).corrections.length, 1);
    assert.deepStrictEqual(deux.rendus, [avec], "seul le champ concerné est redessiné");
  });

  console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
