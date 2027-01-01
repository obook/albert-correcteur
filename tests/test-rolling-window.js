/*
 * test-rolling-window.js
 * Tests : Compteur d'événements sur fenêtre glissante.
 *
 * Auteur : O. Booklage
 * Date : août 2026
 * Licence : MIT
 */

const assert = require("assert");
const { charger, dateSimulee } = require("./aide-source");

/* La classe de l'extension, avec une heure choisie par le test. */
function creerFenetre(windowMs, horloge) {
  const { Albert } = charger(["sources-commun/verification/rolling-window.js"],
    { Albert: {}, Date: dateSimulee(horloge) });
  return new Albert.RollingWindow(windowMs);
}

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

console.log("Fenêtre glissante :");

test("Fenêtre vide : total = 0", () => {
  let now = 1000;
  const win = creerFenetre(60000, () => now);
  assert.strictEqual(win.total(), 0);
});

test("Fenêtre vide : pas d'attente", () => {
  let now = 1000;
  const win = creerFenetre(60000, () => now);
  assert.strictEqual(win.secondsUntilNextSlot(), 0);
});

test("add() incrémente le total", () => {
  let now = 1000;
  const win = creerFenetre(60000, () => now);
  win.add();
  win.add();
  win.add();
  assert.strictEqual(win.total(), 3);
});

test("add(N) cumule la quantité", () => {
  let now = 1000;
  const win = creerFenetre(60000, () => now);
  win.add(150);
  win.add(50);
  assert.strictEqual(win.total(), 200);
});

test("Événements antérieurs à la fenêtre éliminés", () => {
  let now = 1000;
  const win = creerFenetre(60000, () => now);
  win.add();
  win.add();
  /* Avancer de 70 s : les deux événements doivent être éjectés */
  now += 70000;
  assert.strictEqual(win.total(), 0);
});

test("Événements à la frontière conservés", () => {
  let now = 1000;
  const win = creerFenetre(60000, () => now);
  win.add();
  /* Avancer de 59 s : l'événement reste dans la fenêtre */
  now += 59000;
  assert.strictEqual(win.total(), 1);
});

test("secondsUntilNextSlot : compte à rebours décroissant", () => {
  let now = 0;
  const win = creerFenetre(60000, () => now);
  win.add();
  /* Au moment de l'ajout : 60 s avant que le slot se libère */
  assert.strictEqual(win.secondsUntilNextSlot(), 60);
  now += 30000;
  assert.strictEqual(win.secondsUntilNextSlot(), 30);
  now += 25000;
  assert.strictEqual(win.secondsUntilNextSlot(), 5);
});

test("secondsUntilNextSlot : 0 quand la fenêtre est dépassée", () => {
  let now = 0;
  const win = creerFenetre(60000, () => now);
  win.add();
  now += 60000;
  assert.strictEqual(win.secondsUntilNextSlot(), 0);
});

test("secondsUntilNextSlot pointe vers l'événement le plus ancien", () => {
  let now = 0;
  const win = creerFenetre(60000, () => now);
  win.add();
  now += 10000;
  win.add();
  now += 10000;
  /* Le plus ancien date de t=0, dans 40 s il sort */
  assert.strictEqual(win.secondsUntilNextSlot(), 40);
});

test("reset() vide la fenêtre", () => {
  let now = 0;
  const win = creerFenetre(60000, () => now);
  win.add();
  win.add();
  win.reset();
  assert.strictEqual(win.total(), 0);
  assert.strictEqual(win.secondsUntilNextSlot(), 0);
});

test("Fenêtre personnalisée (10 s)", () => {
  let now = 0;
  const win = creerFenetre(10000, () => now);
  win.add();
  assert.strictEqual(win.secondsUntilNextSlot(), 10);
  now += 11000;
  assert.strictEqual(win.total(), 0);
});

console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
process.exit(failed > 0 ? 1 : 0);
