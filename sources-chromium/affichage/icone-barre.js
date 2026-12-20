/*
 * icone-barre.js - Relève si le navigateur est en mode sombre.
 *
 * Chrome n'a pas d'équivalent stable de theme_icons (Firefox) et son
 * service worker n'a pas matchMedia. La page relève donc le mode et le
 * range dans le stockage, où service-icone.js le lit. L'écriture n'a
 * lieu qu'au changement, pour ne pas réveiller le service worker à
 * chaque page.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

(() => {
  const sombre = window.matchMedia("(prefers-color-scheme: dark)");

  async function releverMode() {
    const { barreSombre } = await chrome.storage.local.get("barreSombre");
    if (Boolean(barreSombre) !== sombre.matches) {
      await chrome.storage.local.set({ barreSombre: sombre.matches });
    }
  }

  sombre.addEventListener("change", releverMode);
  releverMode();
})();
