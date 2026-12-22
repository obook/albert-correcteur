/*
 * popup.js - Page de configuration principale de l'extension.
 *
 * Ce script gère la popup de configuration accessible depuis
 * l'icône Albert dans la barre d'outils du navigateur.
 *
 * Fonctionnalités :
 *   - Chargement de la configuration existante (clé API, URL, modèle).
 *   - Validation et enregistrement dans browser.storage.local. La clé est
 *     facultative : un endpoint local en sert sans authentification.
 *   - Chargement de la liste des modèles disponibles.
 *   - Affichage des limites du compte.
 *   - Bouton marche/arrêt (clé de stockage actif, absente = en marche).
 *   - Onglets Réglages (popup-settings.js) et Connexion.
 *
 * Dépendances (scripts chargés dans popup.html) :
 *   - popup-status.js  (showStatus)
 *   - popup-models.js  (fetchModels, modelSelect)
 *   - popup-limits.js  (fetchAndShowLimits)
 *   - popup-stats.js   (afficherStats)
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

/* DEFAULT_API_BASE est déclarée dans util/model-aliases.js, chargé
   avant ce script dans popup.html. */

/* Numéro de version à côté du nom, lu dans le manifest de la cible. */
document.getElementById("titre").textContent +=
  " v" + browser.runtime.getManifest().version;

const form = document.getElementById("config-form");
const apiKeyInput = document.getElementById("api-key");
const apiBaseInput = document.getElementById("api-base");

/* --- Marche/arrêt --- */

const boutonMarche = document.getElementById("marche");

function afficherMarche(actif) {
  boutonMarche.setAttribute("aria-pressed", String(actif));
  boutonMarche.title = AlbertI18n.t(actif ? "popup.arreter" : "popup.activer");
  document.getElementById("etat").hidden = actif;
}

boutonMarche.addEventListener("click", () => {
  const actif = boutonMarche.getAttribute("aria-pressed") !== "true";
  browser.storage.local.set({ actif });
  afficherMarche(actif);
});

/* --- Onglets --- */

const onglets = [...document.querySelectorAll('[role="tab"]')];

function afficherOnglet(id) {
  for (const onglet of onglets) {
    const choisi = onglet.id === id;
    onglet.setAttribute("aria-selected", String(choisi));
    onglet.tabIndex = choisi ? 0 : -1;
    document.getElementById(onglet.getAttribute("aria-controls")).hidden = !choisi;
  }
}

for (const onglet of onglets) {
  onglet.addEventListener("click", () => {
    afficherOnglet(onglet.id);
    browser.storage.local.set({ onglet: onglet.id });
  });
  onglet.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    /* Deux onglets : les deux flèches mènent à l'autre. */
    const autre = onglets.find((o) => o !== onglet);
    autre.click();
    autre.focus();
  });
}

/* --- Charger la config existante --- */

AlbertI18n.pret.then(async () => {
  AlbertI18n.appliquer(document);
  afficherStats();
  const result = await browser.storage.local.get(
    ["apiKey", "apiBase", "model", "actif", "onglet"]);
  afficherMarche(result.actif !== false);
  if (result.apiKey) apiKeyInput.value = result.apiKey;
  apiBaseInput.value = result.apiBase || DEFAULT_API_BASE;

  /* Une configuration existe dès qu'une clé ou une URL a été enregistrée :
     un endpoint local se passe de clé, mais ses modèles doivent quand même
     être chargés à l'ouverture. */
  if (!result.apiKey && !result.apiBase) {
    afficherOnglet("onglet-connexion");
  } else {
    if (result.onglet) afficherOnglet(result.onglet);
    /* fetchModels remplit le <select> et sélectionne le modèle sauvegardé.
       Il faut attendre cette étape avant d'afficher les limites, sinon
       modelSelect.value est encore vide et la section "Usage du jour"
       est sautée au premier rendu. */
    await fetchModels();
    fetchAndShowLimits();
  }
});

/* --- Enregistrer --- */

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const apiKey = apiKeyInput.value.trim();
  const apiBase = apiBaseInput.value.trim() || DEFAULT_API_BASE;
  if (!apiBaseAutorisee(apiBase)) {
    showStatus(AlbertI18n.t("popup.urlRefusee"), "err");
    return;
  }

  let model = modelSelect.value;

  /* Aucun modèle sélectionné (cas typique après changement de clé : la
     liste chargée avec l'ancienne clé a échoué). Tenter un chargement
     avec la clé saisie avant de renoncer, sinon la nouvelle clé ne
     serait jamais enregistrée.

     En cas d'échec, fetchModels a déjà affiché le motif exact (clé
     refusée, erreur réseau, liste vide) : le remplacer par un message
     générique mettait la clé en cause à tort et rendait le vrai
     problème invisible. */
  if (!model) {
    if (!(await fetchModels())) return;
    model = modelSelect.value;
  }

  if (!model) {
    showStatus(AlbertI18n.t("popup.aucunModele"), "err");
    return;
  }

  const avant = await browser.storage.local.get(["apiKey", "apiBase"]);
  await browser.storage.local.set({ apiKey, model, apiBase });
  if (avant.apiKey || avant.apiBase) {
    showStatus(AlbertI18n.t("popup.enregistre"), "ok");
  } else {
    /* Première configuration : dire quoi faire ensuite. Chromium (Manifest
       V3) n'injecte rien dans les pages ouvertes avant l'installation. */
    const chromium = browser.runtime.getManifest().manifest_version === 3;
    showStatus(AlbertI18n.t(chromium ? "popup.pretRecharger" : "popup.pret"),
      "ok", 20000);
  }
  fetchAndShowLimits();
});

/* Rafraîchir plafonds et usage quand l'utilisateur change de modèle. */

modelSelect.addEventListener("change", fetchAndShowLimits);
