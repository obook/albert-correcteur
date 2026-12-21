/*
 * browser-shim.js - Pont minimal browser.* -> chrome.* pour Chromium.
 *
 * Le code commun et les content scripts utilisent partout l'API "browser.*"
 * (standard WebExtensions, à base de promesses), que Chromium n'expose pas sous
 * ce nom. Plutôt que d'embarquer une bibliothèque tierce (webextension-polyfill),
 * on se contente d'aliaser "browser" sur "chrome" : sous Manifest V3, toutes les
 * API employées par l'extension (storage.local.get/set, runtime.sendMessage,
 * tabs.sendMessage, runtime.getURL, les addListener et contextMenus.create)
 * renvoient déjà nativement des promesses. Aucune dépendance externe n'est donc
 * nécessaire.
 *
 * Ce fichier doit être chargé en premier dans le service worker, les content
 * scripts et la popup. Celle-ci est commune aux trois cibles : sous Firefox et
 * Thunderbird, "browser" existe déjà et l'alias ne change rien.
 */

globalThis.browser = globalThis.browser || chrome;
