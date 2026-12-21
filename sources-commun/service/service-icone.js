/*
 * service-icone.js - Icône de la barre d'outils : grise à l'arrêt.
 *
 * Firefox et Thunderbird. Chromium a sa propre version, qui remplace
 * celle-ci à la construction : il gère aussi le mode sombre.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

async function actualiserIconeBarre() {
  await AlbertI18n.pret;
  const { actif = true } = await browser.storage.local.get("actif");
  /* composeAction n'existe que sous Thunderbird. */
  for (const action of [browser.browserAction, browser.composeAction]) {
    if (!action) continue;
    /* Sans path, l'icône du manifest et ses theme_icons reviennent. */
    action.setIcon(actif ? {} : { path: "/icons/icon-attente.svg" });
    action.setTitle({
      title: actif ? "Auguste" : AlbertI18n.t("popup.barreDesactive"),
    });
  }
}

actualiserIconeBarre();
browser.storage.onChanged.addListener((changements) => {
  if (changements.actif) actualiserIconeBarre();
});
