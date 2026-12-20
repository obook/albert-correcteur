/*
 * service-icone.js - Icône de la barre d'outils selon le mode du
 * navigateur : claire en mode sombre, comme theme_icons sous Firefox.
 *
 * Le mode vient de affichage/icone-barre.js. L'icône est reposée à chaque
 * démarrage du service worker, Chrome repartant sinon de default_icon.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

function poserIconeBarre(sombre) {
  return chrome.action.setIcon({
    path: { 48: sombre ? "/icons/icon-clair-48.png" : "/icons/icon-48.png" },
  });
}

chrome.storage.local.get("barreSombre").then(({ barreSombre }) => {
  if (barreSombre) poserIconeBarre(true);
});

chrome.storage.onChanged.addListener((changements) => {
  if (changements.barreSombre) {
    poserIconeBarre(changements.barreSombre.newValue);
  }
});
