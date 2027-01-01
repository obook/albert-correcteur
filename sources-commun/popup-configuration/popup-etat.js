/*
 * popup-etat.js - Écrans de la popup et état de la connexion.
 *
 * L'état dit si le serveur a accepté la clé au dernier chargement des
 * modèles. À l'arrêt, l'écran d'accueil le remplace par "À l'arrêt".
 *
 * Dépendances :
 *   - util/i18n.js, util/model-aliases.js (DEFAULT_API_BASE)
 *   - popup-status.js (erreurChamp)
 *   - popup-models.js (modelLabel), chargé après, appelé à l'affichage
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

/* Écran affiché : premiere, accueil, reglages, connexion ou soutien. */
let ecran = "accueil";

/* attente, connecte, modele, cle, panne ou erreur, avec le motif d'un
   échec. S'y ajoute "arret", propre à l'affichage de l'accueil. */
let etatServeur = "attente";
let motifServeur = "";

/* Configuration enregistrée. */
const enService = { actif: true, cle: "", base: DEFAULT_API_BASE, modele: "" };

/* Clé et adresse du dernier essai, parfois saisies mais pas enregistrées. */
const essayee = { cle: "", base: DEFAULT_API_BASE };

const boutonMarche = document.getElementById("marche");

const baseNette = (url) => url.replace(/\/+$/, "");

/* Clé et adresse à l'écran, prêtes pour un appel. */
function saisie() {
  return {
    cle: document.getElementById("api-key").value.trim(),
    base: baseNette(document.getElementById("api-base").value.trim()
      || DEFAULT_API_BASE),
  };
}

/* Vrai si cette clé et cette adresse sont celles enregistrées. */
function estEnService({ cle, base }) {
  return cle === enService.cle && base === baseNette(enService.base);
}

function hoteApi(base) {
  try {
    return new URL(base).host;
  } catch {
    return base;
  }
}

/* Titre et détail du bloc d'état. */
function texteEtat(etat) {
  const t = AlbertI18n.t;
  const hote = hoteApi(essayee.base);
  switch (etat) {
    case "connecte":
      if (!estEnService(essayee)) {
        return [t("popup.etatVerifie"), t("popup.etatVerifieAide", { serveur: hote })];
      }
      return [t("popup.etatConnecte"), ecran === "accueil"
        ? t("popup.etatConnecteAide", { modele: modelLabel(enService.modele) }) : hote];
    case "modele":
      return [t("popup.etatModele"), t("popup.etatModeleAide")];
    case "arret":
      return [t("popup.etatArret"), t("popup.etatArretAide")];
    case "cle":
      return [t("popup.etatCle"), t("popup.etatCleAide")];
    case "panne":
      return [t("popup.etatPanne", {
        serveur: essayee.base === DEFAULT_API_BASE ? "Albert" : hote }),
      /* À la première ouverture, il n'y a encore rien à conserver. */
      t(ecran === "premiere" ? "popup.plusTard" : "popup.etatPanneAide")
        + " " + motifServeur];
    case "erreur":
      return [t("popup.etatErreur"), motifServeur];
    default:
      return [t("popup.etatAttente"), hote];
  }
}

/* Texte qui remplace un moment le détail de l'état sur l'accueil. Une
   panne ou une clé refusée passe avant, sauf si la note est urgente. */
let noteEtat = "";
let noteUrgente = false;
let finNote = null;

function noterEtat(texte, urgente = false) {
  clearTimeout(finNote);
  noteEtat = texte;
  noteUrgente = urgente;
  finNote = setTimeout(() => { noteEtat = ""; afficherEtat(); }, 5000);
  afficherEtat();
}

function afficherEtat() {
  const etat = ecran === "accueil" && !enService.actif ? "arret" : etatServeur;
  const [titre, detail] = texteEtat(etat);
  const sansProbleme = ["attente", "connecte", "arret"].includes(etat);
  const bloc = document.getElementById("etat");
  bloc.dataset.etat = etat;
  /* Un nouvel essai ne déplace pas le bloc : son résultat décidera. */
  if (etat !== "attente") bloc.classList.toggle("devant", !sansProbleme);
  document.getElementById("etat-titre").textContent = titre;
  document.getElementById("etat-detail").textContent =
    (ecran === "accueil" && (sansProbleme || noteUrgente) && noteEtat) || detail;
  document.getElementById("reessayer").hidden =
    etat !== "panne" && etat !== "erreur";

  erreurChamp("api-key",
    etatServeur === "cle" ? texteEtat("cle").join(". ") : "");

  boutonMarche.setAttribute("aria-checked", String(enService.actif));
}

/**
 * Retient le résultat du dernier échange avec le serveur.
 *
 * @param {string} etat - Voir etatServeur.
 * @param {string} [motif] - Raison exacte de l'échec.
 */
function signalerServeur(etat, motif = "") {
  etatServeur = etat;
  motifServeur = motif;
  afficherEtat();
}

function afficherEcran(nom) {
  ecran = nom;
  for (const el of document.querySelectorAll("[data-ecrans]")) {
    el.hidden = !el.dataset.ecrans.split(" ").includes(nom);
  }
  /* À la première ouverture, l'URL reste repliée tant qu'on ne la
     demande pas. Ailleurs, elle est toujours visible. */
  document.getElementById("champ-url").hidden = nom === "premiere"
    && document.getElementById("autre-serveur").getAttribute("aria-expanded") !== "true";
  window.scrollTo(0, 0);
  afficherEtat();
}
