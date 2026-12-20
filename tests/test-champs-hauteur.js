/*
 * test-champs-hauteur.js
 * Test : le seuil de hauteur ne rejette pas un textarea large mais bas.
 *
 * x.com pose un textarea de 20 px de haut tant qu'il est vide
 * (field-sizing: content) : il passait sous le seuil de 28 px, n'était
 * jamais attaché, et Auguste restait muet sur le champ de rédaction.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

/* Charge albert-fields.js dans un contexte réduit à ce qu'il touche. */
const contexte = { window: {}, console };
contexte.window.Albert = {};
contexte.Albert = contexte.window.Albert;
vm.createContext(contexte);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, "..", "sources-firefox", "etat",
    "albert-fields.js"), "utf8"),
  contexte);
const Albert = contexte.Albert;

function champ(tagName, largeur, hauteur, extra) {
  return Object.assign({
    tagName,
    type: "",
    id: "",
    name: "",
    autocomplete: "",
    isContentEditable: false,
    getBoundingClientRect: () => ({ width: largeur, height: hauteur }),
  }, extra);
}

let reussis = 0;
let echoues = 0;

function test(intitule, fn) {
  try {
    fn();
    console.log("  ok   " + intitule);
    reussis++;
  } catch (e) {
    console.log("  ECHEC " + intitule + " : " + e.message);
    echoues++;
  }
}

console.log("Seuil de hauteur des champs :");

test("textarea de x.com, 500x20 : accepté", () => {
  assert.strictEqual(Albert.isTextField(champ("TEXTAREA", 500, 20)), true);
});

test("textarea trop étroit : refusé", () => {
  assert.strictEqual(Albert.isTextField(champ("TEXTAREA", 100, 60)), false);
});

test("input texte bas : refusé", () => {
  assert.strictEqual(
    Albert.isTextField(champ("INPUT", 500, 20, { type: "text" })), false);
});

test("input texte assez haut : accepté", () => {
  assert.strictEqual(
    Albert.isTextField(champ("INPUT", 500, 30, { type: "text" })), true);
});

console.log("\n" + reussis + " réussi(s), " + echoues + " échoué(s)");
process.exit(echoues ? 1 : 0);
