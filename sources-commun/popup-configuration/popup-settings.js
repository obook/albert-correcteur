/*
 * popup-settings.js - Page des paramètres (thème, taille du texte, langue,
 * dictionnaire personnel).
 *
 * Cette page est accessible depuis le lien "Paramètres" de la popup
 * de configuration principale (popup.html). Elle permet :
 *   - De choisir le thème des popups (sombre, clair, système).
 *   - De régler la taille du texte affiché par l'extension.
 *   - De fixer la langue de correction par défaut (ou de la laisser deviner).
 *   - De consulter et gérer le dictionnaire personnel (mots ignorés
 *     par le correcteur).
 *   - De remettre à zéro les compteurs d'usage (util/stats.js).
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

document.getElementById("back-btn").addEventListener("click", (e) => {
  e.preventDefault();
  window.location.href = "popup.html";
});

const statusDiv = document.getElementById("status");
const ignoredWordsDiv = document.getElementById("ignored-words");
const noWordsMsg = document.getElementById("no-words");

/* --- Thème --- */

const themeRadios = document.querySelectorAll('input[name="theme"]');

browser.storage.local.get("popupTheme").then((result) => {
  const theme = result.popupTheme || "dark";
  const radio = document.querySelector(`input[name="theme"][value="${theme}"]`);
  if (radio) radio.checked = true;
});

themeRadios.forEach((radio) => {
  radio.addEventListener("change", async () => {
    await browser.storage.local.set({ popupTheme: radio.value });
    showStatus(AlbertI18n.t("reglages.themeEnregistre"));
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
let taille = TAILLE_DEFAUT;

function afficherTaille() {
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
  showStatus(AlbertI18n.t("reglages.tailleEnregistree"));
}

browser.storage.local.get("tailleTexte").then((result) => {
  taille = result.tailleTexte || TAILLE_DEFAUT;
  afficherTaille();
});

tailleMoins.addEventListener("click", () => reglerTaille(taille - TAILLE_PAS));
taillePlus.addEventListener("click", () => reglerTaille(taille + TAILLE_PAS));
document.getElementById("taille-raz")
  .addEventListener("click", () => reglerTaille(TAILLE_DEFAUT));

/* --- Langue de correction par défaut --- */

const langueSelect = document.getElementById("langue");

browser.storage.local.get("langue").then((result) => {
  langueSelect.value = result.langue || "auto";
});

langueSelect.addEventListener("change", async () => {
  await browser.storage.local.set({ langue: langueSelect.value });
  showStatus(AlbertI18n.t("reglages.langueEnregistree"));
});

/* --- Dictionnaire personnel --- */

async function loadIgnoredWords() {
  const result = await browser.storage.local.get("ignoredWords");
  const words = result.ignoredWords || [];

  ignoredWordsDiv.innerHTML = "";
  if (words.length === 0) {
    noWordsMsg.hidden = false;
    return;
  }
  noWordsMsg.hidden = true;

  for (const word of words.sort()) {
    const tag = document.createElement("span");
    tag.className = "ignored-word";
    tag.textContent = word;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "✕";
    removeBtn.title = AlbertI18n.t("reglages.retirer");
    removeBtn.addEventListener("click", async () => {
      const updated = words.filter((w) => w !== word);
      await browser.storage.local.set({ ignoredWords: updated });
      loadIgnoredWords();
      showStatus(AlbertI18n.t("reglages.retire", { mot: word }));
    });
    tag.appendChild(removeBtn);
    ignoredWordsDiv.appendChild(tag);
  }
}

/* --- Compteurs d'usage --- */

/* Confirmation en deux clics : confirm() est mal pris en charge dans
   les popups d'extension. */
const resetStatsBtn = document.getElementById("reset-stats");
let resetStatsTimer = null;

resetStatsBtn.addEventListener("click", async () => {
  if (!resetStatsTimer) {
    resetStatsBtn.textContent = AlbertI18n.t("reglages.statsConfirmer");
    resetStatsBtn.classList.add("confirmer");
    resetStatsTimer = setTimeout(annulerResetStats, 5000);
    return;
  }
  annulerResetStats();
  await browser.storage.local.remove("stats");
  showStatus(AlbertI18n.t("reglages.statsRemis"));
});

function annulerResetStats() {
  clearTimeout(resetStatsTimer);
  resetStatsTimer = null;
  resetStatsBtn.textContent = AlbertI18n.t("reglages.statsRaz");
  resetStatsBtn.classList.remove("confirmer");
}

AlbertI18n.pret.then(() => {
  AlbertI18n.appliquer(document);
  loadIgnoredWords();
});

function showStatus(text) {
  statusDiv.textContent = text;
  statusDiv.className = "status ok";
  setTimeout(() => { statusDiv.textContent = ""; }, 3000);
}
