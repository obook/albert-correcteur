/*
 * test-regles-locales.js
 * Tests : Fautes signalées sans l'API et phrases correctes à ne pas
 * toucher (regles-locales.js). Les règles sur "A" et sur le pluriel ont
 * leurs propres suites.
 *
 * Auteur : O. Booklage
 * Date : janvier 2027
 * Licence : MIT
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const source = fs.readFileSync(path.join(__dirname, "..", "sources-commun",
  "verification", "regles-locales.js"), "utf8");
const findLocalCorrections = new Function(source + "\nreturn findLocalCorrections;")();

let passed = 0;
let failed = 0;

/* attendu : texte après application de toutes les suggestions. */
function verifier(texte, attendu = texte) {
  let obtenu = texte;
  const corrections = findLocalCorrections(texte).sort((a, b) => b.offset - a.offset);
  for (const c of corrections) {
    obtenu = obtenu.slice(0, c.offset) + c.suggestions[0]
      + obtenu.slice(c.offset + c.length);
  }
  try {
    assert.strictEqual(obtenu, attendu);
    console.log(`  ✓ ${JSON.stringify(texte)}`);
    passed++;
  } catch {
    console.log(`  ✗ ${JSON.stringify(texte)} : obtenu ${JSON.stringify(obtenu)}`);
    failed++;
  }
}

console.log("Fautes signalées :");
verifier("Il vient tout les jours.", "Il vient tous les jours.");
verifier("Il signe toute les pages.", "Il signe toutes les pages.");
verifier("Il lit tout les dossier.", "Il lit tous les dossiers.");
verifier("Avec tout les vœu du service.", "Avec tous les vœux du service.");
verifier("Il passe tout les quatre ans.", "Il passe tous les quatre ans.");
verifier("Je crois que sa va aller.", "Je crois que ça va aller.");
verifier("Mais sa fait longtemps.", "Mais ça fait longtemps.");
verifier("Tout les jours, sa vient. Sa tient.", "Tous les jours, ça vient. Ça tient.");

console.log("Textes laissés tels quels :");
verifier("Il fleurit sa tombe.");
verifier("Il poursuit sa marche.");
verifier("Le joueur annonce sa donne.");
verifier("Thérésa vient demain.");
verifier("La SA fait appel du jugement.");
verifier("Il faut avant tout les élèves.");
verifier("Il reste après tout les mêmes questions.");
verifier("Ce ne sont pas du tout les mêmes règles.");
verifier("Tout les oppose.");

console.log("Nom laissé tel quel, \"tout\" corrigé :");
verifier("Il signe tout les vœux.", "Il signe tous les vœux.");
verifier("Il range tout les porte-documents.", "Il range tous les porte-documents.");

console.log(`\n${passed} passé(s), ${failed} échoué(s)`);
process.exit(failed > 0 ? 1 : 0);
