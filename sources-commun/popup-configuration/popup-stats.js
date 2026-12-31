/*
 * popup-stats.js - Affichage des compteurs d'usage dans la popup.
 *
 * Montre, sur l'écran d'accueil, ce que l'extension a apporté : fautes
 * corrigées, textes reformulés et traduits, et une estimation du temps
 * de relecture économisé. Le bloc reste masqué tant que rien n'a été
 * compté. Les compteurs sont alimentés par util/stats.js.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

/* Temps qu'aurait pris chaque action à la main. Une estimation
   prudente, rappelée à l'utilisateur dans l'infobulle (stats.calcul). */
const SECONDES_PAR_ACTION = { fautes: 10, reformulations: 60, traductions: 60 };

function minutesGagnees(stats) {
  let secondes = 0;
  for (const [nom, duree] of Object.entries(SECONDES_PAR_ACTION)) {
    secondes += (stats[nom] || 0) * duree;
  }
  return Math.round(secondes / 60);
}

/* Durée dans l'unité la plus parlante (min, h, j de 24 h), unités
   traduites par Intl. L'unité inférieure n'est gardée que tant qu'elle
   pèse : 2 h 15 min, mais 14 h ; 3 j 5 h, mais 155 j. */
function formaterDuree(minutes, langue) {
  const unite = (n, u) => new Intl.NumberFormat(langue,
    { style: "unit", unit: u, unitDisplay: "short" }).format(n);
  const deux = (n, u, reste, uReste) =>
    unite(n, u) + (n < 10 && reste ? " " + unite(reste, uReste) : "");
  if (minutes < 60) return unite(minutes, "minute");
  const heures = Math.floor(minutes / 60);
  if (heures < 24) return deux(heures, "hour", minutes % 60, "minute");
  return deux(Math.floor(heures / 24), "day", heures % 24, "hour");
}

/* Abrège à partir de 10 000 (12,4 k, 3,4 M) pour que la tuile garde sa
   largeur. La notation compacte d'Intl écrit "mil" en espagnol et
   n'abrège pas les milliers en allemand : l'unité est donc fixée ici.
   Tronqué plutôt qu'arrondi, pour ne jamais afficher plus que le compte. */
function formaterNombre(n, langue) {
  const [diviseur, unite] = n >= 1e6 ? [1e6, " M"] : n >= 1e4 ? [1e3, " k"] : [1, ""];
  return (n / diviseur).toLocaleString(langue,
    { maximumFractionDigits: 1, roundingMode: "trunc" }) + unite;
}

/* Une tuile à zéro dit comment se servir de la fonction : elle fait
   découvrir la reformulation et la traduction. */
const AIDE_MENU = { reformulations: "menu.reformuler", traductions: "menu.traduire" };

async function afficherStats() {
  const { stats } = await browser.storage.local.get("stats");
  /* Avant tout usage, l'accueil dit quoi faire à la place du bilan. */
  document.getElementById("debut").hidden = !!stats;
  document.getElementById("stats").hidden = !stats;
  document.getElementById("rang-compteurs").hidden = !stats;
  const soutien = document.getElementById("soutien-bilan");
  /* En dessous d'une heure, la phrase desservirait la demande. */
  soutien.hidden = !stats || minutesGagnees(stats) < 60;
  if (!stats) return;

  const langue = AlbertI18n.langue;
  for (const nom of Object.keys(SECONDES_PAR_ACTION)) {
    const n = stats[nom] || 0;
    const tuile = document.getElementById("stats-" + nom);
    tuile.querySelector("strong").textContent = formaterNombre(n, langue);
    tuile.querySelector("span").textContent = AlbertI18n.tn("stats." + nom, n);
    /* Le compte exact reste lisible au survol. */
    if (n >= 1e4) tuile.title = n.toLocaleString(langue);
    if (n === 0) {
      tuile.classList.add("zero");
      tuile.title = AlbertI18n.t("stats.aide." + nom,
        { menu: AIDE_MENU[nom] ? AlbertI18n.t(AIDE_MENU[nom]) : "" });
    }
  }

  const date = new Date(stats.depuis).toLocaleDateString(langue,
    { day: "numeric", month: "short", year: "numeric" });
  const minutes = minutesGagnees(stats);
  soutien.textContent = AlbertI18n.t("popup.soutienBilan",
    { duree: formaterDuree(minutes, langue) });
  const resume = document.getElementById("stats-resume");
  const depuis = AlbertI18n.t("stats.depuis", { date });
  if (minutes >= 1) {
    resume.querySelector("span").textContent = AlbertI18n.t("stats.temps");
    resume.querySelector("strong").textContent = "≈ " + formaterDuree(minutes, langue);
    resume.title = depuis + ". " + AlbertI18n.t("stats.calcul");
  } else {
    resume.querySelector("span").textContent = depuis;
  }
}
