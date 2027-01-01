/*
 * test-rate-limit.js
 * Tests : Vérification des limites de débit (rate limiting).
 *
 * Auteur : O. Booklage
 * Date : août 2026
 * Licence : MIT
 */

const assert = require("assert");
const { charger, dateSimulee } = require("./aide-source");

/* Le message traduit est remplacé par le nom de la limite. */
const LIMITES = { "limites.rpmAtteinte": "rpm", "limites.rpdAtteinte": "rpd" };

/* L'objet Albert d'une page neuve. */
function createState(clock = () => Date.now()) {
  return charger(["sources-firefox/etat/albert-state.js",
    "sources-commun/verification/rolling-window.js",
    "sources-firefox/verification/albert-limites.js"],
  { Date: dateSimulee(clock), AlbertI18n: { t: (cle) => LIMITES[cle] } }).Albert;
}

const checkRateLimit = (state) => state.checkRateLimit();
const recordRequest = (state) => state.recordRequest();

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

console.log("Limites de débit :");

test("Pas de limites configurées : toujours OK", () => {
  const state = createState();
  assert.strictEqual(checkRateLimit(state), null);
});

test("Limites configurées, aucune requête : OK", () => {
  const state = createState();
  state.limits = { rpm: 10, rpd: 100 };
  assert.strictEqual(checkRateLimit(state), null);
});

test("rpm atteint : bloqué", () => {
  const state = createState();
  state.limits = { rpm: 3, rpd: 100 };
  for (let i = 0; i < 3; i++) recordRequest(state);
  assert.strictEqual(checkRateLimit(state), "rpm");
});

test("rpm non atteint : OK", () => {
  const state = createState();
  state.limits = { rpm: 10, rpd: 100 };
  for (let i = 0; i < 5; i++) recordRequest(state);
  assert.strictEqual(checkRateLimit(state), null);
});

test("rpd atteint : bloqué", () => {
  const state = createState();
  state.limits = { rpm: 1000, rpd: 5 };
  state.requestDayStart = new Date().setHours(0, 0, 0, 0);
  state.requestCountToday = 5;
  assert.strictEqual(checkRateLimit(state), "rpd");
});

test("rpd non atteint : OK", () => {
  const state = createState();
  state.limits = { rpm: 1000, rpd: 100 };
  state.requestDayStart = new Date().setHours(0, 0, 0, 0);
  state.requestCountToday = 50;
  assert.strictEqual(checkRateLimit(state), null);
});

test("Événements expirés (>60 s) : éjectés", () => {
  let now = 1000;
  const state = createState(() => now);
  state.limits = { rpm: 3, rpd: 100 };
  for (let i = 0; i < 3; i++) recordRequest(state);
  assert.strictEqual(checkRateLimit(state), "rpm");
  /* Avancer de 70 s : la fenêtre se vide, requêtes à nouveau possibles */
  now += 70000;
  assert.strictEqual(checkRateLimit(state), null);
});

test("Changement de jour : compteur réinitialisé", () => {
  const state = createState();
  state.limits = { rpm: 1000, rpd: 5 };
  state.requestDayStart = new Date().setHours(0, 0, 0, 0) - 86400000;
  state.requestCountToday = 100;
  assert.strictEqual(checkRateLimit(state), null);
  assert.strictEqual(state.requestCountToday, 0);
});

test("recordRequest incrémente la fenêtre et le compteur du jour", () => {
  const state = createState();
  recordRequest(state);
  recordRequest(state);
  assert.strictEqual(state.requestWindow.total(), 2);
  assert.strictEqual(state.requestCountToday, 2);
});

test("rpm vérifié avant rpd", () => {
  const state = createState();
  state.limits = { rpm: 2, rpd: 2 };
  state.requestDayStart = new Date().setHours(0, 0, 0, 0);
  recordRequest(state);
  recordRequest(state);
  assert.strictEqual(checkRateLimit(state), "rpm");
});

test("Calcul du temps d'attente quand rpm atteint", () => {
  let now = 1000;
  const state = createState(() => now);
  state.limits = { rpm: 2, rpd: 100 };
  recordRequest(state);
  now += 30000;
  recordRequest(state);
  assert.strictEqual(checkRateLimit(state), "rpm");
  /* L'événement le plus ancien date de t=1000, fenêtre 60 s :
     il sortira dans 30 s. */
  const wait = Math.ceil(state.requestWindow.secondsUntilNextSlot());
  assert.strictEqual(wait, 30);
});

console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
process.exit(failed > 0 ? 1 : 0);
