/*
 * en.js - Textes de l'interface en anglais.
 *
 * Les quatre dictionnaires ont les mêmes clés et les mêmes
 * {paramètres} : tests/test-i18n.js le vérifie.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

Object.assign(globalThis.AlbertI18n.textes.en, {
  "langue.auto": "Automatic",
  "langue.fr": "French",
  "langue.en": "English",
  "langue.es": "Spanish",
  "langue.de": "German",
  "popup.titrePage": "Albert Correcteur - Settings",
  "popup.urlApi": "API URL",
  "popup.cleApi": "API key",
  "popup.modele": "Model",
  "popup.modeleVide": "- Enter the API key, then reload -",
  "popup.recharger": "Reload models",
  "popup.enregistrer": "Save",
  "popup.limites": "Account limits",
  "popup.parametres": "Preferences",
  "popup.obtenirCle": "Get an API key",
  "popup.codeSource": "Source code",
  "popup.auteur": "Developed by Olivier Booklage - ",
  "popup.soutenir": "☕ Support development",
  "popup.qrcode": "PayPal QR code to support Albert Correcteur",
  "popup.don": "Albert Correcteur is free software. If you find the extension useful, you can scan the QR code with your phone to donate via PayPal.",
  "popup.aucunModele": "No model selected.",
  "popup.enregistre": "Configuration saved.",
  "reglages.titrePage": "Albert Correcteur - Preferences",
  "reglages.retour": "Back",
  "reglages.theme": "Correction popup theme",
  "reglages.sombre": "Dark",
  "reglages.clair": "Light",
  "reglages.langueInterface": "Interface language",
  "reglages.langueCorrection": "Default correction language",
  "reglages.langueCorrectionAide": "In automatic mode, the language is guessed from the text. You can change it case by case in the correction popup.",
  "reglages.dictionnaire": "Personal dictionary",
  "reglages.dictionnaireAide": "Words ignored by the checker.",
  "reglages.aucunMot": "No ignored words.",
  "reglages.themeEnregistre": "Theme saved.",
  "reglages.langueEnregistree": "Language saved.",
  "reglages.retirer": "Remove from dictionary",
  "reglages.retire": "\"{mot}\" removed from the dictionary.",
  "modele.large": "Complex (120B), slow, about 30 s",
  "modele.medium": "Medium (24B), about 6 s",
  "modele.small": "Simple (8B), fast, about 2 s",
  "modele.code": "Code specialist (30B)",
  "modele.recommande": "(recommended)",
  "modele.chargement": "Loading...",
  "modele.erreurApi": "API error ({statut})",
  "modele.erreurChargement": "Loading error",
  "modele.disponibles.one": "{n} model available",
  "modele.disponibles.other": "{n} models available",
  "modele.aucunUtilisable": "No usable model ({n} returned by the API).",
  "modele.aucunDisponible": "No model available",
  "modele.erreurReseauDetail": "Network error: {detail}",
  "modele.erreurReseau": "Network error",
  "limites.rpm": "Requests / minute",
  "limites.rpd": "Requests / day",
  "limites.tpm": "Tokens / minute",
  "limites.tpd": "Tokens / day",
  "limites.illimite": "unlimited",
  "limites.nonPubliees": "This endpoint does not publish account limits.",
  "limites.indisponiblesHttp": "Limits unavailable (HTTP {statut}).",
  "limites.aucune": "No limit declared for this account.",
  "limites.plafondsModele": "Limits for this model",
  "limites.plusBas": "Lowest account limit, model not matched",
  "limites.usage": "Today's usage for this model",
  "limites.indisponibles": "Limits unavailable: {detail}",
});
