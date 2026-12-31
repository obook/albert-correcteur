/*
 * popup-theme.js - Applique le thème (sombre/clair/auto) et la taille
 * du texte à popup.html.
 *
 * Lit la préférence "popupTheme" dans browser.storage.local et pose
 * l'attribut data-theme sur <html>. Le mode "auto" suit la préférence
 * système (prefers-color-scheme). La préférence "tailleTexte", en
 * pourcentage, devient la variable CSS --albert-police. Réagit aux
 * changements en direct.
 *
 * Auteur : O. Booklage
 * Date : mai 2026
 * Licence : MIT
 */

"use strict";

/* Sans choix enregistré, suivre le système comme en "auto". */
function resolvePopupTheme(theme) {
  if (theme === "light" || theme === "dark") return theme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyPopupTheme(theme) {
  document.documentElement.setAttribute("data-theme", resolvePopupTheme(theme));
}

function applyPopupTaille(taille) {
  document.documentElement.style.setProperty("--albert-police", (taille || 100) / 100);
}

browser.storage.local.get(["popupTheme", "tailleTexte"]).then((result) => {
  applyPopupTheme(result.popupTheme);
  applyPopupTaille(result.tailleTexte);
});

browser.storage.onChanged.addListener((changes) => {
  if (changes.popupTheme) {
    applyPopupTheme(changes.popupTheme.newValue);
  }
  if (changes.tailleTexte) {
    applyPopupTaille(changes.tailleTexte.newValue);
  }
});

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", async () => {
  applyPopupTheme((await browser.storage.local.get("popupTheme")).popupTheme);
});
