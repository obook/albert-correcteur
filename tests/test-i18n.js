/*
 * test-i18n.js
 * Tests : textes de l'interface en quatre langues.
 *
 * Les fichiers de production sont chargés tels quels dans un contexte vm,
 * avec un bouchon pour browser.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");
const COMMUN = path.join(RACINE, "sources-commun");
const LANGUES = ["fr", "en", "es", "de"];
const FICHIERS = ["util/i18n.js"].concat(LANGUES.map((l) => `util/i18n/${l}.js`));

let reussis = 0;
let echoues = 0;

async function test(intitule, corps) {
  try {
    await corps();
    console.log("  ok   " + intitule);
    reussis++;
  } catch (e) {
    console.log("  ECHEC " + intitule + " : " + e.message);
    echoues++;
  }
}

function lire(fichier) {
  return fs.readFileSync(path.join(RACINE, fichier), "utf8");
}

/* Charge le socle comme le ferait un navigateur réglé sur `navigateur`. */
function charger(navigateur = "fr", stocke = {}) {
  const ecouteurs = [];
  const contexte = vm.createContext({
    Intl,
    browser: {
      i18n: { getUILanguage: () => navigateur },
      storage: {
        local: { get: async () => stocke },
        onChanged: { addListener: (f) => ecouteurs.push(f) },
      },
    },
  });
  const charge = () => {
    for (const f of FICHIERS) {
      vm.runInContext(fs.readFileSync(path.join(COMMUN, f), "utf8"), contexte);
    }
  };
  charge();
  return { i18n: contexte.AlbertI18n, charge, ecouteurs, contexte };
}

/* Fichiers de production susceptibles d'appeler t() ou data-i18n. */
function sources(dossier, liste = []) {
  for (const e of fs.readdirSync(dossier, { withFileTypes: true })) {
    const chemin = path.join(dossier, e.name);
    if (e.isDirectory()) sources(chemin, liste);
    else if (/\.(js|html)$/.test(e.name) && !chemin.includes("util/i18n")) {
      liste.push(chemin);
    }
  }
  return liste;
}

function clesAppelees() {
  const cles = new Map();
  const dossiers = ["commun", "firefox", "thunderbird", "chromium"]
    .map((d) => path.join(RACINE, "sources-" + d));
  for (const fichier of dossiers.flatMap((d) => sources(d))) {
    const texte = fs.readFileSync(fichier, "utf8");
    const noter = (cle) => cles.set(cle, path.relative(RACINE, fichier));
    for (const m of texte.matchAll(/AlbertI18n\.t\(\s*"([\w.-]+)"\s*[),]/g)) {
      noter(m[1]);
    }
    for (const m of texte.matchAll(/AlbertI18n\.tn\(\s*"([\w.-]+)"\s*,/g)) {
      noter(m[1] + ".one");
      noter(m[1] + ".other");
    }
    for (const m of texte.matchAll(/data-i18n(?:-[a-z-]+)?="([\w.-]+)"/g)) {
      noter(m[1]);
    }
  }
  return cles;
}

const parametres = (texte) => (texte.match(/\{\w+\}/g) || []).sort();

/* Valeurs d'un autre contexte vm : les comparer à plat. */
const plat = (valeur) => JSON.parse(JSON.stringify(valeur));

async function main() {
  console.log("Textes de l'interface :");

  await test("Langue effective : choix, navigateur, puis français", () => {
    const { i18n } = charger();
    const cas = [
      ["auto", "it-IT", "fr"], ["auto", "pt-BR", "fr"],
      ["auto", "en-GB", "en"], ["auto", "de-CH", "de"],
      ["es", "de", "es"], ["xx", "en", "en"], [undefined, "es-ES", "es"],
    ];
    for (const [choix, navigateur, attendu] of cas) {
      assert.strictEqual(i18n.langueEffective(choix, navigateur), attendu,
        `${choix} / ${navigateur}`);
    }
  });

  await test("t remplace les paramètres sans les interpréter", () => {
    const { i18n } = charger();
    i18n.textes.fr.essai = "Mot {mot} retiré, {absent} gardé";
    assert.strictEqual(i18n.t("essai", { mot: "a$&{b}" }),
      "Mot a$&{b} retiré, {absent} gardé");
  });

  await test("Clé absente : français, puis la clé", () => {
    const { i18n } = charger();
    i18n.textes.fr.seul = "En français";
    i18n.langue = "en";
    assert.strictEqual(i18n.t("seul"), "En français");
    assert.strictEqual(i18n.t("inconnue"), "inconnue");
  });

  await test("Pluriel selon la langue", () => {
    const { i18n } = charger();
    for (const l of ["fr", "en"]) {
      i18n.textes[l]["x.one"] = "{n} un";
      i18n.textes[l]["x.other"] = "{n} autres";
    }
    assert.strictEqual(i18n.tn("x", 0), "0 un");
    assert.strictEqual(i18n.tn("x", 2), "2 autres");
    i18n.langue = "en";
    assert.strictEqual(i18n.tn("x", 0), "0 autres");
    assert.strictEqual(i18n.tn("x", 1), "1 un");
  });

  await test("Le choix enregistré s'applique une fois lu", async () => {
    const { i18n } = charger("de", { langueInterface: "es" });
    await i18n.pret;
    assert.strictEqual(i18n.langue, "es");
  });

  await test("Un changement de réglage change la langue", async () => {
    const { i18n, ecouteurs } = charger("de");
    await i18n.pret;
    assert.strictEqual(i18n.langue, "de");
    ecouteurs.forEach((f) => f({ langueInterface: { newValue: "en" } }));
    assert.strictEqual(i18n.langue, "en");
    ecouteurs.forEach((f) => f({ langueInterface: { newValue: "auto" } }));
    assert.strictEqual(i18n.langue, "de");
  });

  await test("Une double injection ne vide rien", () => {
    const { charge, contexte } = charger();
    contexte.AlbertI18n.textes.fr.ajout = "gardé";
    charge();
    assert.strictEqual(contexte.AlbertI18n.textes.fr.ajout, "gardé");
  });

  await test("appliquer remplit textes, attributs et lang", () => {
    const { i18n } = charger();
    i18n.textes.fr.titre = "Titre";
    const element = (attributs) => ({
      attributs, textContent: "",
      getAttribute: (n) => attributs[n],
      setAttribute: (n, v) => { attributs[n] = v; },
    });
    const texte = element({ "data-i18n": "titre" });
    const infobulle = element({ "data-i18n-title": "titre" });
    const racine = {
      documentElement: {},
      querySelectorAll: (s) => [texte, infobulle]
        .filter((e) => s.slice(1, -1) in e.attributs),
    };
    i18n.appliquer(racine);
    assert.strictEqual(texte.textContent, "Titre");
    assert.strictEqual(infobulle.attributs.title, "Titre");
    assert.strictEqual(racine.documentElement.lang, "fr");
  });

  await test("Les quatre dictionnaires ont les mêmes clés et paramètres", () => {
    const { i18n } = charger();
    const reference = Object.keys(i18n.textes.fr).sort();
    for (const l of LANGUES) {
      assert.deepStrictEqual(plat(Object.keys(i18n.textes[l]).sort()),
        plat(reference), l);
      for (const cle of reference) {
        assert.deepStrictEqual(plat(parametres(i18n.textes[l][cle])),
          plat(parametres(i18n.textes.fr[cle])), `${l} ${cle}`);
      }
    }
  });

  await test("Toute clé appelée existe", () => {
    const { i18n } = charger();
    const absentes = [...clesAppelees()]
      .filter(([cle]) => !(cle in i18n.textes.fr))
      .map(([cle, fichier]) => `${cle} (${fichier})`);
    assert.deepStrictEqual(absentes, []);
  });

  await test("Chaque liste de scripts commence par le socle", () => {
    const attendu = (prefixe = "") => FICHIERS.map((f) => prefixe + f);
    const verifier = (nom, liste, prefixe) => {
      const sansShim = liste.filter((f) => !f.endsWith("browser-shim.js"));
      assert.deepStrictEqual(sansShim.slice(0, FICHIERS.length),
        attendu(prefixe), nom);
    };
    for (const cible of ["firefox", "thunderbird", "chromium"]) {
      const m = JSON.parse(lire(`sources-${cible}/manifest.json`));
      if (m.background.scripts) verifier(cible + " fond", m.background.scripts);
      if (m.content_scripts) {
        verifier(cible + " contenu", m.content_scripts[0].js);
      }
    }
    const entre = (fichier, debut, fin) => {
      const t = lire(fichier);
      const i = t.indexOf(debut);
      return [...t.slice(i, t.indexOf(fin, i)).matchAll(/"([^"]+\.js)"/g)]
        .map((m) => m[1]);
    };
    verifier("service worker", entre(
      "sources-chromium/service/service-worker.js", "importScripts(", ");"),
    "../");
    verifier("composition", entre(
      "sources-thunderbird/service/service-compose-scripts.js",
      "const COMPOSE_JS", "];"));
    verifier("message", entre(
      "sources-thunderbird/service/service-message-scripts.js",
      "const MESSAGE_JS", "];"));
    for (const page of ["popup.html", "popup-settings.html"]) {
      const scripts = [...lire("sources-commun/popup-configuration/" + page)
        .matchAll(/<script src="([^"]+)"/g)].map((m) => m[1])
        .filter((s) => s.includes("i18n"));
      assert.deepStrictEqual(scripts, attendu("../"), page);
    }
  });

  await test("Pages de réglages : aucun texte hors dictionnaire", () => {
    /* Noms propres, symboles et noms de langue du réglage d'interface. */
    const permis = new Set(["Albert Correcteur", "Albert", "sk-...", "Auto",
      "Français", "English", "Español", "Deutsch", "github.com", "↻", "←",
      "·", "https://albert.api.etalab.gouv.fr"]);
    const restes = [];
    for (const page of ["popup.html", "popup-settings.html"]) {
      const html = lire("sources-commun/popup-configuration/" + page)
        .replace(/<!--[\s\S]*?-->/g, "").replace(/<head>[\s\S]*<\/head>/, "")
        .replace(/<script[\s\S]*?<\/script>/g, "");
      for (const m of html.matchAll(/<[a-z][a-z0-9]*([^>]*)>([^<]*)/gi)) {
        const [, attributs, brut] = m;
        const texte = brut.replace(/\s+/g, " ").trim();
        const interface_ = /^\s*value="(auto|fr|en|es|de)"/.test(attributs)
          && permis.has(texte);
        if (texte && !attributs.includes("data-i18n=") && !interface_
          && !permis.has(texte)) {
          restes.push(page + " : " + texte);
        }
        for (const a of ["title", "placeholder", "alt"]) {
          const v = attributs.match(new RegExp(`\\s${a}="([^"]+)"`));
          if (v && !permis.has(v[1])
            && !attributs.includes(`data-i18n-${a}=`)) {
            restes.push(page + " : " + a + " " + v[1]);
          }
        }
      }
    }
    assert.deepStrictEqual(restes, []);
  });

  await test("Réglage de la langue de l'interface", () => {
    const html = lire("sources-commun/popup-configuration/popup-settings.html");
    const bloc = html.match(/<select id="langue-interface">([\s\S]*?)<\/select>/);
    assert.ok(bloc, "sélecteur absent");
    assert.deepStrictEqual(
      [...bloc[1].matchAll(/value="(\w+)"[^>]*>([^<]+)</g)].map((m) => m.slice(1)),
      [["auto", "Auto"], ["fr", "Français"], ["en", "English"],
        ["es", "Español"], ["de", "Deutsch"]]);
    assert.ok(lire("sources-commun/popup-configuration/popup-settings.js")
      .includes("langueInterface"));
  });

  await test("Le script de fond attend la langue avant de répondre", async () => {
    let liberer;
    const appels = [];
    let ecouteur;
    vm.runInNewContext(lire("sources-commun/service/service-dispatch.js"), {
      AlbertI18n: { pret: new Promise((r) => { liberer = r; }) },
      checkText: async () => { appels.push("check"); return {}; },
      translateText: async () => { appels.push("translate"); return {}; },
      browser: { runtime: { onMessage: {
        addListener: (f) => { ecouteur = f; },
      } } },
    });
    const reponses = [];
    for (const type of ["check", "translate"]) {
      assert.strictEqual(
        ecouteur({ type }, null, () => reponses.push(type)), true);
    }
    await new Promise((r) => setImmediate(r));
    assert.deepStrictEqual(appels, []);
    liberer();
    await new Promise((r) => setImmediate(r));
    assert.deepStrictEqual(appels, ["check", "translate"]);
    assert.deepStrictEqual(reponses, ["check", "translate"]);
  });

  await test("Popups, badges et annonces : aucun texte en dur", () => {
    const permis = new Set(["Albert", "Albert Correcteur", "Albert : ",
      "Albert Correcteur : "]);
    const emplois = [
      /(?:\.(?:textContent|title|alt)\s*=(?!=)|setAttribute\(\s*"(?:aria-label|title)",|showToast\(|annoncer\(|announce\(|titreBadge\(|markBadgeApiError\([^,]*,|\blabel:|\berror:|\bmessage:|\bconst msg\s*=)([^;]*)/g,
      /\breturn\s+((?:"[A-ZÉ][^"]* [^"]*"|`(?:[A-ZÉ]| \()[^`]*`))/g,
    ];
    const dossiers = ["sources-commun/popup-contenu",
      "sources-commun/notification", "sources-commun/util/lang-names.js",
      "sources-firefox", "sources-thunderbird"];
    const fichiers = dossiers.flatMap((d) => d.endsWith(".js")
      ? [path.join(RACINE, d)] : sources(path.join(RACINE, d)))
      .filter((f) => f.endsWith(".js") && !f.includes("service-menus"));
    const restes = [];
    for (const fichier of fichiers) {
      const code = fs.readFileSync(fichier, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "");
      for (const motif of emplois) {
        for (const m of code.matchAll(motif)) {
          const expression = m[1]
            .replace(/AlbertI18n\.tn?\(\s*"[\w.-]+"/g, "")
            .replace(/Albert\.(log|warn|error)\([^)]*/g, "");
          for (const texte of expression.match(/"[^"\n]*"|`[^`]*`/g) || []) {
            const brut = texte.slice(1, -1).replace(/\$\{[^}]*\}/g, "");
            if (/[A-Za-zÀ-ÿ]{3,}/.test(brut) && !permis.has(brut)
              && !/^[a-z0-9_.-]+$/.test(brut) && !brut.startsWith("albert-")) {
              restes.push(path.basename(fichier) + " : " + brut);
            }
          }
        }
      }
    }
    assert.deepStrictEqual(restes, []);
  });

  await test("Les corrections locales sont marquées", () => {
    const contexte = vm.createContext({});
    vm.runInContext(lire("sources-commun/verification/regles-locales.js")
      + "\n;globalThis.fusion = mergeCorrections;", contexte);
    const resultat = plat(contexte.fusion(
      [{ offset: 0, length: 2 }], [{ offset: 5, length: 2 }]));
    assert.deepStrictEqual(resultat.map((c) => Boolean(c.local)),
      [false, true]);
  });

  await test("Quota du jour : pause d'une heure dans les quatre langues", () => {
    const { i18n } = charger();
    const contexte = vm.createContext({
      Albert: { RollingWindow: class {} },
      browser: {
        runtime: { sendMessage: async () => ({}) },
        storage: { local: { get: async () => ({}) },
          onChanged: { addListener() {} } },
      },
    });
    vm.runInContext(lire("sources-firefox/verification/albert-limites.js"),
      contexte);
    for (const l of LANGUES) {
      i18n.langue = l;
      const pause = (cle) => contexte.Albert.dureePauseLimite(
        i18n.t(cle, { max: 10, secondes: 5 }));
      assert.strictEqual(pause("limites.rpdAtteinte"), 3600000, l);
      assert.strictEqual(pause("limites.rpmAtteinte"), 60000, l);
    }
  });

  console.log(`\n${reussis} test(s) réussi(s), ${echoues} échec(s)\n`);
  process.exit(echoues === 0 ? 0 : 1);
}

main();
