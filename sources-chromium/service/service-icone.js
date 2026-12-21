/*
 * service-icone.js - Icône de la barre d'outils selon le mode du
 * navigateur : claire en mode sombre, comme theme_icons sous Firefox,
 * et grise à l'arrêt.
 *
 * Le mode vient de affichage/icone-barre.js. L'icône est reposée à chaque
 * démarrage du service worker, Chrome repartant sinon de default_icon.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

async function actualiserIconeBarre() {
  await AlbertI18n.pret;
  const { actif = true, barreSombre } =
    await chrome.storage.local.get(["actif", "barreSombre"]);
  const icone = !actif ? "icon-attente-48"
    : barreSombre ? "icon-clair-48" : "icon-48";
  chrome.action.setIcon({ path: { 48: `/icons/${icone}.png` } });
  chrome.action.setTitle({
    title: actif ? "Auguste" : AlbertI18n.t("popup.barreDesactive"),
  });
}

actualiserIconeBarre();
chrome.storage.onChanged.addListener((changements) => {
  if (changements.barreSombre || changements.actif) actualiserIconeBarre();
});
