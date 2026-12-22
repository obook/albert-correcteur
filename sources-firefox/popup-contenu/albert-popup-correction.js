/*
 * albert-popup-correction.js - Popup de correction orthographique.
 *
 * Affiche une popup flottante au clic sur une erreur soulignée.
 * La popup contient :
 *   - Un sélecteur de mode (Correcteur / Reformuler).
 *   - Un sélecteur de langue de correction (défaut, fr, en, es, de).
 *   - Le message d'explication de l'erreur.
 *   - Un bouton pour ajouter le mot au dictionnaire personnel.
 *   - L'extrait avec la suggestion principale.
 *   - Les boutons de suggestion (clic → applySuggestion).
 *   - Un bouton "Ignorer".
 *   - Une barre de navigation Précédent / Suivant.
 *
 * La popup est déplaçable (drag via la poignée), accessible
 * (piège de focus, aria-modal) et positionnée automatiquement
 * pour rester visible dans la fenêtre.
 *
 * Dépendances :
 *   - albert-popup-common.js  (closePopup, trapFocus)
 *   - util/popup-base.js      (getPopupThemeClass)
 *   - popup-contenu/popup-layout.js (initPopupDrag, createPopupHeader)
 *   - albert-apply.js         (applySuggestion)
 *   - albert-utils.js         (ignoreWord, filterIgnoredCorrections)
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

Albert.showPopup = function (el, correction, markEl) {
  /* Sauvegarder la position si le popup existe (navigation entre erreurs) */
  if (Albert.activePopup) {
    const rect = Albert.activePopup.getBoundingClientRect();
    Albert.popupPosition = { top: rect.top, left: rect.left };
  }
  Albert.closePopup();

  const state = Albert.getOrCreateState(el);
  Albert.activePopupIdx = correction.idx !== undefined ? correction.idx : state.corrections.indexOf(correction);

  const themeClass = Albert.getPopupThemeClass();
  const popup = document.createElement("div");
  popup.className = "albert-popup" + (themeClass ? " " + themeClass : "");
  popup.setAttribute("role", "dialog");
  popup.lang = AlbertI18n.langue;
  popup.setAttribute("aria-label", AlbertI18n.t("correction.titre"));
  popup.setAttribute("aria-modal", "true");
  const h2 = document.createElement("h2");
  h2.className = "albert-sr-only";
  h2.textContent = AlbertI18n.t("correction.titre");
  popup.appendChild(h2);

  /* --- Header --- */
  const { headerLeft, handle } = Albert.createPopupHeader(popup);

  /* Menu déroulant mode (Correcteur / Reformuler) */
  const modeWrap = document.createElement("div");
  modeWrap.className = "albert-popup-mode-wrap";

  const modeBtn = document.createElement("button");
  modeBtn.className = "albert-popup-mode-btn";
  modeBtn.textContent = Albert.mode === "correction"
    ? AlbertI18n.t("correction.correcteur")
    : AlbertI18n.t("correction.reformuler");
  const chevron = document.createElement("span");
  chevron.className = "albert-popup-chevron";
  chevron.textContent = "▾";
  chevron.setAttribute("aria-hidden", "true");
  modeBtn.setAttribute("aria-expanded", "false");
  modeBtn.appendChild(document.createTextNode(" "));
  modeBtn.appendChild(chevron);

  const modeMenu = document.createElement("div");
  modeMenu.className = "albert-popup-mode-menu";
  modeMenu.style.display = "none";

  const modes = [
    { id: "correction", label: AlbertI18n.t("correction.correcteur") },
    { id: "reformulation", label: AlbertI18n.t("correction.reformuler") },
  ];
  modes.forEach((m) => {
    const item = document.createElement("button");
    item.className = "albert-popup-mode-item";
    item.textContent = m.label;
    if (m.id === Albert.mode) {
      item.setAttribute("aria-current", "true");
      const check = document.createElement("span");
      check.className = "albert-popup-check";
      check.textContent = "✓";
      check.setAttribute("aria-hidden", "true");
      item.appendChild(document.createTextNode(" "));
      item.appendChild(check);
      item.classList.add("active");
    }
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      Albert.mode = m.id;
      const st = Albert.getOrCreateState(el);
      st.lastCheckedText = "";
      Albert.closePopup();
      Albert.triggerCheck(el);
    });
    modeMenu.appendChild(item);
  });

  modeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const ouvrir = modeMenu.style.display === "none";
    modeMenu.style.display = ouvrir ? "block" : "none";
    modeBtn.setAttribute("aria-expanded", String(ouvrir));
  });

  modeWrap.appendChild(modeBtn);
  modeWrap.appendChild(modeMenu);
  headerLeft.appendChild(modeWrap);

  /* Langue de correction : select natif, le navigateur le dessine hors
     de la popup (overflow hidden) là où un menu maison de cinq entrées
     serait tronqué. Limite connue : dans un document en designMode,
     Gecko place le curseur au lieu de dérouler la liste ; la popup de
     correction vit dans la fenêtre hôte, hors de l'éditeur, sauf cadre
     d'origine différente. L'entrée "defaut" (langue des paramètres,
     nommée dans le libellé pour qu'on sache ce qu'on quitte) efface le
     choix du champ ; un autre champ repart lui aussi sur le défaut. */
  const langueSelect = document.createElement("select");
  langueSelect.className = "albert-popup-langue-select";
  langueSelect.setAttribute("aria-label", AlbertI18n.t("correction.langue"));
  const libelleDefaut = Albert.langueDefaut === "auto"
    ? AlbertI18n.t("correction.defautAuto")
    : Albert.nomLangue(Albert.langueDefaut);
  const entreesLangue = [["defaut",
    AlbertI18n.t("correction.defaut", { langue: libelleDefaut })]]
    .concat(Object.entries(Albert.LANG_LABELS));
  for (const [code, libelle] of entreesLangue) {
    langueSelect.add(new Option(libelle, code));
  }
  langueSelect.value = state.langueChoisie || "defaut";
  langueSelect.addEventListener("change", () => {
    if (langueSelect.value === "defaut") {
      state.langueChoisie = null;
    } else {
      state.langueChoisie = langueSelect.value;
    }
    state.lastCheckedText = "";
    Albert.closePopup();
    /* force : comme le clic sur le badge, un choix explicite passe outre
       la pause de limite de débit, sinon il serait ignoré sans retour. */
    Albert.triggerCheck(el, true);
  });
  headerLeft.appendChild(langueSelect);

  /* --- Corps --- */
  const body = document.createElement("div");
  body.className = "albert-popup-body";

  /* Message + bouton ignorer */
  const msgRow = document.createElement("div");
  msgRow.className = "albert-popup-msg-row";

  const msg = document.createElement("div");
  msg.className = "albert-popup-message";
  msg.textContent = correction.message || AlbertI18n.t("correction.erreurDetectee");
  const langueTexte = state.lang || "fr";
  if (correction.message) msg.lang = correction.local ? "fr" : langueTexte;
  msgRow.appendChild(msg);

  const ignoreBtn = document.createElement("button");
  ignoreBtn.className = "albert-popup-ignore-rule";
  ignoreBtn.title = AlbertI18n.t("correction.desactiver");
  ignoreBtn.setAttribute("aria-label", ignoreBtn.title);
  ignoreBtn.textContent = "⊘";
  ignoreBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    const text = Albert.getTextContent(el);
    /* correction.word est fiable même si le texte a changé depuis le
       rendu ; l'extraction par offset ajouterait alors le mauvais mot
       au dictionnaire personnel. */
    const word = correction.word
      || text.slice(correction.offset, correction.offset + correction.length);
    await Albert.ignoreWord(word);
    const st = Albert.getOrCreateState(el);
    st.corrections = Albert.filterIgnoredCorrections(st.corrections, text);
    Albert.closePopup();
    Albert.renderCorrections(el);
  });
  msgRow.appendChild(ignoreBtn);
  body.appendChild(msgRow);

  /* Extrait */
  const text = Albert.getTextContent(el);
  const original = text.slice(correction.offset, correction.offset + correction.length);
  const extract = document.createElement("div");
  extract.className = "albert-popup-extract";
  Albert.ecrireAvecExtrait(extract, "correction.essayez", "mot",
    (correction.suggestions && correction.suggestions[0]) || original,
    langueTexte);
  body.appendChild(extract);

  /* Boutons de suggestion */
  const sugBox = document.createElement("div");
  sugBox.className = "albert-popup-suggestions";

  (correction.suggestions || []).forEach((sug) => {
    const btn = document.createElement("button");
    btn.className = "albert-popup-suggestion";
    btn.textContent = sug;
    btn.lang = langueTexte;
    btn.addEventListener("click", () => {
      Albert.applySuggestion(el, correction, sug);
      Albert.closePopup();
    });
    sugBox.appendChild(btn);
  });

  const dismiss = document.createElement("button");
  dismiss.className = "albert-popup-dismiss";
  dismiss.textContent = AlbertI18n.t("correction.ignorer");
  dismiss.addEventListener("click", () => Albert.closePopup());
  sugBox.appendChild(dismiss);

  body.appendChild(sugBox);
  popup.appendChild(body);

  /* --- Footer : navigation --- */
  if (state.corrections.length > 1) {
    const footer = document.createElement("div");
    footer.className = "albert-popup-footer";

    const prevBtn = document.createElement("button");
    prevBtn.className = "albert-popup-nav albert-popup-nav-prev";
    prevBtn.textContent = AlbertI18n.t("correction.precedent");
    prevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      Albert.navigateError(el, -1);
    });
    footer.appendChild(prevBtn);

    const nextBtn = document.createElement("button");
    nextBtn.className = "albert-popup-nav albert-popup-nav-next";
    nextBtn.textContent = AlbertI18n.t("correction.suivant");
    nextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      Albert.navigateError(el, 1);
    });
    footer.appendChild(nextBtn);

    popup.appendChild(footer);
  }

  /* Pas document.body : dans une iframe d'éditeur, ce corps est le
     texte à corriger, la popup s'y insérerait comme du contenu. Elle
     va dans le plus haut cadre accessible, que l'iframe ne la rogne pas. */
  const hote = Albert.fenetreHote();
  Albert.uiRoot(hote.win.document).appendChild(popup);
  Albert.ecouterFermeture(hote.win.document);

  /* --- Positionnement --- */
  if (Albert.popupPosition) {
    popup.style.top = Albert.popupPosition.top + "px";
    popup.style.left = Albert.popupPosition.left + "px";
  } else {
    const markRect = markEl.getBoundingClientRect();
    const markTop = markRect.top + hote.dy;
    popup.style.top = (markRect.bottom + hote.dy + 4) + "px";
    popup.style.left = (markRect.left + hote.dx) + "px";
    requestAnimationFrame(() => {
      const popupRect = popup.getBoundingClientRect();
      if (popupRect.right > hote.win.innerWidth - 10) {
        popup.style.left = (hote.win.innerWidth - popupRect.width - 10) + "px";
      }
      if (popupRect.bottom > hote.win.innerHeight - 10) {
        /* Bornée : une popup plus haute que la place au-dessus du mot
           sortirait par le haut. */
        popup.style.top = Albert.bornerDansFenetre(
          markTop - popupRect.height - 4,
          popupRect.height, hote.win.innerHeight) + "px";
      }
    });
  }

  /* Rendre le focus au champ à la fermeture. trapFocus écarte un
     <body>, or c'est le champ même d'une iframe d'éditeur : sans cela,
     le focus restait dans la page, hors de l'éditeur. */
  if (!Albert._previousFocus && el.ownerDocument.activeElement === el) {
    Albert._previousFocus = el;
  }
  Albert.initPopupDrag(popup, handle);
  /* Focus laissé au champ : la zone d'appréciation du bulletin de
     Pronote est retirée de la page dès qu'elle perd le focus, la
     suggestion visait alors un champ détruit. Clics dans la popup : voir
     surMousedown ; clavier : Tab y entre (entrerDansPopupSurTab). */
  Albert.trapFocus(popup, { focusInitial: false });
  Albert.activePopup = popup;
};

/* Navigation entre erreurs. */
Albert.navigateError = function (el, direction) {
  const state = Albert.getOrCreateState(el);
  if (state.corrections.length === 0) {
    return;
  }

  let newIdx = Albert.activePopupIdx + direction;
  if (newIdx < 0) newIdx = state.corrections.length - 1;
  if (newIdx >= state.corrections.length) newIdx = 0;

  const container = state.overlay || el;
  const mark = container.querySelector(`.albert-error[data-idx="${newIdx}"]`);
  if (mark) {
    /* Au clavier, garder le focus sur le même bouton de la popup suivante.
       À la souris, il est resté dans le champ (surMousedown). */
    const popup = Albert.activePopup;
    const auClavier = popup && popup.contains(popup.getRootNode().activeElement);
    mark.scrollIntoView({ block: "nearest", behavior: "smooth" });
    Albert.showPopup(el, state.corrections[newIdx], mark);
    if (auClavier) {
      Albert.activePopup.querySelector(direction < 0
        ? ".albert-popup-nav-prev" : ".albert-popup-nav-next").focus();
    }
  }
};

/**
 * Ouvre la popup sur la première erreur soulignée et y place le focus.
 *
 * @param {HTMLElement} el - Champ corrigé.
 * @returns {boolean} false si aucune erreur n'est soulignée.
 */
Albert.ouvrirPremiereErreur = function (el) {
  const state = Albert.getOrCreateState(el);
  const mark = state.overlay && state.overlay.querySelector(".albert-error");
  const correction = mark && state.corrections[mark.dataset.idx];
  if (!correction) return false;
  mark.scrollIntoView({ block: "nearest" });
  Albert.showPopup(el, correction, mark);
  Albert.activePopup.querySelector(SELECTEUR_FOCUSABLES).focus();
  return true;
};
