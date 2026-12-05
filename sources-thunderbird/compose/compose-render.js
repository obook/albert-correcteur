/*
 * compose-render.js - Orchestration du rendu des corrections (Thunderbird).
 *
 * Coordonne l'affichage des corrections dans la fenêtre de composition :
 * 1. Stocke les corrections dans composeState.
 * 2. Délègue l'insertion des soulignements à compose-overlay.js.
 * 3. Met à jour le badge (état ok / has-errors).
 * 4. Annonce le résultat aux lecteurs d'écran via aria-live.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

Albert.ariaLive = null;

Albert.ensureAriaLive = function () {
  if (Albert.ariaLive) return Albert.ariaLive;
  const div = document.createElement("div");
  div.setAttribute("role", "status");
  div.setAttribute("aria-live", "polite");
  div.className = "albert-aria-live";
  div.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);";
  Albert.uiRoot().appendChild(div);
  Albert.ariaLive = div;
  return div;
};

Albert.announce = function (message) {
  const live = Albert.ensureAriaLive();
  live.lang = AlbertI18n.langue;
  live.textContent = "";
  setTimeout(() => { live.textContent = message; }, 100);
};

/* Infobulle du badge après une vérification, avec le temps de réponse
   d'Albert. */
Albert.titreBadge = function (resultat) {
  if (Albert.badge) {
    Albert.badge.title = AlbertI18n.t("badge.albert", { resultat })
      + Albert.texteDuree(Albert.derniereDuree);
  }
};

Albert.renderCorrections = function (corrections) {
  const state = Albert.composeState;
  if (!state) return;

  state.corrections = corrections;

  if (!corrections || corrections.length === 0) {
    Albert.clearUnderlines();
    Albert.setBadgeState("ok");
    Albert.titreBadge(AlbertI18n.t("compose.aucune"));
    Albert.announce(AlbertI18n.t("compose.aucuneAnnonce"));
    return;
  }

  Albert.applyUnderlines(corrections);
  Albert.setBadgeState("has-errors");

  const n = corrections.length;
  Albert.titreBadge(AlbertI18n.tn("compose.trouvees", n));
  Albert.announce(AlbertI18n.tn("compose.detectees", n));
};
