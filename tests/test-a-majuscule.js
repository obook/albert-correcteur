/*
 * test-a-majuscule.js
 * Tests : "A" sans accent en début de phrase (regles-locales.js).
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");

/* Le module n'exporte rien (il est chargé comme script de fond) :
   on l'évalue et on récupère la fonction testée. */
const source = fs.readFileSync(
  path.join(__dirname, "..", "sources-commun", "verification", "regles-locales.js"),
  "utf8"
);
const findLocalCorrections = new Function(source + "\nreturn findLocalCorrections;")();

let passed = 0;
let failed = 0;

function verifier(texte, offsets) {
  try {
    const trouvees = findLocalCorrections(texte);
    assert.deepStrictEqual(trouvees.map((c) => c.offset), offsets);
    for (const c of trouvees) {
      assert.strictEqual(c.word, "A");
      assert.strictEqual(c.length, 1);
      assert.deepStrictEqual(c.suggestions, ["À"]);
    }
    console.log(`  ✓ ${JSON.stringify(texte)}`);
    passed++;
  } catch (e) {
    console.log(`  ✗ ${JSON.stringify(texte)}`);
    console.log(`    ${e.message}`);
    failed++;
  }
}

console.log("Fautes signalées :");
verifier("A quel endroit ?", [0]);
verifier("Bonjour.\nA quelle heure ?", [9]);
verifier("D'accord. A demain !", [10]);
verifier("Merci ! A bientôt", [8]);

console.log("Textes laissés tels quels :");
verifier("À quel endroit ?", []);
verifier("Il a quel âge ?", []);
verifier("On suit le plan A demain.", []);
verifier("A mangé trop vite.", []);
verifier("A quelqu'un sous la main.", []);
verifier("A cause for concern.", []);

console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
process.exit(failed > 0 ? 1 : 0);
