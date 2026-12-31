/*
 * popup-site.js - Interrupteur "Vérifier sur ce site" de l'accueil.
 *
 * L'extension n'a pas le droit de lire l'adresse de l'onglet. Le script
 * d'Auguste présent dans la page la donne (albert-popup-messages.js).
 * Sans réponse, la ligne reste masquée : page interne du navigateur,
 * page ouverte avant l'installation, Thunderbird.
 *
 * Les sites exclus sont dans la clé de stockage sitesExclus, lue par
 * albert-main.js.
 *
 * Dépendances : popup-status.js (annoncer), popup-etat.js (enService) et
 * popup-settings.js (afficherSitesExclus).
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const boutonSite = document.getElementById("site-marche");
let siteOuvert = "";

async function lireSite() {
  try {
    const [onglet] = await browser.tabs.query({ active: true, currentWindow: true });
    return await browser.tabs.sendMessage(onglet.id, { type: "donnerSite" },
      { frameId: 0 }) || "";
  } catch {
    return "";
  }
}

async function afficherSite() {
  const { sitesExclus = [] } = await browser.storage.local.get("sitesExclus");
  document.getElementById("site-nom").textContent = siteOuvert;
  const exclu = sitesExclus.includes(siteOuvert);
  boutonSite.setAttribute("aria-checked", String(!exclu));
  document.getElementById("site-coupe").hidden = !exclu;
  /* À l'arrêt, rien n'est vérifié nulle part. */
  document.getElementById("site").hidden = !siteOuvert || !enService.actif;
}

boutonSite.addEventListener("click", async () => {
  const { sitesExclus = [] } = await browser.storage.local.get("sitesExclus");
  const exclu = sitesExclus.includes(siteOuvert);
  await browser.storage.local.set({ sitesExclus: exclu
    ? sitesExclus.filter((s) => s !== siteOuvert)
    : [...sitesExclus, siteOuvert] });
  await afficherSite();
  afficherSitesExclus();
  annoncer(AlbertI18n.t(exclu ? "site.remis" : "site.coupe"));
});

AlbertI18n.pret.then(async () => {
  siteOuvert = await lireSite();
  afficherSite();
});
