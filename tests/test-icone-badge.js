/*
 * test-icone-badge.js
 * Test : l'icône du badge n'est jamais réaffectée à l'identique.
 *
 * Firefox abandonne le remplacement d'une image quand la même source est
 * réaffectée pendant son chargement : une erreur soulignée gardait alors
 * la coche grise. Le défaut ne se voit qu'avec l'extension installée, ce
 * test protège donc la règle qui l'évite.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const FIREFOX = path.join(__dirname, "..", "sources-firefox");
const contexte = { Albert: {} };
vm.createContext(contexte);
vm.runInContext(
  fs.readFileSync(path.join(FIREFOX, "affichage", "albert-badge.js"), "utf8"),
  contexte);
const { poserIcone } = contexte.Albert;

/* Badge factice qui compte les affectations de la source. */
function badgeFactice(depart) {
  let src = depart;
  const badge = { affectations: 0 };
  const img = {
    get src() { return src; },
    set src(url) { src = url; badge.affectations++; },
  };
  badge.querySelector = () => img;
  return badge;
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

console.log("Icône du badge :");

test("une nouvelle icône est posée", () => {
  const badge = badgeFactice("attente");
  poserIcone(badge, "erreur");
  assert.strictEqual(badge.querySelector("img").src, "erreur");
});

test("la même icône n'est posée qu'une fois", () => {
  const badge = badgeFactice("attente");
  poserIcone(badge, "erreur");
  poserIcone(badge, "erreur");
  assert.strictEqual(badge.affectations, 1);
});

test("aucun script ne contourne poserIcone", () => {
  /* La création du badge, seule exception, écrit sur une image neuve. */
  const directes = fs.readdirSync(FIREFOX, { recursive: true })
    .filter((f) => f.endsWith(".js"))
    .flatMap((f) => fs.readFileSync(path.join(FIREFOX, f), "utf8").split("\n")
      .filter((l) => /\.src = .*ICON_(ATTENTE|OK|ERROR)_URL/.test(l))
      .map((l) => path.basename(f) + " : " + l.trim()));
  assert.deepStrictEqual(directes,
    ["albert-badge.js : img.src = Albert.ICON_ATTENTE_URL;"]);
});

console.log("\n" + reussis + " réussi(s), " + echoues + " échoué(s)");
process.exit(echoues ? 1 : 0);
