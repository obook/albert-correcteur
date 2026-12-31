/*
 * test-limits-display.js
 * Tests : la section "Limites du compte" est bien révélée après un
 * appel réussi à /v1/me, et reste masquée quand l'endpoint
 * répond en erreur.
 *
 * La source popup-limits.js est chargée telle quelle, jamais recopiée.
 * Le bug corrigé ici venait de l'attribut hidden posé sur la section :
 * la règle UA [hidden] est en !important, donc style.display = "block"
 * ne la révélait plus.
 *
 * Auteur : O. Booklage
 * Date : août 2026
 * Licence : MIT
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");
require("./aide-i18n");

/* ---------------------------------------------------------------
 * DOM minimal
 * --------------------------------------------------------------- */

function elementFactice() {
  return {
    hidden: false,
    className: "",
    textContent: "",
    value: "",
    style: {},
    enfants: [],
    appendChild(e) { this.enfants.push(e); },
    addEventListener() {},
  };
}

/**
 * Charge popup-limits.js avec un DOM et un fetch factices.
 *
 * @param {Object} reponses - Map { chemin -> {ok, body} } pour fetch.
 * @returns {{fetchAndShowLimits: Function, elements: Object}}
 */
function chargerPopupLimits(reponses) {
  const racine = path.join(__dirname, "..", "sources-commun");
  const alias = fs.readFileSync(
    path.join(racine, "util", "model-aliases.js"), "utf8"
  );
  /* popup-etat.js fournit saisie(). */
  const limits = ["popup-etat.js", "popup-limits.js"].map((f) => fs.readFileSync(
    path.join(racine, "popup-configuration", f), "utf8")).join("\n");

  const elements = {};
  for (const id of ["limits-section", "limits-info", "api-key", "api-base", "model"]) {
    elements[id] = elementFactice();
  }
  const document = {
    getElementById(id) {
      if (!elements[id]) elements[id] = elementFactice();
      return elements[id];
    },
    createElement: () => elementFactice(),
  };

  const appels = [];
  const entetes = [];
  const fetchFactice = async (url, opts) => {
    appels.push(url);
    entetes.push((opts && opts.headers) || {});
    const sansRequete = url.split("?")[0];
    const chemin = Object.keys(reponses).find((c) => sansRequete.endsWith(c));
    if (!chemin) return { ok: false, status: 404 };
    const r = reponses[chemin];
    const body = typeof r.body === "function" ? r.body(url) : r.body;
    return { ok: r.ok !== false, status: r.status || 200, json: async () => body };
  };

  const usine = new Function(
    "document", "fetch",
    alias + "\n" + limits
    + "\nreturn { fetchAndShowLimits, listerModelesApi, modelNames,"
    + " fetchDailyUsageForModel };"
  );
  return { ...usine(document, fetchFactice), elements, appels, entetes };
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  return fn().then(() => {
    console.log(`  ✓ ${name}`);
    passed++;
  }).catch((e) => {
    console.log(`  ✗ ${name}`);
    console.log(`    ${e.message}`);
    failed++;
  });
}

async function main() {
  console.log("Affichage des limites du compte :");

  await test("Section révélée après une réponse valide", async () => {
    const { fetchAndShowLimits, elements } = chargerPopupLimits({
      "/v1/me": {
        body: {
          limits: [
            { router_id: 1, type: "rpm", value: 10 },
            { router_id: 1, type: "rpd", value: 1000 },
          ],
        },
      },
      "/v1/models": { body: { data: [] } },
      "/v1/usage": { body: { data: [] } },
    });
    elements["api-key"].value = "sk-test";
    elements["model"].value = "openweight-large";

    await fetchAndShowLimits();

    assert.strictEqual(elements["limits-section"].hidden, false,
      "la section doit être révélée");
    assert.ok(elements["limits-info"].enfants.length >= 2,
      "les lignes de quota doivent être ajoutées");
  });

  await test("Albert 0.9.6 : plafonds lus sur /v1/limits", async () => {
    const { fetchAndShowLimits, elements } = chargerPopupLimits({
      "/v1/limits": {
        body: {
          data: [{
            router_id: 9, model: "gpt-oss-120b",
            limits: [
              { type: "rpm", value: 50, remaining: 49 },
              { type: "rpd", value: 5000, remaining: 4900 },
            ],
          }],
        },
      },
      "/v1/me": { body: { id: 1, email: "x" } },
      "/v1/models": {
        body: { data: [{ id: "gpt-oss-120b", created: 1, aliases: ["openweight-large"] }] },
      },
      "/v1/usage": { body: { data: [] } },
    });
    elements["api-key"].value = "sk-test";
    elements["model"].value = "openweight-large";

    await fetchAndShowLimits();

    assert.strictEqual(elements["limits-section"].hidden, false);
    const textes = elements["limits-info"].enfants.map((e) => e.textContent
      || (e.enfants || []).map((x) => x.textContent).join(" "));
    assert.ok(textes.some((t) => t === AlbertI18n.t("limites.plafondsModele")),
      "les plafonds doivent être ceux du modèle choisi : " + textes.join(" | "));
  });

  await test("Motif affiché si /v1/me échoue", async () => {
    const { fetchAndShowLimits, elements } = chargerPopupLimits({
      "/v1/me": { ok: false, status: 503, body: {} },
    });
    elements["api-key"].value = "sk-test";
    elements["limits-section"].hidden = true;

    await fetchAndShowLimits();

    assert.strictEqual(elements["limits-section"].hidden, false);
    assert.ok(elements["limits-info"].textContent.includes("503"),
      "le code HTTP doit apparaître");
  });

  await test("Clé refusée : section masquée, le bloc d'état le dit déjà", async () => {
    const { fetchAndShowLimits, elements } = chargerPopupLimits({
      "/v1/me": { ok: false, status: 401, body: {} },
    });
    elements["api-key"].value = "sk-test";

    await fetchAndShowLimits();

    assert.strictEqual(elements["limits-section"].hidden, true);
  });

  await test("Endpoint sans /v1/me : message dédié, pas d'erreur", async () => {
    const { fetchAndShowLimits, elements } = chargerPopupLimits({});
    elements["api-key"].value = "sk-test";
    elements["limits-section"].hidden = true;

    await fetchAndShowLimits();

    assert.strictEqual(elements["limits-section"].hidden, false);
    assert.ok(!elements["limits-info"].textContent.includes("404"),
      "un endpoint compatible OpenAI n'est pas une panne");
  });

  await test("Motif affiché si la liste de limites est vide", async () => {
    const { fetchAndShowLimits, elements } = chargerPopupLimits({
      "/v1/me": { body: { limits: [] } },
    });
    elements["api-key"].value = "sk-test";
    elements["limits-section"].hidden = true;

    await fetchAndShowLimits();

    assert.strictEqual(elements["limits-section"].hidden, false);
    assert.ok(elements["limits-info"].textContent.length > 0);
  });

  await test("Clé vide (proxy local) : limites demandées sans Authorization", async () => {
    const { fetchAndShowLimits, elements, entetes } = chargerPopupLimits({
      "/v1/me": { body: { limits: [{ router_id: 1, type: "rpm", value: 10 }] } },
    });
    elements["api-key"].value = "";
    elements["api-base"].value = "http://127.0.0.1:8080";
    elements["limits-section"].hidden = true;

    await fetchAndShowLimits();

    assert.strictEqual(elements["limits-section"].hidden, false);
    assert.ok(entetes.every((h) => !("Authorization" in h)));
  });

  await test("Ni clé ni URL personnalisée : aucune requête", async () => {
    const { fetchAndShowLimits, elements, appels } = chargerPopupLimits({});
    elements["api-key"].value = "";
    elements["limits-section"].hidden = true;

    await fetchAndShowLimits();

    assert.strictEqual(appels.length, 0);
    assert.strictEqual(elements["limits-section"].hidden, true);
  });

  /* Espaces de noms réels relevés le 25 août 2026 : le proxy sert son
     propre id préfixé, Albert compte l'usage sous le nom de son routeur. */
  const MODELES_PROXY = {
    data: [{
      id: "anthropic-albert/openweight-code",
      aliases: ["openweight-code", "qwen3-coder-30b-A3b-instruct"],
    }],
  };
  /* Albert 0.9.3 : un total par jour UTC, filtré par nom exact de routeur. */
  const USAGE_DU_ROUTEUR = (routeur, requetes) => ({ body: (url) => ({
    data: new URL(url).searchParams.get("model") === routeur
      ? [{ requests: requetes, prompt_tokens: 100 * requetes,
        completion_tokens: 20 * requetes }]
      : [],
  }) });

  await test("Usage compté derrière un proxy qui renomme les modèles", async () => {
    const { listerModelesApi, modelNames, fetchDailyUsageForModel } = chargerPopupLimits({
      "/v1/models": { body: MODELES_PROXY },
      "/v1/usage": USAGE_DU_ROUTEUR("qwen3-coder-30b-A3b-instruct", 2),
    });

    const noms = modelNames(await listerModelesApi("http://p", "sk"), "openweight-code");
    const usage = await fetchDailyUsageForModel("http://p", "sk", noms);

    assert.strictEqual(usage.rpdUsed, 2, "le nom du routeur garde sa casse");
    assert.strictEqual(usage.tpdUsed, 240, "prompt + completion sommés");
  });

  await test("Usage compté contre l'API directe (id canonique)", async () => {
    const { listerModelesApi, modelNames, fetchDailyUsageForModel, appels } = chargerPopupLimits({
      "/v1/models": { body: { data: [{
        id: "openai/gpt-oss-120b", aliases: ["openweight-large"],
      }] } },
      "/v1/usage": USAGE_DU_ROUTEUR("openai/gpt-oss-120b", 1),
    });

    const noms = modelNames(await listerModelesApi("http://a", "sk"), "openweight-large");
    const usage = await fetchDailyUsageForModel("http://a", "sk", noms);

    assert.strictEqual(usage.rpdUsed, 1);
    const requete = new URL(appels.find((u) => u.includes("/v1/usage")));
    const minuit = Number(requete.searchParams.get("start_time"));
    assert.strictEqual(minuit % 86400, 0, "borne de minuit UTC posée");
    assert.ok(Number(requete.searchParams.get("end_time")) > minuit,
      "end_time est obligatoire");
  });

  await test("Deux noms qui rendent le même total : pas de double compte", async () => {
    const { fetchDailyUsageForModel } = chargerPopupLimits({
      "/v1/usage": { body: { data: [
        { requests: 3, prompt_tokens: 300, completion_tokens: 60 },
      ] } },
    });

    const usage = await fetchDailyUsageForModel(
      "http://a", "sk", new Set(["openai/gpt-oss-120b", "openweight-large"])
    );

    assert.deepStrictEqual(usage, { rpdUsed: 3, tpdUsed: 360 },
      "si Albert résout un jour les alias, la somme doublerait");
  });

  await test("Usage indisponible : section masquée, pas de zéro trompeur", async () => {
    const { fetchDailyUsageForModel } = chargerPopupLimits({
      "/v1/usage": { ok: false, status: 422, body: {} },
    });

    assert.strictEqual(
      await fetchDailyUsageForModel("http://a", "sk", new Set(["m"])), null
    );
  });

  console.log(`\n${passed} réussis, ${failed} échoués`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
