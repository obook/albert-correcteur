/*
 * popup-theme.js - Applique le thème (sombre/clair/auto) et la taille
 * du texte aux pages
 * popup.html (configuration) et popup-settings.html (paramètres).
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

function resolvePopupTheme(theme) {
  if (theme === "auto") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return theme === "light" ? "light" : "dark";
}

function applyPopupTheme(theme) {
  document.documentElement.setAttribute("data-theme", resolvePopupTheme(theme));
}

function applyPopupTaille(taille) {
  document.documentElement.style.setProperty("--albert-police", (taille || 100) / 100);
}

browser.storage.local.get(["popupTheme", "tailleTexte"]).then((result) => {
  applyPopupTheme(result.popupTheme || "dark");
  applyPopupTaille(result.tailleTexte);
});

browser.storage.onChanged.addListener((changes) => {
  if (changes.popupTheme) {
    applyPopupTheme(changes.popupTheme.newValue || "dark");
  }
  if (changes.tailleTexte) {
    applyPopupTaille(changes.tailleTexte.newValue);
  }
});

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", async () => {
  const result = await browser.storage.local.get("popupTheme");
  if (result.popupTheme === "auto") {
    applyPopupTheme("auto");
  }
});
