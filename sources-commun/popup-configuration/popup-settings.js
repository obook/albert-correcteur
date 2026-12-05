/*
 * popup-settings.js - Page des paramètres (thème, langues, dictionnaire personnel).
 *
 * Cette page est accessible depuis le lien "Paramètres" de la popup
 * de configuration principale (popup.html). Elle permet :
 *   - De choisir le thème des popups (sombre, clair, système).
 *   - De fixer la langue de correction par défaut (ou de la laisser deviner).
 *   - De consulter et gérer le dictionnaire personnel (mots ignorés
 *     par le correcteur).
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

/* --- Langue de correction par défaut --- */

const langueSelect = document.getElementById("langue");

browser.storage.local.get("langue").then((result) => {
  langueSelect.value = result.langue || "auto";
});

langueSelect.addEventListener("change", async () => {
  await browser.storage.local.set({ langue: langueSelect.value });
  showStatus(AlbertI18n.t("reglages.langueEnregistree"));
});

/* --- Langue de l'interface --- */

const langueInterface = document.getElementById("langue-interface");

browser.storage.local.get("langueInterface").then((result) => {
  langueInterface.value = result.langueInterface || "auto";
});

langueInterface.addEventListener("change", async () => {
  await browser.storage.local.set({ langueInterface: langueInterface.value });
  /* La page se réaffiche dans la langue choisie. */
  window.location.reload();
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

AlbertI18n.pret.then(() => {
  AlbertI18n.appliquer(document);
  loadIgnoredWords();
});

function showStatus(text) {
  statusDiv.textContent = text;
  statusDiv.className = "status ok";
  setTimeout(() => { statusDiv.textContent = ""; }, 3000);
}
