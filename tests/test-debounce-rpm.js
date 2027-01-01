/*
 * test-debounce-rpm.js
 * Tests unitaires.
 *
 * Auteur : O. Booklage
 * Date : août 2026
 * Licence : MIT
 */
/* Tests --- Calcul du debounce adaptatif depuis le rpm du compte. */

const assert = require("assert");
const { charger } = require("./aide-source");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  \u2713 ${name}`);
    passed++;
  } catch (e) {
    console.log(`  \u2717 ${name}`);
    console.log(`    ${e.message}`);
    failed++;
  }
}

/* L'objet Albert d'une page neuve. */
const createAlbert = () => charger(["sources-firefox/etat/albert-state.js",
  "sources-commun/verification/rolling-window.js",
  "sources-firefox/verification/albert-limites.js"]).Albert;

console.log("Calcul du debounce adaptatif (updateDebounceFromRpm) :");

/* --- Sans limites --- */

test("Pas de limites : valeurs par défaut inchangées", () => {
  const A = createAlbert();
  A.updateDebounceFromRpm();
  assert.strictEqual(A.DEBOUNCE_MS, 3000);
  assert.strictEqual(A.MAX_DEBOUNCE_MS, 10000);
});

test("Limites sans rpm : valeurs par défaut inchangées", () => {
  const A = createAlbert();
  A.limits = { rpd: 1000 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.DEBOUNCE_MS, 3000);
});

/* --- rpm 10 (compte limité) --- */

test("rpm 10 : debounce plafonné à 4000ms", () => {
  const A = createAlbert();
  A.limits = { rpm: 10 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.DEBOUNCE_MS, 4000);
});

test("rpm 10 : max debounce = 3x debounce", () => {
  const A = createAlbert();
  A.limits = { rpm: 10 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.MAX_DEBOUNCE_MS, A.DEBOUNCE_MS * 3);
});

test("rpm 10 : throttle debounce >= 6000ms", () => {
  const A = createAlbert();
  A.limits = { rpm: 10 };
  A.updateDebounceFromRpm();
  assert.ok(A.THROTTLE_DEBOUNCE_MS >= 6000);
});

/* --- rpm 30 --- */

test("rpm 30 : debounce plafonné à 4000ms", () => {
  const A = createAlbert();
  A.limits = { rpm: 30 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.DEBOUNCE_MS, 4000);
});

/* --- rpm 60 --- */

test("rpm 60 : debounce = 2500ms", () => {
  const A = createAlbert();
  A.limits = { rpm: 60 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.DEBOUNCE_MS, 2500);
});

test("rpm 60 : max debounce = 7500ms", () => {
  const A = createAlbert();
  A.limits = { rpm: 60 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.MAX_DEBOUNCE_MS, 7500);
});

/* --- rpm 100+ (compte premium) --- */

test("rpm 100 : debounce plafonné à 1500ms", () => {
  const A = createAlbert();
  A.limits = { rpm: 100 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.DEBOUNCE_MS, 1500);
});

test("rpm 100 : max debounce plancher à 4500ms", () => {
  const A = createAlbert();
  A.limits = { rpm: 100 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.MAX_DEBOUNCE_MS, 4500);
});

test("rpm 200 : debounce toujours 1500ms (plancher)", () => {
  const A = createAlbert();
  A.limits = { rpm: 200 };
  A.updateDebounceFromRpm();
  assert.strictEqual(A.DEBOUNCE_MS, 1500);
});

/* --- Throttle --- */

test("rpm 100 : throttle debounce >= 2x debounce", () => {
  const A = createAlbert();
  A.limits = { rpm: 100 };
  A.updateDebounceFromRpm();
  assert.ok(A.THROTTLE_DEBOUNCE_MS >= A.DEBOUNCE_MS * 2);
});

test("rpm 100 : throttle max debounce >= 15000ms", () => {
  const A = createAlbert();
  A.limits = { rpm: 100 };
  A.updateDebounceFromRpm();
  assert.ok(A.THROTTLE_MAX_DEBOUNCE_MS >= 15000);
});

console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
process.exit(failed > 0 ? 1 : 0);
