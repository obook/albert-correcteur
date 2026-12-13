/*
 * stats.js - Compteurs d'usage locaux (Firefox, Chromium, Thunderbird).
 *
 * Compte ce que l'utilisateur a accepté : une correction appliquée, une
 * reformulation insérée, une traduction obtenue. La popup de
 * configuration les affiche au-dessus de l'appel au don.
 *
 * Les compteurs restent dans storage.local, sous la clé "stats" :
 *   { depuis: date ISO du premier compteur, fautes, reformulations,
 *     traductions }
 * Rien n'est jamais transmis.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

window.Albert = window.Albert || {};

/* Limite : lire puis écrire perd un incrément si deux onglets comptent
   au même instant ; sans conséquence pour un compteur indicatif. */
Albert.compterUsage = function (nom) {
  browser.storage.local.get("stats")
    .then(({ stats }) => {
      const s = stats || { depuis: new Date().toISOString() };
      s[nom] = (s[nom] || 0) + 1;
      return browser.storage.local.set({ stats: s });
    })
    .catch(() => {});
};
