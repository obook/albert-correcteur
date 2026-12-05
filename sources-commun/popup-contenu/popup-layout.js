/*
 * popup-layout.js - Mise en page des popups (drag, position, header).
 *
 * Fonctions utilitaires de présentation :
 *   - initPopupDrag   : déplacement de la popup par son bandeau.
 *   - positionPopupAtClick : positionnement près du clic droit
 *     (pour les popups de reformulation et traduction).
 *   - createPopupHeader : création du header standard (icône Albert,
 *     poignée de déplacement, bouton fermer).
 *
 * Fichier propre à Firefox jusqu'en août 2026, passé en commun pour
 * que la popup de traduction de Thunderbird ait le même bandeau, le
 * même positionnement et le même déplacement à la souris.
 *
 * Auteur : O. Booklage
 * Date : avril 2026
 * Licence : MIT
 */

"use strict";

window.Albert = window.Albert || {};

/* --- Drag (déplacement de la popup via la poignée) --- */

/**
 * Ramène une coordonnée dans les limites de la fenêtre.
 *
 * Une popup plus grande que la fenêtre est collée au bord haut ou
 * gauche : la repousser vers l'autre bord cacherait son bandeau, donc
 * la poignée qui sert à la ramener.
 *
 * @param {number} valeur        - Coordonnée voulue, en pixels.
 * @param {number} taillePopup   - Largeur ou hauteur de la popup.
 * @param {number} tailleFenetre - Largeur ou hauteur de la fenêtre.
 * @returns {number} Coordonnée retenue.
 */
Albert.bornerDansFenetre = function (valeur, taillePopup, tailleFenetre) {
  const maximum = Math.max(0, tailleFenetre - taillePopup);
  return Math.min(Math.max(valeur, 0), maximum);
};

Albert.initPopupDrag = function (popup, handle) {
  /* Document de la popup et non du script : une popup ouverte depuis
     une iframe d'éditeur vit dans le cadre parent. */
  const vue = popup.ownerDocument.defaultView;
  /* Tout le bandeau sert de poignée, pas seulement le ⠿ : sur Pronote,
     des utilisateurs attrapaient le titre et la popup ne bougeait pas. */
  const zone = handle.closest(".albert-popup-header") || handle;
  let startX, startY, origLeft, origTop;

  /* Événements pointeur capturés par la zone : les déplacements lui
     parviennent directement, même quand la page (Pronote) bloque la
     propagation de mousemove et mouseup avant le document. */
  zone.addEventListener("pointerdown", (e) => {
    /* La liste de langue de la traduction est faite de <li> : captés,
       leur clic partait au bandeau et le choix restait sans effet. */
    if (e.button !== 0
      || e.target.closest("button, select, input, [role=listbox]")) return;
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    startX = e.clientX;
    startY = e.clientY;
    const rect = popup.getBoundingClientRect();
    origLeft = rect.left;
    origTop = rect.top;
    /* La popup centrée porte un translateX(-50%) posé par
       positionPopupAtClick. La position écrite ensuite subirait encore
       cette translation, et la popup sautait d'une demi-largeur au
       moment où on l'attrape. */
    popup.style.transform = "none";
    popup.style.left = origLeft + "px";
    popup.style.top = origTop + "px";
    handle.style.cursor = "grabbing";
  });

  zone.addEventListener("pointermove", (e) => {
    if (!zone.hasPointerCapture(e.pointerId)) return;
    const rect = popup.getBoundingClientRect();
    popup.style.left = Albert.bornerDansFenetre(
      origLeft + e.clientX - startX, rect.width, vue.innerWidth) + "px";
    popup.style.top = Albert.bornerDansFenetre(
      origTop + e.clientY - startY, rect.height, vue.innerHeight) + "px";
  });

  /* La capture tombe d'elle-même au relâchement. */
  zone.addEventListener("lostpointercapture", () => {
    handle.style.cursor = "grab";
  });
};

/* --- Positionnement près du clic droit --- */

/**
 * Place la popup près du clic droit sauvegardé.
 *
 * @param {HTMLElement} popup - Popup déjà insérée dans son document.
 * @param {number} [dx=0] - Décalage horizontal du cadre du clic dans
 *   la fenêtre de la popup (voir fenetreHote).
 * @param {number} [dy=0] - Décalage vertical, de même.
 */
Albert.positionPopupAtClick = function (popup, dx = 0, dy = 0) {
  const saved = Albert.savedSelection;
  /* Fenêtre de la popup et non du script : ouverte depuis une iframe
     d'éditeur, elle vit dans le cadre parent. */
  const vue = popup.ownerDocument.defaultView;
  if (saved && saved.clickPos) {
    const x = saved.clickPos.x + dx;
    const y = saved.clickPos.y + dy;
    popup.style.top = (y + 4) + "px";
    popup.style.left = x + "px";
    requestAnimationFrame(() => {
      const popupRect = popup.getBoundingClientRect();
      if (popupRect.right > vue.innerWidth - 10) {
        popup.style.left = (vue.innerWidth - popupRect.width - 10) + "px";
      }
      if (popupRect.bottom > vue.innerHeight - 10) {
        /* Remontée au-dessus du clic, bornée : sur un clic haut dans la
           fenêtre, une popup longue passait au-dessus du bord. */
        popup.style.top = Albert.bornerDansFenetre(
          y - popupRect.height - 4,
          popupRect.height, vue.innerHeight) + "px";
      }
    });
  } else {
    popup.style.top = "20%";
    popup.style.left = "50%";
    popup.style.transform = "translateX(-50%)";
  }
};

/* --- Création du header standard (icône + poignée + fermer) --- */

/**
 * Construit le bandeau standard d'une popup.
 *
 * @param {HTMLElement} popup   - Popup à coiffer.
 * @param {Function} [onClose]  - Fermeture appelée par le bouton ✕.
 *                                Par défaut Albert.closePopup, qui
 *                                n'existe que côté Firefox.
 * @returns {{header: HTMLElement, headerLeft: HTMLElement,
 *            headerRight: HTMLElement, handle: HTMLElement}}
 */
Albert.createPopupHeader = function (popup, onClose) {
  const header = document.createElement("div");
  header.className = "albert-popup-header";

  const headerLeft = document.createElement("div");
  headerLeft.className = "albert-popup-header-left";

  /* Image de fond posée par popup-dark.css et non balise <img> : une
     source en moz-extension:// reste vide dans la fenêtre de
     composition de Thunderbird, qui n'affiche que le cadre de l'image
     manquante (même contrainte que le badge). */
  const icon = document.createElement("span");
  icon.className = "albert-popup-icon";
  icon.setAttribute("aria-hidden", "true");
  headerLeft.appendChild(icon);

  header.appendChild(headerLeft);

  const headerRight = document.createElement("div");
  headerRight.className = "albert-popup-header-right";

  const handle = document.createElement("div");
  handle.className = "albert-popup-handle";
  handle.textContent = "⠿";
  handle.title = AlbertI18n.t("commun.deplacer");
  handle.setAttribute("aria-hidden", "true");
  headerRight.appendChild(handle);

  const closeBtn = document.createElement("button");
  closeBtn.className = "albert-popup-close";
  closeBtn.textContent = "✕";
  closeBtn.setAttribute("aria-label", AlbertI18n.t("commun.fermer"));
  closeBtn.addEventListener("click", () => {
    if (onClose) onClose();
    else Albert.closePopup();
  });
  headerRight.appendChild(closeBtn);

  header.appendChild(headerRight);
  popup.appendChild(header);

  return { header, headerLeft, headerRight, handle };
};
