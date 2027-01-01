/*
 * test-pannes.js
 * Tests : Information de l'utilisateur quand Albert ne répond pas
 * (service-api.js, notification/panne.js, albert-check.js).
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */
/* Le 2026-12-28, openweight-medium ne renvoyait plus rien : le badge
 * tournait 5 minutes, puis affichait "Délai dépassé" sans parler de panne.
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");
const lire = (f) => fs.readFileSync(path.join(RACINE, f), "utf8");
const ALBERT = "https://albert.api.etalab.gouv.fr";
const PROXY = "http://127.0.0.1:8080";

let reussis = 0;
let echoues = 0;

async function test(nom, fn) {
  try {
    await fn();
    console.log(`  ✓ ${nom}`);
    reussis++;
  } catch (e) {
    console.log(`  ✗ ${nom}`);
    console.log(`    ${e.message}`);
    echoues++;
  }
}

function charger(contexte, fichiers) {
  vm.createContext(contexte);
  for (const f of fichiers) vm.runInContext(lire(f), contexte);
  return contexte;
}

const I18N = ["sources-commun/util/i18n.js", "sources-commun/util/i18n/fr.js"];

/* --- Script de fond --- */

const reponse = (status, corps, entetes = {}) => ({
  ok: status < 400, status,
  headers: { get: (n) => entetes[n.toLowerCase()] ?? null },
  text: async () => corps,
});

/* Appelle checkText et translateText, qui partagent la même gestion. */
async function appeler(api, apiBase = ALBERT) {
  const urls = [];
  const contexte = charger({
    console: { log() {}, info() {}, warn() {}, error() {} },
    AbortSignal, URL, Intl,
    browser: {
      i18n: { getUILanguage: () => "fr" },
      runtime: { getURL: (u) => u, onStartup: { addListener() {} },
        onInstalled: { addListener() {} } },
      storage: {
        local: { get: async () => ({ apiKey: "cle", model: "openweight-medium", apiBase }) },
        onChanged: { addListener() {} },
      },
    },
    fetch: async (url) => { urls.push(String(url)); return api(); },
  }, [...I18N, "sources-commun/util/blancs.js",
    "sources-commun/util/model-aliases.js",
    ...["langue", "config", "fallback", "rate-limit"]
      .map((n) => `sources-commun/service/service-${n}.js`),
    "sources-commun/verification/regles-locales.js",
    "sources-commun/service/service-api.js"]);
  vm.runInContext(`buildPrompt = async () => "";
    buildTranslationPrompt = async () => "";`, contexte);
  const texte = "Voici un texte assez long pour être corrigé.";
  const r = { ...await contexte.checkText(texte, "correction") };
  assert.deepStrictEqual({ ...await contexte.translateText(texte, "en") }, r);
  assert.ok(urls.every((u) => u.startsWith(apiBase + "/v1/")), urls.join());
  assert.strictEqual(urls.length, 2);
  return r;
}

const lever = (name) => () => { throw Object.assign(new Error("x"), { name }); };

/* --- Page web --- */

/* minuteries : fonctions programmées, à déclencher à la main. */
function chargerPage(repondre) {
  const page = { minuteries: [], toasts: [], envois: 0 };
  const classes = new Set();
  const badge = { title: "", setAttribute() {},
    classList: { add: (c) => classes.add(c), contains: (c) => classes.has(c),
      remove: (...c) => c.forEach((x) => classes.delete(x)) } };
  const etat = { badge, corrections: null };
  const Albert = {
    actif: true, trackedFields: new Set(), MIN_TEXT_LENGTH: 10,
    getTextContent: (el) => el.texte, getOrCreateState: () => etat,
    loadLimits: async () => {}, checkRateLimit: () => null,
    recordRequest() {}, showRateLimitWarning() {},
    ICON_ATTENTE_URL: "gris", ICON_OK_URL: "coche", ICON_ERROR_URL: "fautes",
    poserIcone: (b, icone) => { page.icone = icone; },
    /* Comme albert-render.js : seule une réponse affichée pose la coche. */
    renderCorrections: () => Albert.poserIcone(badge,
      etat.corrections.length ? "fautes" : "coche"),
    splitParagraphs: (t) => [t], findModifiedParagraph: () => -1,
    recalibrateOffsets: (c) => c, filterIgnoredCorrections: (c) => c,
    showToast: (m) => page.toasts.push(m),
  };
  charger({
    Albert, console: { warn() {}, error() {} }, AbortController, Intl,
    setTimeout: (f, ms) => page.minuteries.push([f, ms]), clearTimeout() {},
    browser: {
      i18n: { getUILanguage: () => "fr" },
      runtime: { sendMessage: async () => { page.envois++; return repondre(page); } },
      storage: { local: { get: async () => ({ model: "openweight-medium" }) },
        onChanged: { addListener: (f) => { page.changer = f; } } },
    },
  }, [...I18N, "sources-commun/notification/panne.js",
    "sources-firefox/verification/albert-check.js"]);
  page.verifier = (texte, force) => Albert.triggerCheck({ texte }, force);
  page.silence = () => page.minuteries.findLast(([, ms]) => ms === 30000)[0]();
  return Object.assign(page, { Albert, badge, classes });
}

const PANNE = { error: "Délai dépassé.", panne: true };

async function main() {
  console.log("Pannes d'Albert :");

  await test("Délai dépassé et erreur serveur : panne", async () => {
    assert.strictEqual((await appeler(lever("TimeoutError"))).panne, true);
    for (const statut of [500, 502, 503, 504]) {
      assert.strictEqual((await appeler(() => reponse(statut, "x"))).panne,
        true, String(statut));
    }
  });

  await test("Réseau coupé ou requête refusée : pas une panne", async () => {
    assert.ok(!(await appeler(lever("TypeError"))).panne);
    assert.ok(!(await appeler(() => reponse(400, "x"))).panne);
  });

  await test("Modèle saturé : pause courte, pas une panne", async () => {
    const r = await appeler(() => reponse(503, '{"detail":"Model is too busy"}',
      { "retry-after": "12" }));
    assert.strictEqual(r.retryAfter, 12);
    assert.ok(!r.panne && r.error.includes("surchargé"), r.error);
  });

  await test("llm-proxy : son message est repris tel quel", async () => {
    const message = "openweight-small semble en panne chez Albert.";
    const r = await appeler(() => reponse(503, message + "\n",
      { "x-should-retry": "false", "content-type": "text/plain; charset=utf-8" }),
    PROXY);
    assert.deepStrictEqual(r, { error: message, panne: true });
  });

  await test("503 sans le marqueur du proxy : corps jamais affiché", async () => {
    for (const [base, entetes] of [
      [PROXY, { "content-type": "text/plain" }],
      [PROXY, { "x-should-retry": "false", "content-type": "text/html" }],
      [ALBERT, { "x-should-retry": "false", "content-type": "text/plain" }],
    ]) {
      const r = await appeler(() => reponse(503, "corps brut", entetes), base);
      assert.ok(!r.error.includes("corps brut"), r.error);
    }
  });

  await test("30 s de silence : prévenu une fois, sans autre envoi", async () => {
    const page = chargerPage(async (p) => { await p.silence(); return PANNE; });
    await page.verifier("Un premier texte.");
    assert.strictEqual(page.toasts.length, 1);
    assert.ok(page.toasts[0].includes("openweight-medium ne répond pas"));
    /* L'échec qui suit ne prévient pas une seconde fois : le badge suffit. */
    assert.ok(page.classes.has("albert-api-error"));
    assert.ok(page.badge.title.startsWith("Délai dépassé."), page.badge.title);
    await page.verifier("Un second texte.");
    assert.deepStrictEqual([page.envois, page.toasts.length], [1, 1]);
  });

  await test("Clic sur le badge : nouvel envoi, nouvelle réponse", async () => {
    const page = chargerPage(() => PANNE);
    await page.verifier("Un premier texte.");
    await page.verifier("Un premier texte.", true);
    assert.deepStrictEqual([page.envois, page.toasts.length], [2, 2]);
  });

  await test("Réussite ou changement de modèle : la pause est levée", async () => {
    let panne = true;
    const page = chargerPage(() => panne ? PANNE : { corrections: [] });
    await page.verifier("Un premier texte.");
    page.changer({ stats: {} });
    assert.ok(page.Albert.panne);
    page.changer({ model: {} });
    assert.strictEqual(page.Albert.panne, null);
    await page.verifier("Un deuxième texte.");
    panne = false;
    await page.verifier("Un deuxième texte.", true);
    await page.verifier("Un troisième texte.");
    assert.deepStrictEqual([page.Albert.panne, page.envois], [null, 4]);
    assert.ok(!page.classes.has("albert-api-error"));
  });

  await test("Modèle lent mais sain : une seule notification par page", async () => {
    const page = chargerPage(async (p) => {
      await p.silence();
      return { corrections: [] };
    });
    await page.verifier("Un premier texte.");
    await page.verifier("Un second texte.");
    assert.deepStrictEqual([page.envois, page.toasts.length], [2, 1]);
  });

  await test("Panne pendant la frappe : prise en compte quand même", async () => {
    const page = chargerPage((p) => {
      p.Albert.getOrCreateState().abortController.abort();
      return PANNE;
    });
    await page.verifier("Un premier texte.");
    assert.strictEqual(page.Albert.panne, "Délai dépassé.");
  });

  await test("Même erreur hors panne : un seul toast", async () => {
    const page = chargerPage(() => ({ error: "Clé invalide" }));
    await page.verifier("Un premier texte.");
    await page.verifier("Un second texte.");
    assert.deepStrictEqual([page.envois, page.toasts.length], [2, 1]);
  });

  await test("Coche réservée à un texte vérifié", async () => {
    let page = chargerPage(() => ({ corrections: [] }));
    await page.verifier("Un premier texte.");
    assert.strictEqual(page.icone, "coche", "texte sans faute");
    page = chargerPage(() => ({ corrections: [{ offset: 0, length: 2 }] }));
    await page.verifier("Un premier texte.");
    assert.strictEqual(page.icone, "fautes", "texte avec une faute");

    page = chargerPage(() => ({ error: "Limite atteinte.", retryAfter: 30 }));
    await page.verifier("Un premier texte.");
    assert.strictEqual(page.icone, "gris", "quota atteint");

    page = chargerPage((p) => {
      p.Albert.getOrCreateState().abortController.abort();
      return { corrections: [] };
    });
    await page.verifier("Un premier texte.");
    assert.strictEqual(page.icone, "gris", "vérification abandonnée");

    const champ = { texte: "Un premier texte." };
    page = chargerPage(() => { champ.texte += " Une suite."; return { corrections: [] }; });
    await page.Albert.triggerCheck(champ);
    assert.strictEqual(page.icone, "gris", "texte modifié pendant l'attente");
  });

  console.log(`\n${reussis} test(s) réussi(s), ${echoues} échec(s)\n`);
  process.exit(echoues === 0 ? 0 : 1);
}

main();
