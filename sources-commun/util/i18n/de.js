/*
 * de.js - Textes de l'interface en allemand.
 *
 * Les quatre dictionnaires ont les mêmes clés et les mêmes
 * {paramètres} : tests/test-i18n.js le vérifie.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

Object.assign(globalThis.AlbertI18n.textes.de, {
  "langue.auto": "Automatisch",
  "langue.fr": "Französisch",
  "langue.en": "Englisch",
  "langue.es": "Spanisch",
  "langue.de": "Deutsch",
  "popup.titrePage": "Albert Correcteur - Konfiguration",
  "popup.urlApi": "API-URL",
  "popup.cleApi": "API-Schlüssel",
  "popup.modele": "Modell",
  "popup.modeleVide": "- API-Schlüssel eingeben, dann neu laden -",
  "popup.recharger": "Modelle neu laden",
  "popup.enregistrer": "Speichern",
  "popup.limites": "Kontolimits",
  "popup.parametres": "Einstellungen",
  "popup.obtenirCle": "API-Schlüssel erhalten",
  "popup.codeSource": "Quellcode",
  "popup.auteur": "Entwickelt von Olivier Booklage - ",
  "popup.soutenir": "☕ Entwicklung unterstützen",
  "popup.qrcode": "PayPal-QR-Code zur Unterstützung von Albert Correcteur",
  "popup.don": "Albert Correcteur ist freie und kostenlose Software. Wenn Ihnen die Erweiterung nützt, können Sie den QR-Code mit dem Telefon scannen und über PayPal spenden.",
  "popup.aucunModele": "Kein Modell ausgewählt.",
  "popup.enregistre": "Konfiguration gespeichert.",
  "reglages.titrePage": "Albert Correcteur - Einstellungen",
  "reglages.retour": "Zurück",
  "reglages.theme": "Design des Korrekturfensters",
  "reglages.sombre": "Dunkel",
  "reglages.clair": "Hell",
  "reglages.langueInterface": "Sprache der Oberfläche",
  "reglages.langueCorrection": "Standardsprache der Korrektur",
  "reglages.langueCorrectionAide": "Im automatischen Modus wird die Sprache aus dem Text erkannt. Im Korrekturfenster lässt sie sich im Einzelfall ändern.",
  "reglages.dictionnaire": "Persönliches Wörterbuch",
  "reglages.dictionnaireAide": "Wörter, die die Prüfung ignoriert.",
  "reglages.aucunMot": "Keine ignorierten Wörter.",
  "reglages.themeEnregistre": "Design gespeichert.",
  "reglages.langueEnregistree": "Sprache gespeichert.",
  "reglages.retirer": "Aus dem Wörterbuch entfernen",
  "reglages.retire": "\"{mot}\" aus dem Wörterbuch entfernt.",
  "modele.large": "Komplex (120B), langsam, etwa 30 s",
  "modele.medium": "Mittel (24B), etwa 6 s",
  "modele.small": "Einfach (8B), schnell, etwa 2 s",
  "modele.code": "Auf Code spezialisiert (30B)",
  "modele.recommande": "(empfohlen)",
  "modele.chargement": "Wird geladen...",
  "modele.erreurApi": "API-Fehler ({statut})",
  "modele.erreurChargement": "Ladefehler",
  "modele.disponibles.one": "{n} Modell verfügbar",
  "modele.disponibles.other": "{n} Modelle verfügbar",
  "modele.aucunUtilisable": "Kein nutzbares Modell ({n} von der API geliefert).",
  "modele.aucunDisponible": "Kein Modell verfügbar",
  "modele.erreurReseauDetail": "Netzwerkfehler: {detail}",
  "modele.erreurReseau": "Netzwerkfehler",
  "limites.rpm": "Anfragen / Minute",
  "limites.rpd": "Anfragen / Tag",
  "limites.tpm": "Tokens / Minute",
  "limites.tpd": "Tokens / Tag",
  "limites.illimite": "unbegrenzt",
  "limites.nonPubliees": "Dieser Endpunkt gibt keine Kontolimits an.",
  "limites.indisponiblesHttp": "Limits nicht verfügbar (HTTP {statut}).",
  "limites.aucune": "Für dieses Konto ist kein Limit angegeben.",
  "limites.plafondsModele": "Limits dieses Modells",
  "limites.plusBas": "Niedrigstes Kontolimit, Modell nicht zugeordnet",
  "limites.usage": "Heutige Nutzung dieses Modells",
  "limites.indisponibles": "Limits nicht verfügbar: {detail}",
});
