/*
 * test-curseur-thunderbird.js
 * Tests : Le curseur reste à sa place quand les soulignements de
 * Thunderbird apparaissent ou disparaissent (compose-overlay.js), dans
 * Firefox, qui partage son moteur.
 *
 * Auteur : O. Booklage
 * Date : janvier 2027
 * Licence : MIT
 */

"use strict";

const path = require("path");
const { pathToFileURL } = require("url");
const { lancerSuite, verifier } = require("./aide-firefox");

const source = (f) => `<script src="${pathToFileURL(path.join(__dirname, "..", f)).href}"></script>`;

const PAGE = `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body contenteditable="true"><p id="un">Un mott ici.</p><p id="deux">Une <b>autre</b> fautte.</p>
<script>window.Albert = { log() {}, getComposeBody: () => document.body };
window.AlbertI18n = { t: (cle) => cle };</script>
${["sources-commun/util/blancs.js", "sources-commun/util/inner-text.js",
    "sources-thunderbird/compose/compose-utils.js",
    "sources-thunderbird/compose/compose-overlay.js"].map(source).join("\n")}
<script>
document.querySelectorAll("script").forEach((s) => s.remove());
const souligner = () => Albert.applyUnderlines([
  { word: "mott", offset: document.body.innerText.indexOf("mott"), type: "spelling" },
  { word: "fautte", offset: document.body.innerText.indexOf("fautte"), type: "spelling" }]);
/* Position en caractères depuis le début du paragraphe. */
const position = (noeud, decalage) => {
  const p = (noeud.nodeType === 3 ? noeud.parentNode : noeud).closest("p");
  const r = document.createRange();
  r.setStart(p, 0);
  r.setEnd(noeud, decalage);
  return [p.id, r.toString().length];
};
const curseur = () => {
  const s = getSelection();
  return [position(s.anchorNode, s.anchorOffset), position(s.focusNode, s.focusOffset)];
};
/* Place la sélection de debut à fin, en caractères du paragraphe. */
const placer = (id, debut, fin = debut) => {
  const trouver = (n) => {
    const w = document.createTreeWalker(document.getElementById(id), NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      if (n <= w.currentNode.length) return [w.currentNode, n];
      n -= w.currentNode.length;
    }
  };
  getSelection().setBaseAndExtent(...trouver(debut), ...trouver(fin));
};
const marques = () => document.querySelectorAll("span.albert-error").length;
</script></body></html>`;

lancerSuite("=== Curseur et soulignements de Thunderbird ===", { page: PAGE },
  async ({ ouvrir, lire }, pages) => {
    /* Place le curseur, agit, puis rend sa position et les soulignements. */
    const essai = async (avant, action) => {
      await ouvrir(pages.page);
      return lire(`(() => { ${avant}; ${action}; return [curseur(), marques()]; })()`);
    };
    const ici = (id, n, m = n) => [[id, n], [id, m]];

    verifier("soulignement retiré : curseur au milieu du mot",
      await essai(`souligner(); placer("un", 5)`, "Albert.clearUnderlines()"),
      [ici("un", 5), 0]);
    verifier("soulignement retiré : curseur en début de mot",
      await essai(`souligner(); placer("un", 3)`, "Albert.clearUnderlines()"),
      [ici("un", 3), 0]);
    verifier("soulignement retiré : curseur hors du mot",
      await essai(`souligner(); placer("un", 10)`, "Albert.clearUnderlines()"),
      [ici("un", 10), 0]);
    verifier("soulignement posé : curseur à la fin du mot qu'on vient de taper",
      await essai(`placer("un", 7)`, "souligner()"), [ici("un", 7), 2]);
    verifier("soulignement posé : curseur au milieu du mot",
      await essai(`placer("un", 5)`, "souligner()"), [ici("un", 5), 2]);
    verifier("soulignement refait : curseur après du gras, second paragraphe",
      await essai(`souligner(); placer("deux", 13)`, "souligner()"),
      [ici("deux", 13), 2]);
    verifier("curseur en début de paragraphe : il ne remonte pas au précédent",
      await essai(`placer("deux", 0)`, "souligner()"), [ici("deux", 0), 2]);
    verifier("sélection faite à l'envers : gardée dans le même sens",
      await essai(`souligner(); placer("un", 9, 4)`, "Albert.clearUnderlines()"),
      [ici("un", 9, 4), 0]);
  });
