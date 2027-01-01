/*
 * test-contrastes.js
 * Tests : contrastes de la popup de configuration dans les deux thèmes,
 * calculés sur les couleurs de popup-theme.css (RGAA 3.2 et 3.3).
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const fs = require("fs");
const path = require("path");

const css = fs.readFileSync(path.join(__dirname, "..", "sources-commun",
  "popup-configuration", "popup-theme.css"), "utf8");

const palette = (debut) => {
  const bloc = css.slice(css.indexOf(debut));
  return Object.fromEntries([...bloc.slice(0, bloc.indexOf("}"))
    .matchAll(/--pop-([\w-]+): (#[0-9a-f]+);/g)].map((m) => [m[1], m[2]]));
};

function luminance(hexa) {
  const h = hexa.length === 4 ? hexa.replace(/[0-9a-f]/g, "$&$&") : hexa;
  const [r, v, b] = [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
}

function contraste(a, b) {
  const [clair, sombre] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (sombre + 0.05);
}

const TEXTES = [
  ["texte", "fond"], ["texte", "champ"], ["texte", "teinte"],
  ["texte-doux", "fond"], ["texte-doux", "champ"],
  ["texte", "page"], ["texte-doux", "page"], ["actif", "page"],
  ["actif", "fond"], ["actif", "teinte"], ["sur-actif", "actif"],
  ["probleme", "fond"], ["probleme", "champ"], ["fond", "probleme"],
];
const COMPOSANTS = [
  ["bord", "fond"], ["bord", "champ"], ["bord", "page"],
  ["actif", "champ"], ["actif", "page"],
  ["probleme", "teinte-probleme"],
];

console.log("\n=== Contrastes de la popup de configuration ===\n");

let echecs = 0;
for (const [theme, debut] of [["clair", ":root {"],
  ["sombre", ':root[data-theme="dark"] {']]) {
  const couleurs = palette(debut);
  for (const [nom, paires, seuil] of [["textes", TEXTES, 4.5],
    ["composants", COMPOSANTS, 3]]) {
    const mesures = paires.map(([a, b]) =>
      ({ paire: `${a} sur ${b}`, valeur: contraste(couleurs[a], couleurs[b]) }));
    const pire = mesures.reduce((x, y) => (y.valeur < x.valeur ? y : x));
    /* Une couleur absente donne NaN, qui doit échouer. */
    const reussi = mesures.every((m) => m.valeur >= seuil);
    if (!reussi) echecs++;
    console.log(`  ${reussi ? "ok   " : "ECHEC"} ${theme}, ${nom} (${seuil}:1) : `
      + `minimum ${pire.valeur.toFixed(2)}:1, ${pire.paire}`);
  }
}
process.exit(echecs ? 1 : 0);
