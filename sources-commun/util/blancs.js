/*
 * blancs.js - Normalisation des espaces particuliers.
 *
 * Le texte envoyé au modèle vient de innerText, qui conserve les
 * espaces insécables du DOM. Le modèle, lui, rend presque toujours un
 * espace ordinaire dans le mot qu'il signale. Toute comparaison ou
 * recherche exacte entre les deux échoue alors sur ce seul caractère.
 * Le cas est fréquent en français, où l'insécable précède ; : ! ? et
 * habite les guillemets comme les séparateurs de milliers : la
 * correction était refusée avec "le texte a changé".
 *
 * La substitution est de un caractère pour un caractère. Un offset
 * trouvé dans la chaîne normalisée reste donc valable dans la chaîne
 * d'origine, ce qui permet de chercher sur une copie normalisée et de
 * découper l'originale au résultat.
 *
 * Utilisé par :
 *   - Firefox     : albert-offsets.js, albert-apply.js, albert-apply-rich.js
 *   - Thunderbird : compose-utils.js, compose-apply.js
 *   - Script de fond : service-api.js
 *
 * Auteur : O. Booklage
 * Date : août 2026
 * Licence : MIT
 */

"use strict";

/* Insécable, insécable étroite, insécable des chiffres, fine. Ces quatre
   caractères sont invisibles à la relecture : le test test-blancs.js
   vérifie que la classe les couvre bien tous les quatre. */
const ESPACES_PARTICULIERS = /[    ]/g;

/**
 * Ramène les espaces particuliers d'un texte à l'espace ordinaire.
 *
 * @param {string} texte - Texte à normaliser.
 * @returns {string} Texte de même longueur, sans espace particulier.
 */
function normaliserBlancs(texte) {
  if (typeof texte !== "string") return texte;
  return texte.replace(ESPACES_PARTICULIERS, " ");
}

/**
 * Compare deux textes en ignorant la nature de leurs espaces.
 *
 * @param {string} a - Premier texte.
 * @param {string} b - Second texte.
 * @returns {boolean} true si les deux textes ne diffèrent que par la
 *          nature de leurs espaces, ou pas du tout.
 */
function memeTexte(a, b) {
  return normaliserBlancs(a) === normaliserBlancs(b);
}

/**
 * Cherche le mot signalé par le modèle, au plus près de la position qu'il
 * donne.
 *
 * Le modèle se trompe souvent de quelques caractères. Un mot entier passe
 * donc avant un fragment : "a" existe aussi dans "vais".
 *
 * @param {string} texte - Texte où chercher.
 * @param {string} mot - Mot signalé.
 * @param {number} offset - Position donnée par le modèle.
 * @returns {number} Position dans texte, ou -1 si le mot est absent.
 */
function positionMot(texte, mot, offset) {
  const t = normaliserBlancs(texte);
  const m = normaliserBlancs(mot);
  const colle = (a, b) => /^[\p{L}\p{N}]{2}$/u.test(a + b);
  let trouvee = -1;
  let moindreEcart = Infinity;
  for (let i = m ? t.indexOf(m) : -1; i !== -1; i = t.indexOf(m, i + 1)) {
    const fin = i + m.length;
    const fragment = colle(t.charAt(i - 1), m.charAt(0))
      || colle(t.charAt(fin - 1), t.charAt(fin));
    const ecart = Math.abs(i - offset) + (fragment ? t.length : 0);
    if (ecart < moindreEcart) {
      moindreEcart = ecart;
      trouvee = i;
    }
  }
  return trouvee;
}

/* Publication sur self et non window : le module sert aussi au service
   worker, qui recalibre les offsets du modèle et n'a pas de window. */
if (typeof self !== "undefined") {
  self.Albert = self.Albert || {};
  self.Albert.normaliserBlancs = normaliserBlancs;
  self.Albert.memeTexte = memeTexte;
  self.Albert.positionMot = positionMot;
}

/* Export pour les tests Node. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { normaliserBlancs, memeTexte };
}
