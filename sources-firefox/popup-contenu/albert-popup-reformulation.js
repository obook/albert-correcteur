/*
 * albert-popup-reformulation.js - Popup de reformulation.
 *
 * Affiche les propositions de reformulation renvoyées par l'API
 * après un clic sur "Reformuler avec Auguste" dans le menu
 * contextuel. Chaque suggestion est un bouton cliquable qui
 * remplace le texte sélectionné dans le champ d'origine.
 *
 * Le remplacement utilise la sélection sauvegardée par
 * albert-popup-common.js (événement contextmenu) pour retrouver
 * la position exacte du texte à remplacer.
 *
 * Dépendances :
 *   - albert-popup-common.js  (savedSelection, closePopup, trapFocus)
 *   - popup-contenu/popup-layout.js (positionPopupAtClick,
 *                               initPopupDrag, createPopupHeader)
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

Albert.showReformulationPopup = function (originalText, suggestions,
  personaLabel, langueTexte = "fr") {
  Albert.log("showReformulationPopup:", suggestions.length, "suggestions",
    "persona=" + (personaLabel || "(aucun)"),
    "originalText.length=" + originalText.length);
  Albert.closePopup();
  const loadingToast = Albert.uiRoot().querySelector(".albert-toast");
  if (loadingToast) loadingToast.remove();

  const themeClass = Albert.getPopupThemeClass();
  const popup = document.createElement("div");
  popup.className = "albert-popup" + (themeClass ? " " + themeClass : "");
  popup.setAttribute("role", "dialog");
  popup.lang = AlbertI18n.langue;
  popup.setAttribute("aria-label", AlbertI18n.t("reformulation.titre"));
  popup.setAttribute("aria-modal", "true");
  const h2 = document.createElement("h2");
  h2.className = "albert-sr-only";
  h2.textContent = AlbertI18n.t("reformulation.titre");
  popup.appendChild(h2);

  /* Header */
  const { headerLeft, handle } = Albert.createPopupHeader(popup);

  const title = document.createElement("span");
  title.className = "albert-popup-mode-btn";
  title.textContent = personaLabel
    ? AlbertI18n.t("reformulation.reformuler", { persona: personaLabel })
    : AlbertI18n.t("correction.reformuler");
  title.style.cursor = "default";
  headerLeft.appendChild(title);

  /* Corps */
  const body = document.createElement("div");
  body.className = "albert-popup-body";

  /* Compter les boutons réellement générés : un block sans suggestion
     chaînée valide ne doit pas masquer le message "aucune
     proposition". */
  let totalSuggestions = 0;

  suggestions.forEach((s) => {
    const sugList = (s.suggestions || []).filter((sug) => typeof sug === "string" && sug.length > 0);
    if (sugList.length === 0 && !s.message) return;

    const block = document.createElement("div");
    block.style.marginBottom = "8px";

    if (s.message) {
      const msg = document.createElement("div");
      msg.className = "albert-popup-message";
      msg.textContent = s.message;
      msg.lang = langueTexte;
      block.appendChild(msg);
    }

    const sugBox = document.createElement("div");
    sugBox.className = "albert-popup-suggestions";

    sugList.forEach((sug) => {
      const btn = document.createElement("button");
      btn.className = "albert-popup-suggestion";
      btn.textContent = sug;
      btn.lang = langueTexte;
      btn.addEventListener("click", () => {
        Albert.applyReformulation(originalText, sug);
        Albert.closePopup();
      });
      sugBox.appendChild(btn);
      totalSuggestions++;
    });
    block.appendChild(sugBox);
    body.appendChild(block);
  });

  if (totalSuggestions === 0) {
    const msg = document.createElement("div");
    msg.className = "albert-popup-message";
    msg.textContent = AlbertI18n.t("reformulation.aucune");
    body.appendChild(msg);
  }

  popup.appendChild(body);
  /* Comme la correction : dans le plus haut cadre accessible. Laissée
     dans l'iframe d'éditeur (messagerie et bulletins de Pronote), la
     popup y était rognée et, plus haute que le cadre, ne pouvait plus
     bouger verticalement. */
  const hote = Albert.fenetreHote();
  Albert.uiRoot(hote.win.document).appendChild(popup);
  Albert.ecouterFermeture(hote.win.document);

  Albert.positionPopupAtClick(popup, hote.dx, hote.dy);
  Albert.initPopupDrag(popup, handle);
  /* Focus laissé au champ : la zone d'appréciation du bulletin de
     Pronote est retirée de la page dès qu'elle perd le focus, la
     reformulation visait alors un champ détruit. Au clavier, Tab
     entre dans la popup (entrerDansPopupSurTab). */
  Albert.trapFocus(popup, { focusInitial: false });
  Albert.activePopup = popup;
};

/* Applique la reformulation en utilisant la sélection sauvegardée. */
Albert.applyReformulation = function (originalText, replacement) {
  const saved = Albert.savedSelection;
  Albert.log("applyReformulation:",
    saved ? "savedSelection." + saved.type : "savedSelection=null",
    "replacement.length=" + replacement.length);
  if (!saved) {
    Albert.warn("applyReformulation: aucune sélection sauvegardée, "
      + "remplacement impossible. L'éditeur a peut-être perdu le focus "
      + "entre le contextmenu et le clic dans la popup.");
    return;
  }

  /* Éviter le double point final */
  const punctuation = [".", "!", "?", ";", ":"];
  const origEnds = punctuation.includes(originalText.trim().slice(-1));
  const replEnds = punctuation.includes(replacement.trim().slice(-1));
  if (!origEnds && replEnds) {
    replacement = replacement.trim().slice(0, -1);
  }

  if (saved && saved.type === "input") {
    const el = saved.el;
    /* La position sauvegardée fait foi : un indexOf prioritaire
       remplacerait la mauvaise occurrence quand le même texte apparaît
       plusieurs fois dans le champ (formules de politesse, listes). */
    let idx = saved.start;
    if (el.value.slice(saved.start, saved.start + originalText.length) !== originalText) {
      const trouve = el.value.indexOf(originalText, saved.start);
      idx = (trouve !== -1) ? trouve : -1;
    }
    if (idx === -1) {
      /* Le champ a changé pendant la reformulation : remplacer la plage
         sauvegardée écraserait du texte sans rapport. */
      Albert.showToast(AlbertI18n.t("toast.reformulationImpossible"), 3000);
    } else {
      Albert.remplacerDansChamp(el, idx, idx + originalText.length, replacement);
      Albert.compterUsage("reformulations");
    }
  } else if (saved && saved.type === "range") {
    const host = saved.host;
    const sel = window.getSelection();
    if (host) host.focus();
    sel.removeAllRanges();
    sel.addRange(saved.range);
    /* Passer par la chaîne d'événements complète (beforeinput,
       textInput, execCommand, repli paste). Une manipulation DOM
       directe laisse le modèle interne de Draft.js, Lexical, CKEditor
       ou ProseMirror désynchronisé : l'éditeur restaure alors l'ancien
       texte au rendu suivant. */
    if (host) {
      Albert._insertTextInEditor(host, replacement);
    } else {
      const range = saved.range;
      range.deleteContents();
      range.insertNode(document.createTextNode(replacement));
      sel.collapseToEnd();
    }
    Albert.compterUsage("reformulations");
  }

  Albert.savedSelection = null;
};
