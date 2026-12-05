/*
 * fr.js - Textes de l'interface en français.
 *
 * Les quatre dictionnaires ont les mêmes clés et les mêmes
 * {paramètres} : tests/test-i18n.js le vérifie.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

Object.assign(globalThis.AlbertI18n.textes.fr, {
  "langue.auto": "Automatique",
  "langue.fr": "Français",
  "langue.en": "Anglais",
  "langue.es": "Espagnol",
  "langue.de": "Allemand",
  "popup.titrePage": "Albert Correcteur - Configuration",
  "popup.urlApi": "URL de l'API",
  "popup.cleApi": "Clé de l'API",
  "popup.modele": "Modèle",
  "popup.modeleVide": "- Entrez la clé API puis rechargez -",
  "popup.recharger": "Recharger les modèles",
  "popup.enregistrer": "Enregistrer",
  "popup.limites": "Limites du compte",
  "popup.parametres": "Paramètres",
  "popup.obtenirCle": "Obtenir une clé API",
  "popup.codeSource": "Code source",
  "popup.auteur": "Développé par Olivier Booklage - ",
  "popup.soutenir": "☕ Soutenir le développement",
  "popup.qrcode": "QR code PayPal pour soutenir Albert Correcteur",
  "popup.don": "Albert Correcteur est un logiciel libre et gratuit. Si l'extension vous est utile, vous pouvez scanner le QR code avec votre téléphone pour faire un don via PayPal.",
  "popup.aucunModele": "Aucun modèle sélectionné.",
  "popup.enregistre": "Configuration enregistrée.",
  "reglages.titrePage": "Albert Correcteur - Paramètres",
  "reglages.retour": "Retour",
  "reglages.theme": "Thème de la popup de correction",
  "reglages.sombre": "Sombre",
  "reglages.clair": "Clair",
  "reglages.langueInterface": "Langue de l'interface",
  "reglages.langueCorrection": "Langue de correction par défaut",
  "reglages.langueCorrectionAide": "En automatique, la langue est devinée sur le texte. Modifiable au cas par cas depuis la popup de correction.",
  "reglages.dictionnaire": "Dictionnaire personnel",
  "reglages.dictionnaireAide": "Mots ignorés par le correcteur.",
  "reglages.aucunMot": "Aucun mot ignoré.",
  "reglages.themeEnregistre": "Thème enregistré.",
  "reglages.langueEnregistree": "Langue enregistrée.",
  "reglages.retirer": "Retirer du dictionnaire",
  "reglages.retire": "\"{mot}\" retiré du dictionnaire.",
  "modele.large": "Complexe (120B), lent, environ 30 s",
  "modele.medium": "Modéré (24B), environ 6 s",
  "modele.small": "Simple (8B), rapide, environ 2 s",
  "modele.code": "Spécialisé code (30B)",
  "modele.recommande": "(recommandé)",
  "modele.chargement": "Chargement...",
  "modele.erreurApi": "Erreur API ({statut})",
  "modele.erreurChargement": "Erreur de chargement",
  "modele.disponibles.one": "{n} modèle disponible",
  "modele.disponibles.other": "{n} modèles disponibles",
  "modele.aucunUtilisable": "Aucun modèle utilisable ({n} renvoyés par l'API).",
  "modele.aucunDisponible": "Aucun modèle disponible",
  "modele.erreurReseauDetail": "Erreur réseau : {detail}",
  "modele.erreurReseau": "Erreur réseau",
  "limites.rpm": "Requêtes / minute",
  "limites.rpd": "Requêtes / jour",
  "limites.tpm": "Tokens / minute",
  "limites.tpd": "Tokens / jour",
  "limites.illimite": "illimité",
  "limites.nonPubliees": "Cet endpoint ne publie pas les limites du compte.",
  "limites.indisponiblesHttp": "Limites indisponibles (HTTP {statut}).",
  "limites.aucune": "Aucune limite déclarée pour ce compte.",
  "limites.plafondsModele": "Plafonds de ce modèle",
  "limites.plusBas": "Plus bas plafond du compte, modèle non rattaché",
  "limites.usage": "Usage du jour pour ce modèle",
  "limites.indisponibles": "Limites indisponibles : {detail}",
});
