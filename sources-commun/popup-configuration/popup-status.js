/*
 * popup-status.js - Messages de la popup, à l'endroit de l'action.
 *
 * Aucun message flottant : il cacherait toujours quelque chose dans une
 * fenêtre aussi petite.
 *   - annoncer()     : pour les lecteurs d'écran, quand le changement se
 *                      voit déjà.
 *   - confirmer()    : texte bref, à une place réservée.
 *   - erreurChamp()  : sous le champ concerné, jusqu'à sa correction.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

const DUREE_CONFIRMATION_MS = 2500;

/* Minuteries d'effacement, par élément. Sans elles, l'effacement d'un
   premier message emporterait celui qui vient de le remplacer. */
const effacements = new Map();

function afficherBriefement(element, texte, dureeMs) {
  clearTimeout(effacements.get(element));
  element.textContent = texte;
  effacements.set(element,
    setTimeout(() => { element.textContent = ""; }, dureeMs));
}

function annoncer(texte) {
  afficherBriefement(document.getElementById("annonce"), texte, 5000);
}

/**
 * Affiche un texte bref dans l'élément prévu, et l'annonce.
 *
 * @param {string} id - Élément dont la place est réservée.
 * @param {string} texte
 */
function confirmer(id, texte) {
  afficherBriefement(document.getElementById(id), texte, DUREE_CONFIRMATION_MS);
  annoncer(texte);
}

/**
 * Affiche ou retire l'erreur d'un champ, dans l'élément "<id>-erreur".
 *
 * @param {string} id - Champ de saisie.
 * @param {string} texte - Vide pour retirer l'erreur.
 */
function erreurChamp(id, texte) {
  const erreur = document.getElementById(id + "-erreur");
  erreur.textContent = texte;
  erreur.hidden = !texte;
  document.getElementById(id).setAttribute("aria-invalid", String(!!texte));
}
