/*
 * regles-locales.js - Détection locale des fautes mécaniques.
 *
 * Ce module identifie côté navigateur quelques patterns de fautes
 * ultra-fréquentes en français, sans aller solliciter l'API. Les
 * corrections produites sont ensuite fusionnées avec celles renvoyées
 * par le modèle, ce qui donne un filet de sécurité utile quand on
 * bascule sur un modèle plus petit (Mistral-Small, Ministral) qui rate
 * parfois ces fautes pourtant évidentes.
 *
 * Principe :
 *   - Une règle décrit un mot fautif et son contexte minimal (via
 *     lookahead non capturant). Le pattern doit donc matcher uniquement
 *     le mot erroné, pas le mot suivant.
 *   - findLocalCorrections(text) renvoie un tableau de corrections au
 *     même format que la réponse de l'API.
 *   - mergeCorrections(api, local) supprime les doublons par
 *     chevauchement d'offset, en gardant la version API quand les deux
 *     pointent vers la même position (l'API peut avoir un message plus
 *     contextualisé).
 *
 * Choix conservateur : on n'embarque que des patterns sans ambiguïté
 * contextuelle, pour ne jamais produire de faux positif. Les
 * homophones (a/à, et/est, ou/où, son/sont, on/ont, ce/se) nécessitent
 * une analyse contextuelle plus fine et restent à la charge du modèle,
 * sauf "A quel", "A demain" et "A bientôt" en début de phrase.
 *
 * Auteur : O. Booklage
 * Date : mai 2026
 * Licence : MIT
 */

"use strict";

const DETERMINANTS_PLURIELS = "les|mes|tes|ses|nos|vos|leurs|ces";

/* Limites de mot : \b s'arrête aux lettres accentuées et trouvait "sa"
   dans "Thérésa". */
const DEBUT_MOT = "(?<![\\p{L}\\p{N}_])";
const FIN_MOT = "(?![\\p{L}\\p{N}_])";

/* "tout" est correct après ces mots ("avant tout les élèves"), et devant
   "les" pronom ("tout les oppose"). */
const TOUT_INVARIABLE = `(?<!${DEBUT_MOT}(?:avant|après|malgré|par-dessus|du)\\s+)`;
const VERBES_APRES_TOUT_LES = "oppose|sépare|rapproche|intéresse";

/*
 * Verbes après lesquels "sa" est une erreur pour "ça" (le possessif "sa"
 * attend un nom, pas un verbe conjugué). Les verbes qui sont aussi des
 * noms féminins sont exclus : "sa marche", "sa donne", "sa tombe".
 */
const VERBES_APRES_CA = "va|vient|fait|ira|fera|reste|tient";

/* Mots sans pluriel qui peuvent suivre "tout les". */
const INVARIABLES = new Set(("quatre cinq sept huit neuf onze douze treize quatorze "
  + "quinze seize vingt trente quarante cinquante soixante cent mille "
  + "trop peu bien " + VERBES_APRES_TOUT_LES.replaceAll("|", " ")).split(" "));

/*
 * Catalogue des règles. Chaque entrée :
 *   - pattern  : RegExp avec flag g, matchant uniquement le mot fautif.
 *                Le contexte est validé via lookahead non capturant.
 *   - length   : longueur du mot fautif (sert au champ "length" rendu).
 *   - suggestions / message / type : conformes au format API.
 */
const REGLES_LOCALES = [
  {
    pattern: new RegExp(
      `${TOUT_INVARIABLE}${DEBUT_MOT}tout(?=\\s+(?:${DETERMINANTS_PLURIELS})${FIN_MOT}`
        + `(?!\\s+(?:${VERBES_APRES_TOUT_LES})${FIN_MOT}))`,
      "giu"
    ),
    length: 4,
    suggestions: ["tous"],
    message: "Devant un déterminant pluriel, il faut 'tous'.",
    type: "grammar",
  },
  {
    pattern: new RegExp(
      `${DEBUT_MOT}toute(?=\\s+(?:${DETERMINANTS_PLURIELS})${FIN_MOT})`,
      "giu"
    ),
    length: 5,
    suggestions: ["toutes"],
    message: "Devant un déterminant pluriel, il faut 'toutes'.",
    type: "grammar",
  },
  {
    /* Sans flag i : "la SA fait appel" parle d'une société. */
    pattern: new RegExp(
      `${DEBUT_MOT}[Ss]a(?=\\s+(?:${VERBES_APRES_CA})${FIN_MOT})`,
      "gu"
    ),
    length: 2,
    suggestions: ["ça"],
    message: "Devant un verbe, c'est 'ça' (pronom démonstratif), pas le possessif 'sa'.",
    type: "grammar",
  },
  {
    /* Sans flag i : "Il a quel âge ?" est correct. Début de phrase exigé :
       "le plan A demain" l'est aussi. */
    pattern: /(?<=(?:^|[.!?:"(])\s*)A(?=\s+(?:quels?|quelles?|demain|bientôt)(?![\wà-ÿ]))/gm,
    length: 1,
    suggestions: ["À"],
    message: "Il faut la préposition 'À' : les majuscules gardent leur accent.",
    type: "spelling",
  },
];

/*
 * Listes d'exceptions aux règles de pluralisation française.
 * Source : Grevisse, règles standard.
 */
const EXCEPTIONS_AU_AUX = new Set(["landau", "sarrau"]);
/* « lieu » suit la règle générale et fait « lieux ». Seul le poisson du
   même nom fait « lieus », un sens trop rare pour justifier de traiter
   le mot en exception. */
const EXCEPTIONS_EU_EUX = new Set(["bleu", "pneu", "émeu"]);
const EXCEPTIONS_AL_ALS = new Set([
  "bal", "carnaval", "chacal", "festival",
  "récital", "régal", "cérémonial",
]);

/**
 * Renvoie le pluriel d'un nom commun français selon les règles
 * orthographiques standard, ou null si le mot est déjà au pluriel ou
 * s'il sort du champ couvert (mot mixte avec apostrophe, etc.).
 *
 * @param {string} word - Forme au singulier supposée.
 * @returns {string|null}
 */
function pluralForm(word) {
  if (!word || !/^[a-zàâçéèêëîïôûùüÿœæ]+$/i.test(word)) return null;
  /* Mots se terminant par s, x, z : déjà au pluriel, invariables. */
  if (/[sxz]$/i.test(word)) return null;
  const lower = word.toLowerCase();
  /* -eau, -au -> +x (sauf exceptions au/aux). */
  if (/eau$/i.test(word)) return word + "x";
  if (/au$/i.test(word) && !EXCEPTIONS_AU_AUX.has(lower)) return word + "x";
  /* -eu -> +x (sauf bleu, pneu, émeu). */
  if (/[eœ]u$/i.test(word) &&!EXCEPTIONS_EU_EUX.has(lower)) return word + "x";
  /* -al -> -aux (sauf bal, carnaval, chacal, festival, récital, régal). */
  if (/al$/i.test(word) && !EXCEPTIONS_AL_ALS.has(lower)) {
    return word.slice(0, -2) + "aux";
  }
  /* Cas général. */
  return word + "s";
}

/**
 * Détecte les noms à pluraliser dans le pattern "tout/toute + dét.
 * pluriel + nom singulier". Émet une correction sur le nom.
 *
 * Le déterminant "tout/toute" lui-même est déjà signalé par les règles
 * REGLES_LOCALES classiques ; ce module se concentre uniquement sur le
 * mot suivant.
 *
 * La RegExp est instanciée localement à chaque appel : un pattern avec
 * flag /g partagé au niveau module conserve un lastIndex global qui
 * peut interférer avec d'autres appels concurrents.
 *
 * @param {string} text
 * @returns {Array}
 */
function findNounsAfterToutLes(text) {
  /* Un mot composé est laissé au modèle : "porte-documents" n'accorde pas
     "porte". */
  const pattern = new RegExp(
    `${DEBUT_MOT}toute?\\s+(?:${DETERMINANTS_PLURIELS})\\s+(\\p{L}+)(?![\\p{L}'\\u2019-])`,
    "giu"
  );
  const corrections = [];
  let m;
  while ((m = pattern.exec(text)) !== null) {
    const noun = m[1];
    if (INVARIABLES.has(noun.toLowerCase())) continue;
    const plural = pluralForm(noun);
    if (!plural || plural === noun) continue;
    /* Offset du nom = fin du match - longueur du nom. */
    const nounOffset = m.index + m[0].length - noun.length;
    corrections.push({
      word: noun,
      offset: nounOffset,
      length: noun.length,
      message: "Le nom doit être au pluriel après un déterminant pluriel.",
      suggestions: [plural],
      type: "grammar",
    });
  }
  return corrections;
}

/**
 * Cherche dans le texte les fautes mécaniques connues localement.
 *
 * @param {string} text - Texte saisi par l'utilisateur.
 * @returns {Array<{word: string, offset: number, length: number,
 *                  message: string, suggestions: string[], type: string}>}
 */
function findLocalCorrections(text) {
  if (!text) return [];
  const corrections = [];
  for (const rule of REGLES_LOCALES) {
    rule.pattern.lastIndex = 0;
    let m;
    while ((m = rule.pattern.exec(text)) !== null) {
      const majuscule = /^\p{Lu}/u.test(m[0]);
      corrections.push({
        word: m[0],
        offset: m.index,
        length: rule.length,
        message: rule.message,
        suggestions: rule.suggestions.map((s) =>
          majuscule ? s.charAt(0).toUpperCase() + s.slice(1) : s),
        type: rule.type,
      });
    }
  }
  corrections.push(...findNounsAfterToutLes(text));
  return corrections;
}

/**
 * Fusionne corrections API et corrections locales en supprimant les
 * doublons par chevauchement d'offset.
 *
 * Stratégie : on garde toutes les corrections API. Pour chaque
 * correction locale, on l'ajoute si aucune correction API ne couvre
 * sa plage [offset, offset + length[.
 *
 * @param {Array} apiCorrections   - Corrections renvoyées par le modèle.
 * @param {Array} localCorrections - Corrections produites localement.
 * @returns {Array}
 */
function mergeCorrections(apiCorrections, localCorrections) {
  const apiList = Array.isArray(apiCorrections) ? apiCorrections : [];
  const localList = Array.isArray(localCorrections) ? localCorrections : [];
  if (localList.length === 0) return apiList;

  const overlapping = (a, b) => {
    const aStart = a.offset;
    const aEnd = a.offset + (a.length || 0);
    const bStart = b.offset;
    const bEnd = b.offset + (b.length || 0);
    return aStart < bEnd && bStart < aEnd;
  };

  const result = apiList.slice();
  for (const local of localList) {
    const collides = apiList.some((api) => overlapping(api, local));
    /* Marquée : son explication est en français quelle que soit la langue
       du texte, et la popup doit le déclarer. */
    if (!collides) result.push({ ...local, local: true });
  }
  result.sort((a, b) => a.offset - b.offset);
  return result;
}
