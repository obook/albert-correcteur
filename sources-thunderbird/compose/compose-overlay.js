/*
 * compose-overlay.js - Soulignements d'erreurs dans le compose Thunderbird.
 *
 * Contrairement à Firefox (overlay transparent par-dessus le champ),
 * Thunderbird permet de modifier directement le DOM du corps du
 * message (designMode). Ce module insère des <span> colorés autour
 * des mots erronés, directement dans le DOM du body éditable.
 *
 * Fonctions principales :
 *   - clearUnderlines()     : supprime tous les spans albert-error.
 *   - createUnderlineSpan() : crée un span accessible pour une erreur.
 *   - buildTextNodeMap()    : construit la correspondance offset ↔ nœud.
 *   - applyUnderlines()     : insère les spans dans le DOM.
 *   - garderCurseur()       : laisse le curseur en place pendant ces
 *                             changements.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

/* Clés identiques à celles retournées par l'API (champ "type" du JSON) */
Albert.UNDERLINE_CLASSES = {
  spelling: "albert-error-spelling",
  grammar: "albert-error-grammar",
  style: "albert-error-style",
};

/**
 * Exécute une action qui pose ou retire des spans, sans bouger le curseur.
 *
 * Changer les nœuds renvoie le curseur au bord du mot : la frappe
 * continuait au mauvais endroit. Le texte, lui, ne change pas : la
 * position en caractères depuis le début du message reste juste.
 *
 * @param {Function} agir - Action qui garde le texte identique.
 */
Albert.garderCurseur = function (agir) {
  const textes = function* () {
    const parcours = document.createTreeWalker(
      Albert.getComposeBody(), NodeFilter.SHOW_TEXT);
    let debut = 0;
    while (parcours.nextNode()) {
      const noeud = parcours.currentNode;
      yield { noeud, debut, fin: debut + noeud.length };
      debut += noeud.length;
    }
  };
  /* Hors d'un texte (ligne vide), le navigateur suit très bien tout seul. */
  const mesurer = (cible, decalage) => {
    for (const { noeud, debut } of textes()) {
      if (noeud === cible) return { rang: debut + decalage, enTete: decalage === 0 };
    }
    return null;
  };
  /* Entre deux nœuds, rester du même côté : fin d'un paragraphe et début
     du suivant ont le même rang. */
  const retrouver = ({ rang, enTete }) => {
    for (const { noeud, debut, fin } of textes()) {
      if (enTete ? rang < fin : rang <= fin) return [noeud, rang - debut];
    }
    return null;
  };

  const sel = document.getSelection();
  const bornes = sel && sel.rangeCount
    ? [mesurer(sel.anchorNode, sel.anchorOffset), mesurer(sel.focusNode, sel.focusOffset)]
    : [null];
  agir();
  if (bornes.includes(null)) return;
  const [ancre, foyer] = bornes.map(retrouver);
  if (!ancre || !foyer) return;
  /* Ne rien toucher si le curseur n'a pas bougé : Gecko oublierait le gras
     choisi pour la frappe à venir. */
  if (sel.anchorNode === ancre[0] && sel.anchorOffset === ancre[1]
    && sel.focusNode === foyer[0] && sel.focusOffset === foyer[1]) return;
  sel.setBaseAndExtent(...ancre, ...foyer);
};

Albert.clearUnderlines = function () {
  const marks = document.querySelectorAll("span.albert-error");
  if (marks.length === 0) return;
  Albert.garderCurseur(() => marks.forEach((mark) => {
    const parent = mark.parentNode;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
    parent.normalize();
  }));
};

Albert.createUnderlineSpan = function (correction, index) {
  const span = document.createElement("span");
  span.className = "albert-error " + (Albert.UNDERLINE_CLASSES[correction.type] || "albert-error-spelling");
  span.dataset.correctionIndex = index;
  span.setAttribute("role", "button");
  span.setAttribute("tabindex", "0");
  span.setAttribute("aria-label", correction.message || AlbertI18n.t("correction.erreurDetectee"));
  return span;
};

/* Construit la correspondance entre les offsets de innerText et les
 * nœuds texte du corps du message. L'algorithme est partagé avec la
 * version Firefox (util/inner-text.js) : compter un seul saut de ligne
 * par bloc décalait les offsets d'un caractère par paragraphe, si bien
 * que les erreurs des derniers paragraphes d'un long courriel
 * n'étaient plus soulignées. */
Albert.buildTextNodeMap = function (body) {
  return Albert.buildInnerTextSegments(body);
};

Albert.applyUnderlines = function (corrections) {
  Albert.clearUnderlines();
  if (!corrections || !corrections.length) return;

  const body = Albert.getComposeBody();
  if (!body) return;
  Albert.garderCurseur(() => Albert.poserSoulignements(body, corrections));
};

Albert.poserSoulignements = function (body, corrections) {
  const innerText = body.innerText;
  const textNodes = Albert.buildTextNodeMap(body);

  const sorted = corrections
    .map((c, i) => ({ ...c, index: i }))
    .sort((a, b) => b.offset - a.offset);

  for (const correction of sorted) {
    const realOffset = Albert.findRealOffset(innerText, correction.word, correction.offset);
    if (realOffset === -1) continue;

    const finErreur = realOffset + correction.word.length;

    /* Un mot peut chevaucher plusieurs nœuds texte, par exemple quand une
       partie est en gras ou dans un lien. Souligner uniquement le premier
       nœud laissait la fin du mot sans marque ni zone cliquable : on
       découpe donc la portion à souligner nœud par nœud. */
    const portions = [];
    for (const info of textNodes) {
      if (info.end <= realOffset || info.start >= finErreur) continue;
      /* nodeStart : décalage du segment dans son nœud quand des blancs
         de tête ont été effondrés par le rendu (util/inner-text.js). */
      const base = info.nodeStart || 0;
      portions.push({
        node: info.node,
        debut: Math.max(realOffset, info.start) - info.start + base,
        fin: Math.min(finErreur, info.end) - info.start + base,
      });
    }
    if (portions.length === 0) continue;

    /* De droite à gauche : découper un nœud ne décale pas les portions
       situées avant lui. */
    for (let i = portions.length - 1; i >= 0; i--) {
      const portion = portions[i];
      const span = Albert.createUnderlineSpan(correction, correction.index);
      try {
        /* setStart/setEnd sont dans le try : quand deux corrections se
           chevauchent (API bavarde, même mot signalé deux fois), le
           surroundContents de la première scinde le nœud et les offsets
           de la seconde dépassent sa nouvelle longueur. Hors du try,
           l'IndexSizeError interrompait tout le rendu. */
        const range = document.createRange();
        range.setStart(portion.node, portion.debut);
        range.setEnd(portion.node, portion.fin);
        range.surroundContents(span);
      } catch (err) {
        /* Le nœud a changé depuis la construction de la table :
           passer cette portion sans interrompre les corrections
           suivantes. */
        Albert.log("applyUnderlines : portion ignorée -", err && err.message);
        continue;
      }

      span.addEventListener("click", (e) => {
        e.stopPropagation();
        Albert.showCorrectionPopup(correction, span);
      });
      span.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          Albert.showCorrectionPopup(correction, span);
        }
      });
    }
  }
};
