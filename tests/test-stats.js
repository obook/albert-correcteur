/*
 * test-stats.js
 * Tests : compteurs d'usage (util/stats.js) et leur affichage dans la
 * popup (popup-stats.js) : incrément, estimation du temps gagné, bloc
 * masqué tant que rien n'a été compté.
 *
 * Les sources sont chargées telles quelles, avec un stockage et un DOM
 * factices.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");
require("./aide-i18n");

const RACINE = path.join(__dirname, "..", "sources-commun");
const lire = (...p) => fs.readFileSync(path.join(RACINE, ...p), "utf8");

function stockageFactice(initial) {
  const donnees = Object.assign({}, initial);
  return {
    donnees,
    storage: {
      local: {
        get: async (cle) => ({ [cle]: donnees[cle] }),
        set: async (obj) => { Object.assign(donnees, obj); },
      },
    },
  };
}

function elementFactice() {
  const enfants = {};
  return {
    hidden: true, textContent: "", title: "", classes: [],
    classList: { add(c) { this.liste.push(c); }, liste: [] },
    querySelector(sel) { return enfants[sel] || (enfants[sel] = elementFactice()); },
    addEventListener() {},
  };
}

function chargerPopupStats(stats) {
  const elements = {};
  const document = {
    getElementById(id) {
      if (!elements[id]) elements[id] = elementFactice();
      return elements[id];
    },
    createElement: () => elementFactice(),
  };
  const { storage } = stockageFactice({ stats });
  const api = new Function("document", "browser", "AlbertI18n",
    lire("popup-configuration", "popup-stats.js")
    + "\nreturn { minutesGagnees, formaterDuree, formaterNombre, afficherStats };"
  )(document, { storage }, globalThis.AlbertI18n);
  return { api, elements, document };
}

let passes = 0;
let echecs = 0;
async function test(nom, fn) {
  try {
    await fn();
    passes++;
    console.log("  OK  " + nom);
  } catch (err) {
    echecs++;
    console.log("  ÉCHEC  " + nom + "\n        " + err.message);
  }
}

(async () => {
  await test("compterUsage crée la date de départ puis incrémente", async () => {
    const { donnees, storage } = stockageFactice({});
    /* globalThis tient lieu de window : le script y pose Albert. */
    new Function("window", "browser", lire("util", "stats.js"))(globalThis, { storage });
    Albert.compterUsage("fautes");
    await new Promise((r) => setTimeout(r, 0));
    Albert.compterUsage("fautes");
    await new Promise((r) => setTimeout(r, 0));
    assert.strictEqual(donnees.stats.fautes, 2);
    assert.ok(!Number.isNaN(Date.parse(donnees.stats.depuis)));
  });

  await test("temps gagné : 10 s par faute, 1 min par reformulation ou traduction", () => {
    const { api } = chargerPopupStats();
    assert.strictEqual(api.minutesGagnees({ fautes: 12, reformulations: 2, traductions: 1 }), 5);
    assert.strictEqual(api.minutesGagnees({}), 0);
  });

  await test("durée en min, h puis j, unité inférieure tant qu'elle pèse", () => {
    const { api } = chargerPopupStats();
    /* Intl sépare nombre et unité par une insécable : comparer sur des
       espaces ordinaires. */
    const d = (m, l = "fr") => api.formaterDuree(m, l).replace(/\s/g, " ");
    assert.strictEqual(d(45), "45 min");
    assert.strictEqual(d(120), "2 h");
    assert.strictEqual(d(135), "2 h 15 min");
    assert.strictEqual(d(14 * 60 + 20), "14 h");
    assert.strictEqual(d((3 * 24 + 5) * 60), "3 j 5 h");
    assert.strictEqual(d(223567), "155 j");
    assert.strictEqual(d(135, "de"), "2 Std. 15 Min.");
    assert.strictEqual(d(223567, "en"), "155 days");
  });

  await test("à partir de 10 000 : k puis M, tronqué, unité identique partout", () => {
    const { api } = chargerPopupStats();
    assert.strictEqual(api.formaterNombre(999, "fr"), "999");
    assert.strictEqual(api.formaterNombre(1248, "fr"), "1\u202f248");
    assert.strictEqual(api.formaterNombre(19990, "fr"), "19,9 k");
    assert.strictEqual(api.formaterNombre(999999, "fr"), "999,9 k");
    assert.strictEqual(api.formaterNombre(1250000, "en"), "1.2 M");
    assert.strictEqual(api.formaterNombre(15400, "de"), "15,4 k");
    assert.strictEqual(api.formaterNombre(15400, "es"), "15,4 k");
  });

  await test("bloc masqué sans compteurs", async () => {
    const { api, elements } = chargerPopupStats(undefined);
    await api.afficherStats();
    assert.ok(!elements.stats || elements.stats.hidden);
  });

  await test("trois tuiles, celles à zéro expliquent la fonction", async () => {
    const { api, elements } = chargerPopupStats({
      depuis: "2026-09-03T10:00:00Z", fautes: 12480, traductions: 1,
    });
    await api.afficherStats();
    assert.strictEqual(elements.stats.hidden, false);
    const tuile = (nom) => elements["stats-" + nom];
    const lire = (nom) => [tuile(nom).querySelector("strong").textContent,
      tuile(nom).querySelector("span").textContent];
    assert.deepStrictEqual(lire("fautes"), ["12,4 k", "fautes corrigées"]);
    assert.strictEqual(tuile("fautes").title, "12\u202f480");
    assert.deepStrictEqual(lire("traductions"), ["1", "texte traduit"]);
    assert.deepStrictEqual(lire("reformulations"), ["0", "texte reformulé"]);
    assert.deepStrictEqual(tuile("reformulations").classList.liste, ["zero"]);
    assert.match(tuile("reformulations").title, /"Reformuler avec Auguste"/);
    const resume = elements["stats-resume"];
    assert.strictEqual(resume.querySelector("span").textContent,
      "Temps de relecture économisé : environ");
    assert.strictEqual(
      resume.querySelector("strong").textContent.replace(/\s/g, " "), "1 j 10 h");
    assert.match(resume.title, /^Depuis le 3 sept\. 2026\. Estimation/);
  });

  await test("sans temps gagné, seule la date de départ", async () => {
    const { api, elements } = chargerPopupStats({ depuis: "2026-09-03T10:00:00Z", fautes: 2 });
    await api.afficherStats();
    assert.strictEqual(elements["stats-resume"].querySelector("span").textContent,
      "Depuis le 3 sept. 2026");
  });

  console.log(`\n${passes} réussis, ${echecs} en échec`);
  process.exit(echecs ? 1 : 0);
})();
