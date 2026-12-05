/*
 * aide-i18n.js - Charge le socle des textes et le français, pour les
 * suites qui exécutent du code de production.
 *
 * Auteur : O. Booklage
 * Date : décembre 2026
 * Licence : MIT
 */

"use strict";

const path = require("path");

const UTIL = path.join(__dirname, "..", "sources-commun", "util");
require(path.join(UTIL, "i18n.js"));
require(path.join(UTIL, "i18n", "fr.js"));
