/*
 * popup-settings.js - Réglages de la popup (langue, thème, taille du
 * texte, mots ignorés, compteurs).
 *
 * Chaque réglage est enregistré dès qu'il change. Le script permet :
 *   - De choisir le thème des popups (sombre, clair, système).
 *   - De régler la taille du texte affiché par l'extension.
 *   - De fixer la langue de correction par défaut (ou de la laisser deviner).
 *   - De consulter les mots ignorés et les sites non vérifiés, et d'en
 *     retirer.
 *   - De remettre à zéro le bilan de l'accueil (util/stats.js).
 *
 * Dépendances : popup-status.js (annoncer), popup-stats.js
 * (afficherStats), popup-site.js (afficherSite) et popup.js
 * (boutonRetour). Les deux derniers sont chargés après.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

const motsTotal = document.getElementById("mots-total");

/* --- Thème --- */

const themeRadios = document.querySelectorAll('input[name="theme"]');

browser.storage.local.get("popupTheme").then((result) => {
  const theme = result.popupTheme || "auto";
  const radio = document.querySelector(`input[name="theme"][value="${theme}"]`);
  if (radio) radio.checked = true;
});

themeRadios.forEach((radio) => {
  radio.addEventListener("change", async () => {
    await browser.storage.local.set({ popupTheme: radio.value });
    annoncer(AlbertI18n.t("reglages.themeEnregistre"));
  });
});

/* --- Taille du texte --- */

/* En pourcentage. La page s'agrandit d'elle-même : popup-theme.js
   applique la valeur dès qu'elle est enregistrée. */
const TAILLE_MIN = 90;
const TAILLE_MAX = 200;
const TAILLE_PAS = 10;
const TAILLE_DEFAUT = 100;

const tailleValeur = document.getElementById("taille-valeur");
const tailleMoins = document.getElementById("taille-moins");
const taillePlus = document.getElementById("taille-plus");
const tailleRaz = document.getElementById("taille-raz");
let taille = TAILLE_DEFAUT;

function afficherTaille() {
  tailleRaz.hidden = taille === TAILLE_DEFAUT;
  tailleValeur.textContent = taille + " %";
  /* aria-disabled et non disabled, qui ferait perdre le focus au
     clavier en arrivant à la borne. */
  tailleMoins.setAttribute("aria-disabled", String(taille <= TAILLE_MIN));
  taillePlus.setAttribute("aria-disabled", String(taille >= TAILLE_MAX));
}

async function reglerTaille(voulue) {
  const bornee = Math.min(TAILLE_MAX, Math.max(TAILLE_MIN, voulue));
  if (bornee === taille) return;
  taille = bornee;
  afficherTaille();
  await browser.storage.local.set({ tailleTexte: taille });
  annoncer(AlbertI18n.t("reglages.tailleEnregistree"));
}

browser.storage.local.get("tailleTexte").then((result) => {
  taille = result.tailleTexte || TAILLE_DEFAUT;
  afficherTaille();
});

tailleMoins.addEventListener("click", () => reglerTaille(taille - TAILLE_PAS));
taillePlus.addEventListener("click", () => reglerTaille(taille + TAILLE_PAS));
tailleRaz.addEventListener("click", () => {
  /* Le bouton disparaît à 100 % : garder le focus à côté. */
  tailleMoins.focus();
  reglerTaille(TAILLE_DEFAUT);
});

/* --- Langue de correction par défaut --- */

browser.storage.local.get("langue").then((result) => {
  const langue = result.langue || "auto";
  const radio = document.querySelector(`input[name="langue"][value="${langue}"]`);
  if (radio) radio.checked = true;
});

document.getElementById("langues").addEventListener("change", async (e) => {
  await browser.storage.local.set({ langue: e.target.value });
  annoncer(AlbertI18n.t("reglages.langueEnregistree"));
});

/* --- Mots ignorés --- */

/**
 * Affiche une liste enregistrée, chaque entrée avec son bouton de retrait.
 *
 * @param {string} cle - Clé de stockage, un tableau de textes.
 * @param {HTMLElement} liste - Conteneur, vidé puis rempli.
 * @param {string} retirer - Clé de traduction du bouton.
 * @param {string} retire - Clé de traduction du message, paramètre {mot}.
 * @param {string} libelle - Id du titre, qui reçoit le focus à défaut
 *   d'entrée restante.
 * @param {Function} [apres] - Reçoit le nombre d'entrées.
 */
async function afficherListe(cle, liste, retirer, retire, libelle, apres) {
  const entrees = ((await browser.storage.local.get(cle))[cle] || [])
    .sort((a, b) => a.localeCompare(b, AlbertI18n.langue));

  liste.innerHTML = "";
  liste.hidden = entrees.length === 0;
  if (apres) apres(entrees.length);

  entrees.forEach((entree, rang) => {
    const etiquette = document.createElement("span");
    etiquette.className = "etiquette";
    etiquette.textContent = entree;

    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.textContent = "✕";
    bouton.title = AlbertI18n.t(retirer);
    bouton.setAttribute("aria-label", `${bouton.title} : ${entree}`);
    bouton.addEventListener("click", async () => {
      await browser.storage.local.set(
        { [cle]: entrees.filter((e) => e !== entree) });
      await afficherListe(cle, liste, retirer, retire, libelle, apres);
      /* La liste est refaite : sans cela, le focus repart en haut de page. */
      const restants = liste.querySelectorAll("button");
      (restants[Math.min(rang, restants.length - 1)]
        || document.getElementById(libelle)).focus();
      annoncer(AlbertI18n.t(retire, { mot: entree }));
    });
    etiquette.appendChild(bouton);
    liste.appendChild(etiquette);
  });
}

function afficherMotsIgnores() {
  return afficherListe("ignoredWords", document.getElementById("ignored-words"),
    "reglages.retirer", "reglages.retire", "mots-libelle", (n) => {
      motsTotal.textContent = n === 0
        ? AlbertI18n.t("reglages.aucunMot") : AlbertI18n.tn("reglages.mots", n);
    });
}

/* --- Sites non vérifiés (popup-site.js) --- */

function afficherSitesExclus() {
  /* La ligne des sites disparaît quand elle est vide : le focus va au
     titre des mots ignorés, juste au-dessus. */
  return afficherListe("sitesExclus", document.getElementById("sites-exclus"),
    "site.retirer", "site.retire", "mots-libelle", (n) => {
      document.getElementById("rang-sites").hidden = n === 0;
      afficherSite();
    });
}

/* --- Remise à zéro du bilan --- */

/* Confirmation dans la page : confirm() est mal pris en charge dans les
   popups d'extension. Sans délai, trop court au lecteur d'écran. */
const resetStatsBtn = document.getElementById("reset-stats");
const resetChoix = document.getElementById("reset-choix");

function demanderReset(ouvert) {
  resetStatsBtn.hidden = ouvert;
  resetChoix.hidden = !ouvert;
}

resetStatsBtn.addEventListener("click", () => {
  demanderReset(true);
  document.getElementById("reset-annuler").focus();
});

document.getElementById("reset-annuler").addEventListener("click", () => {
  demanderReset(false);
  resetStatsBtn.focus();
});

document.getElementById("reset-confirmer").addEventListener("click", async () => {
  await browser.storage.local.remove("stats");
  demanderReset(false);
  await afficherStats();
  boutonRetour.focus();
  annoncer(AlbertI18n.t("reglages.statsRemis"));
});
