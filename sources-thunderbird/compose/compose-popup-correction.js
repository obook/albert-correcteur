/*
 * compose-popup-correction.js - Popup de correction (Thunderbird).
 *
 * Affiche une popup de correction au clic sur un mot souligné dans
 * la fenêtre de composition. Structure DOM identique au popup Firefox
 * pour partager les feuilles de style CSS.
 *
 * Contenu de la popup :
 *   - Type d'erreur (Orthographe, Grammaire, Style).
 *   - Message d'explication.
 *   - Bouton "Ignorer partout" (dictionnaire personnel).
 *   - Suggestions cliquables.
 *   - Navigation Précédent / Suivant entre les erreurs.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

Albert.showCorrectionPopup = function (correction, markEl) {
  Albert.closeCorrectionPopup();
  Albert.closeReformulationPopup();
  /* La popup de traduction est un script à part : garder l'ouverture
     possible si son injection a échoué. */
  if (Albert.closeTranslationPopup) Albert.closeTranslationPopup();

  const state = Albert.composeState;
  const idx = correction.index != null ? correction.index : 0;
  Albert.activePopupIdx = idx;

  const theme = Albert.getPopupThemeClass();
  const popup = document.createElement("div");
  popup.className = "albert-popup" + (theme ? " " + theme : "");
  popup.setAttribute("role", "dialog");
  popup.lang = AlbertI18n.langue;
  popup.setAttribute("aria-label", AlbertI18n.t("compose.suggeree"));
  popup.setAttribute("aria-modal", "true");
  const h2 = document.createElement("h2");
  h2.className = "albert-sr-only";
  h2.textContent = AlbertI18n.t("compose.suggeree");
  popup.appendChild(h2);

  /* --- Header (identique à Firefox) --- */
  const header = document.createElement("div");
  header.className = "albert-popup-header";

  const headerLeft = document.createElement("div");
  headerLeft.className = "albert-popup-header-left";

  const typeLabel = document.createElement("span");
  typeLabel.className = "albert-popup-type";
  const typeNames = {
    spelling: AlbertI18n.t("compose.orthographe"),
    grammar: AlbertI18n.t("compose.grammaire"),
    style: AlbertI18n.t("compose.style"),
  };
  typeLabel.textContent = typeNames[correction.type]
    || correction.type
    || AlbertI18n.t("compose.orthographe");
  headerLeft.appendChild(typeLabel);

  header.appendChild(headerLeft);

  const headerRight = document.createElement("div");
  headerRight.className = "albert-popup-header-right";

  const closeBtn = document.createElement("button");
  closeBtn.className = "albert-popup-close";
  closeBtn.textContent = "\u00D7";
  closeBtn.setAttribute("aria-label", AlbertI18n.t("commun.fermer"));
  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    Albert.closeCorrectionPopup();
  });
  headerRight.appendChild(closeBtn);

  header.appendChild(headerRight);
  popup.appendChild(header);

  /* --- Body (identique à Firefox) --- */
  const body = document.createElement("div");
  body.className = "albert-popup-body";

  /* Message + bouton ignorer */
  const msgRow = document.createElement("div");
  msgRow.className = "albert-popup-msg-row";

  const msg = document.createElement("div");
  msg.className = "albert-popup-message";
  msg.textContent = correction.message || AlbertI18n.t("correction.erreurDetectee");
  const langueTexte = Albert.composeState.lang || "fr";
  if (correction.message) msg.lang = correction.local ? "fr" : langueTexte;
  msgRow.appendChild(msg);

  const ignoreBtn = document.createElement("button");
  ignoreBtn.className = "albert-popup-ignore-rule";
  ignoreBtn.title = AlbertI18n.t("compose.ignorerPartout");
  ignoreBtn.setAttribute("aria-label", ignoreBtn.title);
  ignoreBtn.textContent = "\u2298";
  ignoreBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    Albert.ignoredWords.add(correction.word.toLowerCase());
    const arr = Array.from(Albert.ignoredWords);
    await browser.storage.local.set({ ignoredWords: arr });
    Albert.closeCorrectionPopup();
    if (state) {
      const filtered = Albert.filterIgnoredCorrections(state.corrections);
      Albert.renderCorrections(filtered);
    }
  });
  msgRow.appendChild(ignoreBtn);
  body.appendChild(msgRow);

  /* Extrait "Essayez..." */
  if (correction.suggestions && correction.suggestions.length) {
    const extract = document.createElement("div");
    extract.className = "albert-popup-extract";
    Albert.ecrireAvecExtrait(extract, "correction.essayez", "mot",
      correction.suggestions[0], langueTexte);
    body.appendChild(extract);
  }

  /* Suggestions */
  if (correction.suggestions && correction.suggestions.length) {
    const sugDiv = document.createElement("div");
    sugDiv.className = "albert-popup-suggestions";
    for (const sug of correction.suggestions) {
      const btn = document.createElement("button");
      btn.className = "albert-popup-suggestion";
      btn.textContent = sug;
      btn.lang = langueTexte;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        Albert.applySuggestion(correction, sug);
        Albert.closeCorrectionPopup();
      });
      sugDiv.appendChild(btn);
    }

    const dismiss = document.createElement("button");
    dismiss.className = "albert-popup-dismiss";
    dismiss.textContent = AlbertI18n.t("correction.ignorer");
    dismiss.addEventListener("click", () => Albert.closeCorrectionPopup());
    sugDiv.appendChild(dismiss);

    body.appendChild(sugDiv);
  }

  popup.appendChild(body);

  /* --- Footer : navigation (identique à Firefox) --- */
  if (state && state.corrections && state.corrections.length > 1) {
    const footer = document.createElement("div");
    footer.className = "albert-popup-footer";

    const prevBtn = document.createElement("button");
    prevBtn.className = "albert-popup-nav albert-popup-nav-prev";
    prevBtn.textContent = AlbertI18n.t("correction.precedent");
    prevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      Albert.navigateError(-1);
    });
    footer.appendChild(prevBtn);

    const nextBtn = document.createElement("button");
    nextBtn.className = "albert-popup-nav albert-popup-nav-next";
    nextBtn.textContent = AlbertI18n.t("correction.suivant");
    nextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      Albert.navigateError(1);
    });
    footer.appendChild(nextBtn);

    popup.appendChild(footer);
  }

  /* --- Positionnement sous le mot --- */
  Albert.uiRoot().appendChild(popup);
  const rect = markEl.getBoundingClientRect();
  popup.style.top = (rect.bottom + 4) + "px";
  popup.style.left = rect.left + "px";

  /* Éviter le débordement à droite ou en bas. La bascule au-dessus du
     mot est bornée comme sous Firefox : près du haut de l'éditeur, la
     popup partait en négatif et son en-tête passait sous la barre de
     mise en forme. */
  requestAnimationFrame(() => {
    const popupRect = popup.getBoundingClientRect();
    if (popupRect.right > window.innerWidth - 10) {
      popup.style.left = (window.innerWidth - popupRect.width - 10) + "px";
    }
    if (popupRect.bottom > window.innerHeight - 10) {
      popup.style.top = Albert.bornerDansFenetre(
        rect.top - popupRect.height - 4,
        popupRect.height, window.innerHeight) + "px";
    }
  });

  Albert.trapFocus(popup);
  Albert.correctionPopup = popup;
};

/* Navigation entre erreurs */
Albert.navigateError = function (direction) {
  const state = Albert.composeState;
  if (!state || !state.corrections || state.corrections.length === 0) return;

  let newIdx = Albert.activePopupIdx + direction;
  if (newIdx < 0) newIdx = state.corrections.length - 1;
  if (newIdx >= state.corrections.length) newIdx = 0;

  const mark = document.querySelector(
    '[data-correction-index="' + newIdx + '"]'
  );
  if (mark) {
    mark.scrollIntoView({ block: "nearest", behavior: "smooth" });
    /* Les corrections stockées dans composeState n'ont pas de champ index :
       sans lui, applySuggestion ne retrouve pas le span souligné et
       retombe sur le repli par offset. */
    Albert.showCorrectionPopup(
      Object.assign({}, state.corrections[newIdx], { index: newIdx }),
      mark
    );
  }
};
