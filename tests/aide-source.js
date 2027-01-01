/*
 * aide-source.js - Exécute les fichiers de l'extension dans Node, pour
 * que les suites testent le vrai code et non une copie.
 *
 * Auteur : O. Booklage
 * Date : janvier 2027
 * Licence : MIT
 */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");

/**
 * Charge des fichiers dans l'ordre, comme le ferait un manifest.
 *
 * @param {string[]} fichiers - Chemins depuis la racine du dépôt.
 * @param {Object} [globales] - Ajoutées aux bouchons du navigateur, ou à
 *   leur place.
 * @returns {Object} Contexte : ses propriétés sont les fonctions et les
 *   objets publiés par les fichiers.
 */
function charger(fichiers, globales = {}) {
  const contexte = vm.createContext({
    console: { log() {}, info() {}, warn() {}, error() {} },
    document: { addEventListener() {} },
    addEventListener() {},
    browser: {
      runtime: { getURL: (u) => u },
      storage: { onChanged: { addListener() {} }, local: { get: async () => ({}) } },
    },
    ...globales,
  });
  contexte.window = contexte.self = contexte;
  for (const f of fichiers) {
    vm.runInContext(fs.readFileSync(path.join(RACINE, f), "utf8"), contexte,
      { filename: f });
  }
  return contexte;
}

/* Lit un const ou un let du fichier, absent des propriétés du contexte. */
const evaluer = (contexte, expression) => vm.runInContext(expression, contexte);

/* Date dont l'heure courante vient de horloge. */
const dateSimulee = (horloge) => class extends Date {
  constructor(...args) { super(...(args.length ? args : [horloge()])); }
  static now() { return horloge(); }
};

module.exports = { charger, evaluer, dateSimulee };
