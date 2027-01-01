/*
 * test-compose-envois.js
 * Tests : Envois automatiques de Thunderbird (compose-debounce.js et
 * compose-check.js), avec une horloge simulée.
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

const COMPOSE = path.join(__dirname, "..", "sources-thunderbird", "compose");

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

/* Une fenêtre de rédaction. envois : textes soumis, avec de quoi y
   répondre. rendus : corrections affichées. */
function ouvrir() {
  const f = { texte: "", envois: [], rendus: [], badge: null };
  let heure = 0;
  let numero = 0;
  const minuteries = new Map();

  const Albert = {
    actif: true, panne: null, lastError: null, horsCitation: null,
    DEBOUNCE_SHORT: 1500, DEBOUNCE_MAX: 4000, BADGE_MIN_LENGTH: 10,
    composeState: { corrections: [], checkedText: null },
    getBodyText: () => f.texte,
    checkRateLimit: () => true, recordRequest() {}, surveillerSilence: () => 0,
    badgeState: null,
    setBadgeState: (etat) => { f.badge = Albert.badgeState = etat; },
    clearUnderlines() {}, titrerBadge() {}, showToast() {}, finirPanne() {},
    filterIgnoredCorrections: (c) => c,
    renderCorrections: (c) => {
      f.rendus.push(c);
      Albert.composeState.corrections = c;
      Albert.setBadgeState(c.length ? "has-errors" : "ok");
    },
    log() {}, warn() {}, error() {},
  };
  const contexte = vm.createContext({
    Albert, AbortController, AlbertI18n: { t: (cle) => cle },
    setTimeout: (fn, ms) => { minuteries.set(++numero, [heure + ms, fn]); return numero; },
    clearTimeout: (id) => minuteries.delete(id),
    browser: { runtime: { sendMessage: ({ text }) => new Promise((repondre) => {
      f.envois.push({ text, repondre });
    }) } },
  });
  for (const nom of ["compose-debounce.js", "compose-check.js"]) {
    vm.runInContext(fs.readFileSync(path.join(COMPOSE, nom), "utf8"), contexte);
  }

  /* Comme l'écouteur "input" de compose-main.js. */
  f.saisir = (texte) => {
    f.texte = texte;
    Albert.setBadgeState(null);
    Albert.scheduleCheck();
  };
  f.attendre = (ms) => {
    const fin = heure + ms;
    for (;;) {
      const [id, prochaine] = [...minuteries].sort((a, b) => a[1][0] - b[1][0])[0] || [];
      if (!id || prochaine[0] > fin) break;
      minuteries.delete(id);
      heure = prochaine[0];
      prochaine[1]();
    }
    heure = fin;
  };
  f.repondre = async (n, reponse) => {
    f.envois[n].repondre(reponse);
    await new Promise((r) => setImmediate(r));
  };
  f.textes = () => f.envois.map((e) => e.text);
  return Object.assign(f, { Albert });
}

const CORRECTION = [{ word: "faute", offset: 0, length: 5 }];
const QUOTA = { error: "Limite atteinte.", retryAfter: 30 };

async function main() {
  console.log("Envois automatiques de Thunderbird :");

  await test("Réponse lente : le même texte n'est envoyé qu'une fois", () => {
    const f = ouvrir();
    f.saisir("Un premier texte.");
    f.attendre(20000);
    assert.deepStrictEqual(f.textes(), ["Un premier texte."]);
  });

  await test("Frappe continue : un envoi quand même", () => {
    const f = ouvrir();
    for (let i = 0; i < 5; i++) {
      f.saisir("Un texte en cours" + ".".repeat(i));
      f.attendre(1000);
    }
    assert.strictEqual(f.envois.length, 1);
  });

  await test("Texte tapé pendant l'attente : vérifié à son tour", async () => {
    const f = ouvrir();
    f.saisir("Un premier texte.");
    f.attendre(1500);
    f.saisir("Un premier texte. Une suite.");
    await f.repondre(0, { corrections: CORRECTION });
    assert.deepStrictEqual(f.rendus, [], "réponse périmée affichée");
    f.attendre(1500);
    assert.deepStrictEqual(f.textes(),
      ["Un premier texte.", "Un premier texte. Une suite."]);
    await f.repondre(1, { corrections: CORRECTION });
    assert.strictEqual(f.rendus.length, 1);
  });

  await test("Texte changé sans frappe : vérifié, badge débloqué", async () => {
    const f = ouvrir();
    f.saisir("Un premier texte.");
    f.attendre(1500);
    f.texte = "Un premier texte. Signature.";
    await f.repondre(0, { corrections: [] });
    f.attendre(1500);
    await f.repondre(1, { corrections: [] });
    assert.deepStrictEqual([f.envois.length, f.badge], [2, "ok"]);
  });

  await test("Texte effacé : l'envoi prévu est annulé", () => {
    const f = ouvrir();
    f.saisir("Un premier texte.");
    f.saisir("Un");
    f.attendre(20000);
    assert.deepStrictEqual(f.textes(), []);
  });

  await test("Espace tapé puis effacé : les soulignements reviennent, sans envoi", async () => {
    const f = ouvrir();
    f.saisir("Un premier texte.");
    f.attendre(1500);
    await f.repondre(0, { corrections: CORRECTION });
    f.saisir("Un premier texte. ");
    f.saisir("Un premier texte.");
    f.attendre(5000);
    assert.deepStrictEqual([f.envois.length, f.rendus.length, f.badge],
      [1, 2, "has-errors"]);
    assert.strictEqual(f.rendus[1], f.rendus[0]);
  });

  await test("Quota atteint : aucun envoi avant la fin du délai", async () => {
    const f = ouvrir();
    f.saisir("Un premier texte.");
    f.attendre(1500);
    await f.repondre(0, QUOTA);
    f.saisir("Un deuxième texte.");
    f.attendre(20000);
    assert.deepStrictEqual([f.envois.length, f.badge], [1, "error"]);
    /* Le délai passé, le texte en attente part sans nouvelle frappe. */
    f.attendre(12000);
    assert.deepStrictEqual(f.textes(), ["Un premier texte.", "Un deuxième texte."]);
  });

  await test("Quota atteint : un clic sur le badge envoie quand même", async () => {
    const f = ouvrir();
    f.saisir("Un premier texte.");
    f.attendre(1500);
    await f.repondre(0, QUOTA);
    f.Albert.requestCheck(f.texte, true);
    assert.strictEqual(f.envois.length, 2);
    /* Une réussite lève la pause. */
    await f.repondre(1, { corrections: [] });
    f.saisir("Un deuxième texte.");
    f.attendre(1500);
    assert.strictEqual(f.envois.length, 3);
  });

  console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
