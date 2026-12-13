/*
 * contrat-api-albert.js
 * Contrat : l'API d'Albert sert-elle encore ce dont l'extension dépend ?
 *
 * Les tests unitaires simulent les réponses d'Albert : ils restent au
 * vert quand Albert change son format. En décembre 2026, l'API 0.9.6 a
 * retiré les plafonds de /v1/me sans qu'aucun test ne le voie. Ce script
 * lit le schéma public (openapi.json, sans clé) et vérifie les routes,
 * paramètres et champs que le code utilise.
 *
 * Il interroge le réseau : il ne fait pas partie de run-all.sh, pour
 * qu'une panne d'Albert ne bloque pas une release. La CI le lance chaque
 * semaine (.github/workflows/contrat-api.yml).
 *
 * Usage : node tests/contrat-api-albert.js [URL de l'API]
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const API = (process.argv[2] || "https://albert.api.etalab.gouv.fr").replace(/\/+$/, "");

let echecs = 0;
function verifier(intitule, ok) {
  console.log(`  ${ok ? "OK   " : "ÉCHEC"} ${intitule}`);
  if (!ok) echecs++;
}

(async () => {
  const reponse = await fetch(`${API}/openapi.json`, { signal: AbortSignal.timeout(30000) });
  if (!reponse.ok) {
    console.error(`openapi.json indisponible : HTTP ${reponse.status}`);
    process.exit(2);
  }
  const schema = await reponse.json();
  const composants = (schema.components && schema.components.schemas) || {};
  console.log(`API ${API}, version ${schema.info && schema.info.version}\n`);

  /* Schéma référencé ($ref), ou le schéma lui-même. */
  const resoudre = (s) => (s && s.$ref ? composants[s.$ref.split("/").pop()] : s) || {};
  const champs = (s) => Object.keys(resoudre(s).properties || {});
  const operation = (chemin, methode = "get") =>
    (schema.paths[chemin] || {})[methode];
  const reponse200 = (op) => {
    const contenu = op && op.responses && op.responses["200"]
      && op.responses["200"].content && op.responses["200"].content["application/json"];
    return contenu ? resoudre(contenu.schema) : {};
  };
  const elementDe = (s, champ) => resoudre((resoudre(s).properties || {})[champ]?.items);
  const contient = (liste, attendus) => attendus.every((c) => liste.includes(c));

  /* Plafonds du compte : popup-limits.js et service-limites.js. */
  const limites = operation("/v1/limits");
  verifier("GET /v1/limits existe", Boolean(limites));
  const modeleLimites = elementDe(reponse200(limites), "data");
  verifier("/v1/limits : data[] porte model, router_id et limits",
    contient(champs(modeleLimites), ["model", "router_id", "limits"]));
  const limite = elementDe(modeleLimites, "limits");
  verifier("/v1/limits : limits[] porte type et value", contient(champs(limite), ["type", "value"]));
  const types = resoudre((resoudre(limite).properties || {}).type).enum || [];
  verifier("/v1/limits : types rpm, rpd, tpm et tpd", contient(types, ["rpm", "rpd", "tpm", "tpd"]));

  /* Usage du jour : popup-limits.js (fetchDailyUsageForModel). */
  const usage = operation("/v1/usage");
  verifier("GET /v1/usage existe", Boolean(usage));
  const parametres = ((usage && usage.parameters) || []).map((p) => p.name);
  verifier("/v1/usage : paramètres start_time, end_time et model",
    contient(parametres, ["start_time", "end_time", "model"]));
  verifier("/v1/usage : data[] porte requests, prompt_tokens et completion_tokens",
    contient(champs(elementDe(reponse200(usage), "data")),
      ["requests", "prompt_tokens", "completion_tokens"]));

  /* Modèles et alias : popup-models.js, model-aliases.js. */
  const modeles = operation("/v1/models");
  verifier("GET /v1/models existe", Boolean(modeles));
  verifier("/v1/models : data[] porte id, aliases et created",
    contient(champs(elementDe(reponse200(modeles), "data")), ["id", "aliases", "created"]));

  /* Vérification, reformulation et traduction : service-api.js. */
  verifier("POST /v1/chat/completions existe", Boolean(operation("/v1/chat/completions", "post")));

  console.log(echecs ? `\n${echecs} écart(s) avec le contrat` : "\nContrat respecté");
  process.exit(echecs ? 1 : 0);
})().catch((err) => {
  console.error("Contrat non vérifiable :", err.message);
  process.exit(2);
});
