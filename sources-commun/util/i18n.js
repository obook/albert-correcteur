/*
 * i18n.js - Textes de l'interface en français, anglais, espagnol et
 * allemand.
 *
 * La langue suit celle du navigateur. La clé de stockage langueInterface,
 * sans réglage visible, en force une autre pour les essais : d'où nos
 * propres dictionnaires (util/i18n/<code>.js), browser.i18n ne sachant
 * suivre que le navigateur. Les quatre sont chargés pour que la lecture
 * d'un texte reste synchrone. Seule la clé se lit de façon asynchrone : le
 * code qui produit du texte au démarrage attend AlbertI18n.pret.
 *
 * Chargé en premier dans le script de fond, les scripts de contenu, de
 * composition et d'affichage et les pages ; un second chargement ne
 * change rien.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

globalThis.AlbertI18n = globalThis.AlbertI18n || (() => {
  const LANGUES = ["fr", "en", "es", "de"];
  const ATTRIBUTS = ["title", "placeholder", "alt", "aria-label"];

  const i18n = {
    textes: { fr: {}, en: {}, es: {}, de: {} },
    langue: "fr",

    /* Un choix explicite, sinon la langue du navigateur, sinon fr. */
    langueEffective(choix, langueNavigateur) {
      if (LANGUES.includes(choix)) return choix;
      const base = String(langueNavigateur || "").slice(0, 2).toLowerCase();
      return LANGUES.includes(base) ? base : "fr";
    },

    t(cle, params) {
      const texte = i18n.textes[i18n.langue][cle] ?? i18n.textes.fr[cle] ?? cle;
      /* Remplacement par fonction : une valeur contenant "$&" ou des
         accolades reste telle quelle. */
      return texte.replace(/\{(\w+)\}/g, (tout, nom) =>
        params && Object.hasOwn(params, nom) ? String(params[nom]) : tout);
    },

    tn(cle, n, params) {
      const forme = new Intl.PluralRules(i18n.langue).select(n) === "one"
        ? "one" : "other";
      return i18n.t(cle + "." + forme, { n, ...params });
    },

    /* Remplit les éléments marqués data-i18n et data-i18n-<attribut>. */
    appliquer(racine) {
      for (const el of racine.querySelectorAll("[data-i18n]")) {
        el.textContent = i18n.t(el.getAttribute("data-i18n"));
      }
      for (const attribut of ATTRIBUTS) {
        const source = "data-i18n-" + attribut;
        for (const el of racine.querySelectorAll("[" + source + "]")) {
          el.setAttribute(attribut, i18n.t(el.getAttribute(source)));
        }
      }
      if (racine.documentElement) racine.documentElement.lang = i18n.langue;
    },
  };

  /* Sans API d'extension (tests Node) : le français. */
  if (typeof browser === "undefined" || !browser.storage) {
    i18n.pret = Promise.resolve();
    return i18n;
  }

  const retenir = (choix) => {
    i18n.langue = i18n.langueEffective(choix, browser.i18n.getUILanguage());
  };
  i18n.pret = browser.storage.local.get("langueInterface")
    .then((r) => retenir(r.langueInterface))
    .catch(() => retenir("auto"));
  browser.storage.onChanged.addListener((changements) => {
    if (changements.langueInterface) {
      retenir(changements.langueInterface.newValue);
    }
  });
  return i18n;
})();
