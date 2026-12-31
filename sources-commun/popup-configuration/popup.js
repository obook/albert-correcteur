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
 *   - Interrupteur marche/arrêt (clé de stockage actif, absente = en marche).
 *   - Passage d'un écran à l'autre.
 *
 * Dépendances (scripts chargés dans popup.html) :
 *   - popup-status.js   (annoncer, confirmer, erreurChamp)
 *   - popup-etat.js     (afficherEcran, signalerServeur, enService, saisie)
 *   - popup-models.js   (fetchModels, annulerEssai, modelSelect)
 *   - popup-limits.js   (fetchAndShowLimits)
 *   - popup-stats.js    (afficherStats)
 *   - popup-settings.js (afficherMotsIgnores, afficherSitesExclus)
 *   - popup-site.js     (afficherSite)
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

/* DEFAULT_API_BASE est déclarée dans util/model-aliases.js, chargé
   avant ce script dans popup.html. */

const form = document.getElementById("config-form");
const apiKeyInput = document.getElementById("api-key");
const apiBaseInput = document.getElementById("api-base");

/* --- Marche/arrêt --- */

boutonMarche.addEventListener("click", async () => {
  const actif = !enService.actif;
  try {
    await browser.storage.local.set({ actif });
  } catch {
    /* Ne jamais annoncer un arrêt qui n'a pas eu lieu. */
    noterEtat(AlbertI18n.t("popup.echecEnregistrement"), true);
    return;
  }
  enService.actif = actif;
  afficherEtat();
  afficherSite();
});

/* --- Passage d'un écran à l'autre --- */

const boutonRetour = document.getElementById("retour");

/* Écran et bouton de départ, pour y revenir avec le focus. */
let origine = null;

function ouvrirSousEcran(nom, bouton) {
  /* Quitter la première ouverture abandonne la connexion en cours. */
  if (ecran === "premiere") annulerEssai();
  origine = { ecran, bouton };
  afficherEcran(nom);
  boutonRetour.setAttribute("aria-describedby", "titre-" + nom);
  if (nom === "connexion" && etatServeur === "cle") apiKeyInput.focus();
  else boutonRetour.focus();
}

for (const [id, nom] of [["modifier", "connexion"], ["reglages", "reglages"],
  ["soutenir", "soutien"]]) {
  document.getElementById(id).addEventListener("click", (e) =>
    ouvrirSousEcran(nom, e.currentTarget));
}

boutonRetour.addEventListener("click", () => {
  const connexion = ecran === "connexion";
  const abandon = connexion && !estEnService(saisie());
  if (connexion) annulerEssai();
  afficherEcran(origine.ecran);
  origine.bouton.focus();
  document.getElementById("form-erreur").textContent = "";
  erreurChamp("api-base", "");
  if (abandon) noterEtat(AlbertI18n.t("popup.abandon"));
  /* L'accueil doit décrire la configuration réellement en service. */
  if (connexion && (abandon || etatServeur !== "connecte" || !estEnService(essayee))) {
    chargerConnexion();
  }
});

function deplierUrl(ouvert) {
  document.getElementById("autre-serveur")
    .setAttribute("aria-expanded", String(ouvert));
  document.getElementById("champ-url").hidden = !ouvert;
}

document.getElementById("autre-serveur").addEventListener("click", (e) =>
  deplierUrl(e.currentTarget.getAttribute("aria-expanded") !== "true"));

/* À la première ouverture, dire où partiront les textes avant de demander
   la clé. L'annonce suit l'adresse saisie. */
function annoncerDestinataire() {
  document.getElementById("destinataire").textContent =
    hoteApi(apiBaseInput.value.trim() || DEFAULT_API_BASE);
}

apiBaseInput.addEventListener("input", annoncerDestinataire);

/* Une erreur ne porte plus sur une saisie qui vient de changer. */
for (const champ of [apiKeyInput, apiBaseInput]) {
  champ.addEventListener("input", () => erreurChamp(champ.id, ""));
}

/* --- Charger la config existante --- */

async function chargerConnexion() {
  const { apiKey, apiBase, model } =
    await browser.storage.local.get(["apiKey", "apiBase", "model"]);
  apiKeyInput.value = enService.cle = apiKey || "";
  apiBaseInput.value = enService.base = apiBase || DEFAULT_API_BASE;
  enService.modele = normalizeModelId(model || "");
  /* fetchModels remplit le <select> et sélectionne le modèle sauvegardé.
     Il faut attendre cette étape avant d'afficher les limites, sinon
     modelSelect.value est encore vide et la section "Usage du jour"
     est sautée au premier rendu. */
  if (await fetchModels()) {
    /* Un modèle disparu d'Albert est remplacé par le modèle conseillé.
       L'enregistrer ici, sans attendre que le script de fond le fasse à
       la prochaine erreur : "Connecté" doit nommer le modèle en service. */
    if (modelSelect.value && modelSelect.value !== enService.modele) {
      enService.modele = modelSelect.value;
      browser.storage.local.set({ model: enService.modele }).catch(() => {});
    }
    afficherEtat();
  }
  fetchAndShowLimits();
}

document.getElementById("reessayer").addEventListener("click", () => {
  /* Le bouton disparaît pendant l'essai : garder le focus à côté. */
  document.getElementById("modifier").focus();
  chargerConnexion();
});

/* La notification de panne demande l'écran du choix du modèle. */
function ouvrirEcranDemande() {
  browser.storage.local.remove("ecranDemande");
  if (ecran === "premiere" || ecran === "connexion") return;
  afficherEcran("accueil");
  ouvrirSousEcran("connexion", document.getElementById("modifier"));
}

/* La page de réglages peut être déjà ouverte : elle n'est pas rechargée. */
browser.storage.onChanged.addListener((changements) => {
  if (changements.ecranDemande && changements.ecranDemande.newValue) {
    ouvrirEcranDemande();
  }
});

AlbertI18n.pret.then(async () => {
  AlbertI18n.appliquer(document);
  document.getElementById("version").textContent = AlbertI18n.t("popup.version",
    { version: browser.runtime.getManifest().version });
  afficherStats();
  const { apiKey, apiBase, model, actif, ecranDemande } =
    await browser.storage.local.get(
      ["apiKey", "apiBase", "model", "actif", "ecranDemande"]);
  enService.actif = actif !== false;
  /* Ici et non dans leurs fichiers : ces listes s'appuient sur
     popup-site.js, qui doit être chargé. */
  afficherMotsIgnores();
  afficherSitesExclus();

  /* Une configuration existe dès qu'une clé ou une URL a été enregistrée :
     un endpoint local se passe de clé, mais ses modèles doivent quand même
     être chargés à l'ouverture. */
  if (!apiKey && !apiBase) {
    apiBaseInput.value = DEFAULT_API_BASE;
    annoncerDestinataire();
    afficherEcran("premiere");
  } else {
    enService.base = apiBase || DEFAULT_API_BASE;
    enService.modele = normalizeModelId(model || "");
    afficherEcran("accueil");
  }
  if (ecranDemande) ouvrirEcranDemande();
  if (ecran !== "premiere") await chargerConnexion();
});

/* --- Enregistrer la clé et l'URL --- */

let enregistrementEnCours = false;

const boutonEnregistrer = document.getElementById("save-btn");
let finMessageBouton = null;

function refuserSaisie(champ, cle) {
  const texte = AlbertI18n.t(cle);
  erreurChamp(champ.id, texte);
  champ.focus();
  /* Si le champ avait déjà le focus, rien d'autre ne le dirait. */
  annoncer(texte);
}

/* Remplace un moment l'intitulé du bouton. Vide : le rétablit. */
function messageBouton(texte, dureeMs) {
  clearTimeout(finMessageBouton);
  document.getElementById("save-etat").textContent = texte;
  boutonEnregistrer.classList.toggle("en-message", !!texte);
  if (dureeMs) finMessageBouton = setTimeout(() => messageBouton(""), dureeMs);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (enregistrementEnCours) return;

  const apiKey = apiKeyInput.value.trim();
  const apiBase = apiBaseInput.value.trim() || DEFAULT_API_BASE;
  document.getElementById("form-erreur").textContent = "";
  erreurChamp("api-base", "");
  if (!apiBaseAutorisee(apiBase)) {
    /* Le champ peut être replié : l'erreur porterait sur l'invisible. */
    deplierUrl(true);
    refuserSaisie(apiBaseInput, "popup.urlRefusee");
    return;
  }
  /* Un serveur local se passe de clé, pas Albert. */
  if (!apiKey && baseNette(apiBase) === DEFAULT_API_BASE) {
    refuserSaisie(apiKeyInput, "popup.cleVide");
    return;
  }

  enregistrementEnCours = true;
  boutonEnregistrer.setAttribute("aria-disabled", "true");
  messageBouton(AlbertI18n.t("popup.etatAttente"));
  annoncer(AlbertI18n.t("popup.etatAttente"));
  let reussi = false;
  try {
    reussi = await enregistrer(apiKey, apiBase);
  } finally {
    enregistrementEnCours = false;
    boutonEnregistrer.setAttribute("aria-disabled", "false");
    messageBouton("");
  }
  if (reussi && ecran === "connexion") {
    messageBouton(AlbertI18n.t("popup.enregistre"), DUREE_CONFIRMATION_MS);
    annoncer(AlbertI18n.t("popup.enregistre"));
  }
});

/* Vrai si la configuration a été enregistrée. */
async function enregistrer(apiKey, apiBase) {
  const depart = ecran;
  const premiere = depart === "premiere";
  const erreurFormulaire = document.getElementById("form-erreur");
  let model = modelSelect.value;

  /* Aucun modèle, ou clé ou serveur changés : vérifier la connexion avant
     d'enregistrer, sinon l'accueil annoncerait "Connecté" à tort.

     En cas d'échec, fetchModels a déjà donné le motif exact (clé
     refusée, erreur réseau, liste vide) : le remplacer par un message
     générique mettait la clé en cause à tort et rendait le vrai
     problème invisible. */
  if (!model || premiere || !estEnService(saisie()) || !estEnService(essayee)) {
    if (!(await fetchModels())) {
      /* Retour a annulé l'essai : rien à dire. */
      if (ecran !== depart) return false;
      if (etatServeur === "cle") apiKeyInput.focus();
      /* À la première ouverture, le bloc d'état est absent. */
      if (premiere) {
        const motif = texteEtat(etatServeur).join(". ");
        if (etatServeur === "cle") annoncer(motif);
        else erreurFormulaire.textContent = motif;
      }
      return false;
    }
    /* Garder le modèle choisi à l'écran si le nouveau serveur le sert. */
    if (model && [...modelSelect.options].some((o) => o.value === model)) {
      modelSelect.value = model;
      majLogoModele();
    }
    model = modelSelect.value;
  }

  if (!model) {
    erreurFormulaire.textContent = AlbertI18n.t("popup.aucunModele");
    return false;
  }

  try {
    await browser.storage.local.set({ apiKey, model, apiBase });
  } catch {
    erreurFormulaire.textContent = AlbertI18n.t("popup.echecEnregistrement");
    return false;
  }
  enService.cle = apiKey;
  enService.base = apiBase;
  enService.modele = model;
  if (premiere) {
    afficherEcran("accueil");
    document.getElementById("modifier").focus();
    /* Première configuration : dire quoi faire ensuite. Chromium (Manifest
       V3) n'injecte rien dans les pages ouvertes avant l'installation. */
    const debut = document.getElementById("debut");
    if (browser.runtime.getManifest().manifest_version === 3) {
      debut.textContent = AlbertI18n.t("popup.pretRecharger");
    }
    debut.hidden = false;
    annoncer(debut.textContent);
  } else {
    signalerServeur("connecte");
  }
  fetchAndShowLimits();
  return true;
}

/* --- Changer de modèle --- */

modelSelect.addEventListener("change", async () => {
  const modele = modelSelect.value;
  /* Avec une clé ou une URL pas encore enregistrée, le modèle partira
     avec elles. Sinon il est enregistré aussitôt, comme les réglages, à
     condition que la liste vienne bien du serveur en service. */
  if (modele && estEnService(saisie()) && estEnService(essayee)) {
    try {
      await browser.storage.local.set({ model: modele });
      enService.modele = modele;
      signalerServeur("connecte");
      confirmer("model-confirmation", AlbertI18n.t("popup.enregistre"));
    } catch {
      modelSelect.value = enService.modele;
      majLogoModele();
      confirmer("model-confirmation", AlbertI18n.t("popup.echecEnregistrement"));
    }
  }
  fetchAndShowLimits();
});
