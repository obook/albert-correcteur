/*
 * es.js - Textes de l'interface en espagnol.
 *
 * Les quatre dictionnaires ont les mêmes clés et les mêmes
 * {paramètres} : tests/test-i18n.js le vérifie.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

Object.assign(globalThis.AlbertI18n.textes.es, {
  "langue.auto": "Automático",
  "langue.fr": "Francés",
  "langue.en": "Inglés",
  "langue.es": "Español",
  "langue.de": "Alemán",
  "popup.titrePage": "Albert Correcteur - Configuración",
  "popup.urlApi": "URL de la API",
  "popup.cleApi": "Clave de la API",
  "popup.modele": "Modelo",
  "popup.modeleVide": "- Introduzca la clave de la API y recargue -",
  "popup.recharger": "Recargar los modelos",
  "popup.enregistrer": "Guardar",
  "popup.limites": "Límites de la cuenta",
  "popup.parametres": "Ajustes",
  "popup.obtenirCle": "Obtener una clave de API",
  "popup.codeSource": "Código fuente",
  "popup.auteur": "Desarrollado por Olivier Booklage - ",
  "popup.soutenir": "☕ Apoyar el desarrollo",
  "popup.qrcode": "Código QR de PayPal para apoyar Albert Correcteur",
  "popup.don": "Albert Correcteur es software libre y gratuito. Si la extensión le resulta útil, puede escanear el código QR con su teléfono para donar con PayPal.",
  "popup.aucunModele": "Ningún modelo seleccionado.",
  "popup.enregistre": "Configuración guardada.",
  "reglages.titrePage": "Albert Correcteur - Ajustes",
  "reglages.retour": "Volver",
  "reglages.theme": "Tema de la ventana de corrección",
  "reglages.sombre": "Oscuro",
  "reglages.clair": "Claro",
  "reglages.langueInterface": "Idioma de la interfaz",
  "reglages.langueCorrection": "Idioma de corrección predeterminado",
  "reglages.langueCorrectionAide": "En modo automático, el idioma se deduce del texto. Puede cambiarlo en cada caso desde la ventana de corrección.",
  "reglages.dictionnaire": "Diccionario personal",
  "reglages.dictionnaireAide": "Palabras ignoradas por el corrector.",
  "reglages.aucunMot": "Ninguna palabra ignorada.",
  "reglages.themeEnregistre": "Tema guardado.",
  "reglages.langueEnregistree": "Idioma guardado.",
  "reglages.retirer": "Quitar del diccionario",
  "reglages.retire": "\"{mot}\" eliminada del diccionario.",
  "modele.large": "Complejo (120B), lento, unos 30 s",
  "modele.medium": "Intermedio (24B), unos 6 s",
  "modele.small": "Sencillo (8B), rápido, unos 2 s",
  "modele.code": "Especializado en código (30B)",
  "modele.recommande": "(recomendado)",
  "modele.chargement": "Cargando...",
  "modele.erreurApi": "Error de la API ({statut})",
  "modele.erreurChargement": "Error de carga",
  "modele.disponibles.one": "{n} modelo disponible",
  "modele.disponibles.other": "{n} modelos disponibles",
  "modele.aucunUtilisable": "Ningún modelo utilizable ({n} devueltos por la API).",
  "modele.aucunDisponible": "Ningún modelo disponible",
  "modele.erreurReseauDetail": "Error de red: {detail}",
  "modele.erreurReseau": "Error de red",
  "limites.rpm": "Peticiones / minuto",
  "limites.rpd": "Peticiones / día",
  "limites.tpm": "Tokens / minuto",
  "limites.tpd": "Tokens / día",
  "limites.illimite": "ilimitado",
  "limites.nonPubliees": "Este endpoint no publica los límites de la cuenta.",
  "limites.indisponiblesHttp": "Límites no disponibles (HTTP {statut}).",
  "limites.aucune": "No hay límites declarados para esta cuenta.",
  "limites.plafondsModele": "Límites de este modelo",
  "limites.plusBas": "Límite más bajo de la cuenta, modelo no asociado",
  "limites.usage": "Uso de hoy para este modelo",
  "limites.indisponibles": "Límites no disponibles: {detail}",
});
