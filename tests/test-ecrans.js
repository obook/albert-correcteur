/*
 * test-ecrans.js
 * Tests : écrans de la popup de configuration, état de la connexion et
 * enregistrement, dans Firefox, avec un bouchon pour browser.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { lancerSuite, verifier } = require("./aide-firefox");

const POPUP = path.join(__dirname, "..", "sources-commun",
  "popup-configuration", "popup.html");

/* L'URL ne répond pas : le chargement des modèles échoue aussitôt. */
const CONFIG = { apiBase: "http://127.0.0.1:9", apiKey: "sk-test",
  model: "openweight-medium" };
const STATS = { fautes: 2, depuis: 1765000000000 };

/* Une API dont chaque page de test règle la réponse : statut, délai et
   modèles servis. Elle publie un plafond et un usage du jour. */
const api = (reglages = {}) => `
const reponse = ${JSON.stringify({ statut: 200, delai: 0,
    modeles: ["openweight-medium"], ...reglages })};
window.fetch = async (url, { signal } = {}) => {
  const { statut, delai, modeles, html } = reponse;
  await new Promise((resolve, reject) => {
    setTimeout(resolve, delai);
    if (signal) signal.addEventListener("abort", () => reject(new Error("annulé")));
  });
  return { ok: statut === 200, status: statut, json: async () => {
    if (html) throw new SyntaxError("JSON.parse");
    return url.includes("/v1/usage")
      ? { data: [{ requests: 212, prompt_tokens: 1, completion_tokens: 1 }] }
      : { data: modeles.map((id) => ({ id, aliases: [], type: "text-generation",
          router_id: 1, model: id, limits: [{ type: "rpd", value: 1000 }] })) };
  } };
};`;

const page = (stockage, script = "") => fs.readFileSync(POPUP, "utf8").replace("<head>",
  `<head><base href="${pathToFileURL(POPUP).href}"><script>
${script}
const stockage = ${JSON.stringify(stockage)};
const ecouteurs = [];
window.browser = {
  i18n: { getUILanguage: () => "fr" },
  storage: {
    local: {
      get: async () => structuredClone(stockage),
      set: async (valeurs) => {
        if (window.ecritureImpossible) throw new Error("disque plein");
        Object.assign(stockage, valeurs);
      },
      remove: async (cle) => { delete stockage[cle]; },
    },
    onChanged: { addListener: (f) => ecouteurs.push(f) },
  },
  runtime: { getManifest: () => ({ version: "0" }) },
};
</script>`);

/* Un onglet ouvert sur une page où Auguste est chargé. */
const ONGLET = `Object.defineProperty(window, "browser", { configurable: true,
  set(valeur) {
    valeur.tabs = { query: async () => [{ id: 1 }],
      sendMessage: async (id, m) => m.type === "donnerSite" ? "exemple.gouv.fr" : null };
    Object.defineProperty(window, "browser", { value: valeur });
  } });`;

const pause = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

lancerSuite("=== Écrans de la popup ===", {
  vierge: page({}, api()),
  viergeRefusee: page({}, api({ statut: 401 })),
  viergePanne: page({}, api({ statut: 503 })),
  viergeLente: page({}, api({ delai: 5000 })),
  panne: page({ ...CONFIG, stats: STATS }),
  horsLigne: page(CONFIG,
    `Object.defineProperty(navigator, "onLine", { value: false });`),
  retablie: page({ ...CONFIG, stats: STATS }, api({ statut: 503 })),
  refusee: page(CONFIG, api({ statut: 403 })),
  portail: page(CONFIG, api({ html: true })),
  enService: page({ ...CONFIG, stats: STATS,
    ignoredWords: ["Zoé", "Élysée", "Chorus"] },
  api({ modeles: ["openweight-medium", "openweight-large"] })),
  modeleAbsent: page({ ...CONFIG, model: "mon-modele" },
    api({ modeles: ["alpha", "beta"] })),
  modeleAutreServeur: page({ ...CONFIG, model: "openai/gpt-oss-120b" },
    api({ modeles: ["mistral", "openai/gpt-oss-120b"] })),
  modeleDisparu: page({ ...CONFIG, model: "openweight-disparu" }, api()),
  arretee: page({ ...CONFIG, actif: false }, ONGLET + api()),
  demandee: page({ ...CONFIG, ecranDemande: "connexion" }, api()),
  gain: page({ ...CONFIG, stats: { ...STATS, fautes: 396 } }, api()),
  site: page(CONFIG, ONGLET + api()),
  siteExclu: page({ ...CONFIG, sitesExclus: ["rh.exemple.gouv.fr"] }, ONGLET + api()),
}, async ({ ouvrir, lire, centre, souris }, pages) => {
  const visible = (id) => lire(`document.getElementById("${id}").offsetHeight > 0`);
  const texte = (id) => lire(`document.getElementById("${id}").textContent`);
  const etat = async () => [await texte("etat-titre"), await texte("etat-detail")];
  const focus = () => lire("document.activeElement.id");
  /* Vrai si les deux blocs sont affichés, le premier au-dessus du second. */
  const ordre = (haut, bas) => lire(`(() => {
    const [h, b] = ["${haut}", "${bas}"].map((id) =>
      document.getElementById(id).getBoundingClientRect());
    return h.height > 0 && b.height > 0 && h.bottom <= b.top;
  })()`);
  const saisir = (id, valeur) => lire(`(() => {
    const champ = document.getElementById("${id}");
    champ.value = ${JSON.stringify(valeur)};
    return champ.dispatchEvent(new Event("input"));
  })()`);
  /* Ce que le bouton d'enregistrement montre à l'écran. */
  const bouton = () => lire(`document.getElementById("save-btn").innerText.trim()`);
  const cliquer = async (id, ms) => {
    await souris(await centre("#" + id));
    await pause(ms);
  };
  const charger = async (nom) => {
    await ouvrir(pages[nom]);
    await pause();
  };
  const choisirModele = async (id) => {
    await lire(`(modelSelect.value = "${id}",
      modelSelect.dispatchEvent(new Event("change")), 1)`);
    await pause();
  };

  /* --- Première ouverture --- */
  await charger("vierge");
  verifier("rien de configuré : la clé, sans modèle ni état",
    [await visible("api-key"), await visible("model"),
      await visible("ecran-accueil"), await visible("etat")],
    [true, false, false, false]);
  verifier("l'URL est repliée", await visible("api-base"), false);
  await cliquer("save-btn");
  verifier("clé vide : demandée sans appel au serveur",
    [await texte("api-key-erreur"), await focus(), await lire(`"apiKey" in stockage`)],
    ["Collez d'abord votre clé de l'API.", "api-key", false]);
  await saisir("api-key", "s");
  verifier("l'erreur disparaît dès la saisie", [await visible("api-key-erreur"),
    await lire(`apiKeyInput.getAttribute("aria-invalid")`)], [false, "false"]);

  verifier("le destinataire est annoncé avant la clé",
    [await visible("ligne-destinataire"), await texte("destinataire")],
    [true, "albert.api.etalab.gouv.fr"]);
  verifier("sans choix enregistré, le thème suit le système",
    await lire(`[document.querySelector('input[name="theme"]:checked').value,
      (document.documentElement.dataset.theme === "dark")
        === matchMedia("(prefers-color-scheme: dark)").matches]`), ["auto", true]);

  await cliquer("autre-serveur");
  await saisir("api-base", "http://localhost:4000");
  verifier("le destinataire suit l'adresse saisie", await texte("destinataire"),
    "localhost:4000");
  verifier("un clic montre l'URL", [await visible("api-base"),
    await lire(`document.getElementById("autre-serveur").getAttribute("aria-expanded")`)],
  [true, "true"]);
  await saisir("api-base", "serveur.fr");
  await cliquer("autre-serveur");
  await cliquer("save-btn");
  verifier("URL refusée alors qu'elle est repliée : elle se déplie",
    [(await texte("api-base-erreur")).startsWith("URL refusée"), await visible("api-base"),
      await focus()], [true, true, "api-base"]);

  await saisir("api-base", "https://albert.api.etalab.gouv.fr");
  await saisir("api-key", "sk-neuve");
  await cliquer("save-btn");
  verifier("connexion réussie : l'accueil s'affiche",
    [await visible("ecran-accueil"), await etat()],
    [true, ["Connecté", "Modèle : Équilibré"]]);
  verifier("et dit quoi faire ensuite",
    [(await texte("debut")).startsWith("Écrivez un texte"), await visible("debut")],
    [true, true]);
  verifier("la configuration est enregistrée",
    await lire("[stockage.model, stockage.apiKey]"), ["openweight-medium", "sk-neuve"]);

  await charger("viergeLente");
  await saisir("api-key", "sk-neuve");
  await cliquer("save-btn");
  verifier("connexion lente : le bouton le dit", await bouton(),
    "Connexion en cours");

  await charger("viergePanne");
  await saisir("api-key", "sk-neuve");
  await cliquer("save-btn");
  verifier("panne à la première ouverture : motif au-dessus du bouton",
    [await texte("form-erreur"), await bouton()],
    ["Albert ne répond pas. Réessayez plus tard. Erreur API (503)",
      "Connecter Auguste"]);

  await charger("viergeRefusee");
  await saisir("api-key", "sk-fausse");
  await cliquer("save-btn");
  verifier("clé refusée : motif, focus sur le champ, rien d'enregistré",
    [await texte("api-key-erreur"), await focus(), await lire(`"apiKey" in stockage`),
      await lire(`document.getElementById("api-key").getAttribute("aria-invalid")`)],
    ["Clé refusée. Vérifiez la clé de l'API.", "api-key", false, "true"]);
  verifier("clé refusée : annoncée même si le champ a déjà le focus",
    await texte("annonce"), "Clé refusée. Vérifiez la clé de l'API.");

  /* --- États de la connexion --- */
  await charger("panne");
  verifier("panne : l'état passe devant le bilan, à l'écran et à la lecture",
    [await ordre("etat", "stats"), await lire(`document.getElementById("etat")
      .compareDocumentPosition(document.getElementById("stats"))
      === Node.DOCUMENT_POSITION_FOLLOWING`)], [true, true]);
  verifier("panne : le serveur est nommé, avec le motif", await etat(),
    ["127.0.0.1:9 ne répond pas", "Vos réglages sont conservés. Erreur réseau."]);
  verifier("panne : Réessayer et Modifier",
    [await visible("reessayer"), await visible("modifier")], [true, true]);
  await lire("(window.ecritureImpossible = true, 1)");
  await cliquer("marche");
  verifier("panne et écriture impossible : l'échec est dit quand même",
    await texte("etat-detail"), "Le changement n'a pas pu être enregistré.");

  await charger("horsLigne");
  verifier("réseau coupé : le serveur n'est pas mis en cause",
    [(await etat())[0], await visible("reessayer")], ["Connexion impossible", true]);

  await charger("portail");
  verifier("réponse qui n'est pas du JSON : l'URL est mise en cause", await etat(),
    ["Connexion impossible",
      "Ce serveur n'a pas donné la réponse attendue. Vérifiez l'URL."]);

  await charger("retablie");
  verifier("erreur 503 : panne, avec le code", await etat(),
    ["127.0.0.1:9 ne répond pas", "Vos réglages sont conservés. Erreur API (503)"]);
  await lire("(reponse.statut = 200, reponse.delai = 800, 1)");
  await cliquer("reessayer");
  verifier("Réessayer : l'état reste devant le bilan pendant l'essai",
    [(await etat())[0], await ordre("etat", "stats")], ["Connexion en cours", true]);
  await pause(800);
  verifier("Réessayer rétablit la connexion et garde le focus",
    [(await etat())[0], await visible("reessayer"), await focus(),
      await ordre("stats", "etat")], ["Connecté", false, "modifier", true]);

  await charger("refusee");
  verifier("clé refusée : ce n'est pas une panne",
    [(await etat())[0], await visible("reessayer")], ["Clé refusée", false]);
  await cliquer("modifier");
  verifier("clé refusée : Modifier mène au champ de la clé", await focus(), "api-key");

  await charger("arretee");
  verifier("à l'arrêt : aucun texte envoyé, ni ligne du site ni mode d'emploi",
    [await etat(), await visible("modifier"), await visible("site"),
      await visible("debut")],
    [["À l'arrêt", "Aucun texte n'est envoyé."], true, false, false]);
  await lire("(window.ecritureImpossible = true, 1)");
  await cliquer("marche");
  verifier("écriture impossible : l'interrupteur ne ment pas",
    await etat(), ["À l'arrêt", "Le changement n'a pas pu être enregistré."]);
  await lire("(window.ecritureImpossible = false, 1)");
  await cliquer("marche");
  verifier("remis en marche : le mode d'emploi revient", await visible("debut"), true);

  /* --- Modèle --- */
  await charger("modeleAutreServeur");
  verifier("autre serveur : le modèle garde son nom et reste choisi",
    [await etat(), await lire("modelSelect.value"), await lire("stockage.model")],
    [["Connecté", "Modèle : openai/gpt-oss-120b"], "openai/gpt-oss-120b",
      "openai/gpt-oss-120b"]);

  await charger("modeleAbsent");
  verifier("modèle enregistré absent du serveur : pas de Connecté",
    await etat(), ["Modèle indisponible", "Choisissez un autre modèle."]);
  await cliquer("modifier");
  await choisirModele("beta");
  verifier("un modèle choisi est enregistré aussitôt",
    [await lire("stockage.model"), (await etat())[0], await texte("model-confirmation")],
    ["beta", "Connecté", "Enregistré"]);

  await lire("(window.ecritureImpossible = true, 1)");
  await choisirModele("alpha");
  verifier("écriture impossible : le modèle en service revient",
    [await lire("modelSelect.value"), await lire("enService.modele"),
      await texte("model-confirmation")],
    ["beta", "beta", "Le changement n'a pas pu être enregistré."]);

  await charger("modeleDisparu");
  verifier("modèle disparu : son remplaçant est enregistré, pas seulement montré",
    [await lire("stockage.model"), await etat()],
    ["openweight-medium", ["Connecté", "Modèle : Équilibré"]]);

  /* --- Écran Connexion --- */
  await charger("demandee");
  verifier("la notification de panne ouvre le choix du modèle, une seule fois",
    [await visible("model"), await lire(`"ecranDemande" in stockage`)], [true, false]);
  await cliquer("retour");
  verifier("et Retour mène à l'accueil", await visible("ecran-accueil"), true);
  await cliquer("reglages");
  await lire(`(stockage.ecranDemande = "connexion",
    ecouteurs.forEach((f) => f({ ecranDemande: { newValue: "connexion" } })), 1)`);
  await pause();
  verifier("la popup déjà ouverte obéit aussi à la notification",
    [await visible("model"), await visible("langues"),
      await lire(`"ecranDemande" in stockage`)], [true, false, false]);

  await charger("enService");
  verifier("ouverture normale : rien d'annoncé", await texte("annonce"), "");
  verifier("ouverture normale : le bilan, puis l'état et l'usage du jour",
    [await ordre("stats", "etat"), await ordre("etat", "usage")], [true, true]);
  verifier("l'accueil ne répète pas le destinataire",
    await visible("ligne-destinataire"), false);
  verifier("usage du jour en jauge et en toutes lettres", await lire(`[
    document.getElementById("usage-jauge").value,
    document.getElementById("usage-jauge").max,
    document.getElementById("usage-texte").textContent.replace(/\\s/g, " ")]`),
  [212, 1000, "212 requêtes sur 1 000"]);
  await lire("(fetchAndShowLimits(), fetchAndShowLimits(), 1)");
  await pause();
  verifier("deux lectures des limites croisées : une seule est affichée",
    await lire(`document.querySelectorAll("#limits-info .tier-section-title").length`), 2);
  verifier("usage au singulier", await lire(`(afficherJauge(1, 1000),
    document.getElementById("usage-texte").textContent.replace(/\\s/g, " "))`),
  "1 requête sur 1 000");
  await cliquer("modifier");
  verifier("Modifier ouvre la connexion, URL visible, focus sur Retour",
    [await visible("api-base"), await visible("model"),
      await visible("ecran-accueil"), await focus()],
    [true, true, false, "retour"]);
  verifier("limites du compte : repliées, sans sigle", await lire(`[
    document.getElementById("limits-section").open,
    [...document.querySelectorAll("#limits-info .limit-row")]
      .map((l) => l.textContent.replace(/\\s/g, " "))]`),
  [false, ["Requêtes / jour1 000", "Requêtes / jour212 / 1 000", "Tokens / jour2"]]);
  verifier("le modèle se lit en clair, son identifiant dessous",
    [await lire("modelSelect.selectedOptions[0].textContent"), await texte("model-id")],
    ["Équilibré (recommandé)", "openweight-medium"]);
  await cliquer("refresh-models");
  verifier("rechargement : nombre de modèles, à l'écran et annoncé",
    [await texte("model-confirmation"), await texte("annonce")],
    ["2 modèles disponibles", "2 modèles disponibles"]);
  await choisirModele("openweight-large");
  await cliquer("retour");
  verifier("le modèle choisi survit à Retour",
    [await lire("stockage.model"), await etat()],
    ["openweight-large", ["Connecté", "Modèle : Approfondi"]]);

  await cliquer("modifier");
  await saisir("api-base", "http://127.0.0.1:4000");
  await cliquer("refresh-models");
  verifier("saisie vérifiée mais pas enregistrée : l'état le dit", await etat(),
    ["Connexion vérifiée", "Enregistrez pour utiliser 127.0.0.1:4000."]);
  await saisir("api-base", "http://127.0.0.1:9");
  await choisirModele("openweight-medium");
  verifier("un modèle listé par un autre serveur n'est pas enregistré",
    await lire("stockage.model"), "openweight-large");
  await saisir("api-base", "http://127.0.0.1:4000");
  await cliquer("retour");
  verifier("Retour abandonne la saisie, le dit et rend le focus",
    [await lire(`document.getElementById("api-base").value`),
      await texte("etat-detail"), await focus()],
    ["http://127.0.0.1:9", "Modifications non enregistrées, abandonnées.", "modifier"]);

  await cliquer("modifier");
  await saisir("api-base", "http://127.0.0.1:4000");
  await lire("(reponse.delai = 700, 1)");
  await cliquer("save-btn", 100);
  await cliquer("retour", 1800);
  verifier("Retour pendant l'enregistrement : rien n'est enregistré",
    [await lire("stockage.apiBase"), (await etat())[0], await lire("enService.base")],
    ["http://127.0.0.1:9", "Connecté", "http://127.0.0.1:9"]);

  await cliquer("modifier");
  await saisir("api-key", "sk-fausse");
  await lire("(reponse.statut = 401, 1)");
  await cliquer("save-btn", 100);
  await lire("(reponse.statut = 200, 1)");
  await cliquer("retour", 1800);
  verifier("un refus arrivé après Retour ne met pas en cause la bonne clé",
    [await lire("stockage.apiKey"), (await etat())[0]], ["sk-test", "Connecté"]);

  await cliquer("modifier");
  await saisir("api-base", "http://127.0.0.1:5000");
  await cliquer("save-btn", 100);
  await cliquer("refresh-models", 1800);
  verifier("Recharger pendant l'enregistrement ne l'annule pas",
    await lire("stockage.apiBase"), "http://127.0.0.1:5000");
  await lire("(reponse.delai = 0, window.ecritureImpossible = true, 1)");
  await saisir("api-base", "http://127.0.0.1:4000");
  await cliquer("save-btn");
  verifier("écriture impossible : l'enregistrement le dit",
    [await texte("form-erreur"), await lire("enService.base")],
    ["Le changement n'a pas pu être enregistré.", "http://127.0.0.1:5000"]);
  await lire("(window.ecritureImpossible = false, 1)");
  await cliquer("save-btn");
  verifier("enregistrer : le bouton le confirme", [await bouton(), (await etat())[0]],
    ["Enregistré", "Connecté"]);
  await pause(2600);
  verifier("puis reprend son intitulé", await bouton(), "Enregistrer");
  await saisir("api-key", "sk-fausse");
  await lire("(reponse.statut = 401, 1)");
  await cliquer("save-btn");
  verifier("une nouvelle clé refusée n'est pas enregistrée",
    [await lire("stockage.apiKey"), (await etat())[0]], ["sk-test", "Clé refusée"]);
  await lire("(reponse.statut = 200, 1)");
  await cliquer("retour");
  await cliquer("modifier");
  verifier("un autre serveur enregistré reste en service",
    [await lire("stockage.apiBase"), await etat()],
    ["http://127.0.0.1:4000", ["Connecté", "127.0.0.1:4000"]]);

  /* --- Réglages --- */
  await charger("enService");
  verifier("l'accueil ne montre aucun réglage", await visible("langues"), false);
  verifier("la version est à côté du nom", [await texte("titre"), await visible("version")],
    ["Auguste 0", true]);
  await cliquer("reglages");
  verifier("Réglages : la liste, focus sur Retour",
    [await visible("langues"), await focus()], [true, "retour"]);
  verifier("mots ignorés : total et ordre alphabétique", [await texte("mots-total"),
    await lire(`[...document.querySelectorAll("#ignored-words .etiquette")]
      .map((e) => e.firstChild.textContent)`)],
  ["3 mots", ["Chorus", "Élysée", "Zoé"]]);
  const retirer = async (n) => {
    await lire(`(document.querySelectorAll("#ignored-words button")[${n}].click(), 1)`);
    await pause();
  };
  await retirer(1);
  verifier("retirer un mot : focus sur le suivant",
    await lire(`document.activeElement.getAttribute("aria-label")`),
    "Ne plus ignorer : Zoé");
  await retirer(0);
  await retirer(0);
  verifier("liste vide : focus sur son titre",
    [await lire("stockage.ignoredWords"), await focus()], [[], "mots-libelle"]);
  await lire(`(document.querySelector('input[name="langue"][value="en"]').click(), 1)`);
  await pause();
  verifier("la langue est enregistrée", await lire("stockage.langue"), "en");

  await cliquer("reset-stats");
  verifier("remise à zéro : demande confirmation, focus sur Annuler",
    [await visible("reset-confirmer"), await focus(), await lire(`"stats" in stockage`)],
    [true, "reset-annuler", true]);
  await cliquer("reset-annuler");
  verifier("Annuler garde le bilan",
    [await lire(`"stats" in stockage`), await focus()], [true, "reset-stats"]);
  await cliquer("reset-stats");
  await cliquer("reset-confirmer");
  await cliquer("retour");
  verifier("Confirmer : le bilan laisse place au mode d'emploi",
    [await lire(`"stats" in stockage`), await visible("stats"), await visible("debut"),
      await focus()], [false, false, true, "reglages"]);

  /* --- Ce site --- */
  verifier("site inconnu : pas de ligne", await visible("site"), false);
  await charger("siteExclu");
  await cliquer("reglages");
  verifier("les sites exclus sont listés dès l'ouverture",
    await lire(`[...document.querySelectorAll("#sites-exclus .etiquette")]
      .map((e) => e.firstChild.textContent)`), ["rh.exemple.gouv.fr"]);
  await charger("site");
  const surSite = async () => [await texte("site-nom"), await lire(
    `document.getElementById("site-marche").getAttribute("aria-checked")`),
  await lire("stockage.sitesExclus ?? null")];
  verifier("le site ouvert est vérifié par défaut", await surSite(),
    ["exemple.gouv.fr", "true", null]);
  await cliquer("site-marche");
  verifier("un clic l'exclut, et la ligne le dit",
    [await surSite(), await visible("site-coupe")],
    [["exemple.gouv.fr", "false", ["exemple.gouv.fr"]], true]);
  await cliquer("reglages");
  await lire(`(document.querySelector("#sites-exclus button").click(), 1)`);
  await pause();
  verifier("Réglages permet de le vérifier de nouveau",
    [await surSite(), await visible("rang-sites")],
    [["exemple.gouv.fr", "true", []], false]);

  /* --- Soutien --- */
  await cliquer("retour");
  await cliquer("soutenir");
  const soutien = () => lire(`[document.querySelector(".soutien-qr").offsetHeight > 0,
    document.querySelector(".soutien a").href,
    document.getElementById("soutien-bilan").offsetHeight > 0]`);
  verifier("Soutenir le projet : lien PayPal et QR code, sans bilan à vanter",
    [await soutien(), await focus()],
    [[true, "https://paypal.me/obooklage", false], "retour"]);
  await charger("gain");
  await cliquer("soutenir");
  verifier("à partir d'une heure économisée, le bilan appuie la demande",
    [(await soutien())[2], (await texte("soutien-bilan")).replace(/\s/g, " ")],
    [true, "Auguste vous a déjà économisé environ 1 h 6 min de relecture."]);
});
