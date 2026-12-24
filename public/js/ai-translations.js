// Translations for AI mode, the sparkles next to the answer.
//
// (The answers themselves, like "NO" and "YES", are in christmas.js.)
//
// Corrections and new languages are very welcome! Edit this file and send a
// pull request, or open an issue: https://github.com/isitchristmas/web/issues
//
// To add a language, copy a block and change:
//
//   the key     The language's code, like "fr". Add a region if you need to
//               tell two versions apart, like "pt-BR".
//   countries   Which countries see it, using the codes in christmas.js. Each
//               country goes in one language only. Any country that isn't
//               listed gets English.
//   thinking    Shown while it's thinking. Try to match what chatbots say in
//               your language.
//   thought     Shown when it's done. {seconds} is a whole number from 10 to 15,
//               so there's no need to worry about other plurals.
//   tokens      The fake usage counter. {count} is a number like 950 or 183.4k,
//               and gets your country's decimal separator automatically.
//   legacy      A link back to the old version of the site.
//   rtl         Only for languages written right to left: set it to true.
//
// Anything left out falls back to English. To see your work, run the site and
// visit http://localhost:2000/?country=FR with your country's code.

var AITranslations = {

  // English: the fallback for every country not listed below
  "en": {
    countries: [],
    thinking: "Thinking...",
    thought: "Thought for {seconds} seconds",
    tokens: "{count} tokens",
    legacy: "switch back to legacy mode"
  },

  // Bulgarian
  "bg": {
    countries: ["BG"],
    thinking: "Мисля...",
    thought: "Мислих {seconds} секунди",
    tokens: "{count} токена",
    legacy: "обратно към старата версия"
  },

  // Czech
  "cs": {
    countries: ["CZ"],
    thinking: "Přemýšlím...",
    thought: "Přemýšlení trvalo {seconds} sekund",
    tokens: "{count} tokenů",
    legacy: "zpět na starou verzi"
  },

  // Danish
  "da": {
    countries: ["DK"],
    thinking: "Tænker...",
    thought: "Tænkte i {seconds} sekunder",
    tokens: "{count} tokens",
    legacy: "tilbage til den gamle version"
  },

  // German
  "de": {
    countries: ["DE", "AT", "CH"],
    thinking: "Denkt nach...",
    thought: "{seconds} Sekunden nachgedacht",
    tokens: "{count} Tokens",
    legacy: "zurück zur alten Version"
  },

  // Greek
  "el": {
    countries: ["GR", "CY"],
    thinking: "Σκέφτομαι...",
    thought: "Σκέφτηκα για {seconds} δευτερόλεπτα",
    tokens: "{count} tokens",
    legacy: "επιστροφή στην παλιά έκδοση"
  },

  // Spanish
  "es": {
    countries: ["ES", "AR", "BO", "CL", "CO", "CR", "DO", "EC", "GT", "MX", "NI", "PA", "PE", "PR", "SV", "UY", "VE"],
    thinking: "Pensando...",
    thought: "Pensó durante {seconds} segundos",
    tokens: "{count} tokens",
    legacy: "volver a la versión antigua"
  },

  // Finnish
  "fi": {
    countries: ["FI"],
    thinking: "Miettii...",
    thought: "Mietti {seconds} sekuntia",
    tokens: "{count} tokenia",
    legacy: "takaisin vanhaan versioon"
  },

  // French
  "fr": {
    countries: ["FR"],
    thinking: "Réflexion en cours...",
    thought: "Réflexion pendant {seconds} secondes",
    tokens: "{count} tokens",
    legacy: "revenir à l'ancienne version"
  },

  // Hebrew
  "he": {
    countries: ["IL"],
    rtl: true,
    thinking: "חושב...",
    thought: "חשב במשך {seconds} שניות",
    tokens: "{count} טוקנים",
    legacy: "חזרה לגרסה הישנה"
  },

  // Hindi
  "hi": {
    countries: ["IN"],
    thinking: "सोच रहा है...",
    thought: "{seconds} सेकंड तक सोचा",
    tokens: "{count} टोकन",
    legacy: "पुराने संस्करण पर वापस जाएँ"
  },

  // Croatian
  "hr": {
    countries: ["HR"],
    thinking: "Razmišljam...",
    thought: "Razmišljanje je trajalo {seconds} sekundi",
    tokens: "{count} tokena",
    legacy: "povratak na staru verziju"
  },

  // Hungarian
  "hu": {
    countries: ["HU"],
    thinking: "Gondolkodik...",
    thought: "{seconds} másodpercig gondolkodott",
    tokens: "{count} token",
    legacy: "vissza a régi verzióhoz"
  },

  // Italian
  "it": {
    countries: ["IT"],
    thinking: "Sto pensando...",
    thought: "Ho pensato per {seconds} secondi",
    tokens: "{count} token",
    legacy: "torna alla vecchia versione"
  },

  // Japanese
  "ja": {
    countries: ["JP"],
    thinking: "考え中...",
    thought: "{seconds}秒間考えました",
    tokens: "{count}トークン",
    legacy: "旧バージョンに戻る"
  },

  // Korean
  "ko": {
    countries: ["KR"],
    thinking: "생각 중...",
    thought: "{seconds}초 동안 생각함",
    tokens: "{count} 토큰",
    legacy: "구버전으로 돌아가기"
  },

  // Malay
  "ms": {
    countries: ["MY", "SG"],
    thinking: "Sedang berfikir...",
    thought: "Berfikir selama {seconds} saat",
    tokens: "{count} token",
    legacy: "kembali ke versi lama"
  },

  // Norwegian
  "nb": {
    countries: ["NO"],
    thinking: "Tenker...",
    thought: "Tenkte i {seconds} sekunder",
    tokens: "{count} tokens",
    legacy: "tilbake til den gamle versjonen"
  },

  // Dutch
  "nl": {
    countries: ["NL", "BE"],
    thinking: "Aan het nadenken...",
    thought: "{seconds} seconden nagedacht",
    tokens: "{count} tokens",
    legacy: "terug naar de oude versie"
  },

  // Polish
  "pl": {
    countries: ["PL"],
    thinking: "Myślę...",
    thought: "Myślenie trwało {seconds} sekund",
    tokens: "{count} tokenów",
    legacy: "wróć do starej wersji"
  },

  // Portuguese (Portugal)
  "pt": {
    countries: ["PT"],
    thinking: "A pensar...",
    thought: "Pensou durante {seconds} segundos",
    tokens: "{count} tokens",
    legacy: "voltar à versão antiga"
  },

  // Portuguese (Brazil)
  "pt-BR": {
    countries: ["BR"],
    thinking: "Pensando...",
    thought: "Pensou por {seconds} segundos",
    tokens: "{count} tokens",
    legacy: "voltar para a versão antiga"
  },

  // Romanian
  "ro": {
    countries: ["RO"],
    thinking: "Mă gândesc...",
    thought: "M-am gândit timp de {seconds} secunde",
    tokens: "{count} tokeni",
    legacy: "înapoi la versiunea veche"
  },

  // Russian
  "ru": {
    countries: ["RU"],
    thinking: "Думаю...",
    thought: "Размышление заняло {seconds} секунд",
    tokens: "{count} токенов",
    legacy: "вернуться к старой версии"
  },

  // Slovak
  "sk": {
    countries: ["SK"],
    thinking: "Premýšľam...",
    thought: "Premýšľanie trvalo {seconds} sekúnd",
    tokens: "{count} tokenov",
    legacy: "späť na starú verziu"
  },

  // Swedish
  "sv": {
    countries: ["SE", "AX"],
    thinking: "Tänker...",
    thought: "Tänkte i {seconds} sekunder",
    tokens: "{count} tokens",
    legacy: "tillbaka till den gamla versionen"
  },

  // Thai
  "th": {
    countries: ["TH"],
    thinking: "กำลังคิด...",
    thought: "คิดเป็นเวลา {seconds} วินาที",
    tokens: "{count} โทเค็น",
    legacy: "กลับไปใช้เวอร์ชันเก่า"
  },

  // Turkish
  "tr": {
    countries: ["TR"],
    thinking: "Düşünüyor...",
    thought: "{seconds} saniye düşündü",
    tokens: "{count} token",
    legacy: "eski sürüme dön"
  },

  // Ukrainian
  "uk": {
    countries: ["UA"],
    thinking: "Думаю...",
    thought: "Міркування тривало {seconds} секунд",
    tokens: "{count} токенів",
    legacy: "повернутися до старої версії"
  },

  // Vietnamese
  "vi": {
    countries: ["VN"],
    thinking: "Đang suy nghĩ...",
    thought: "Đã suy nghĩ trong {seconds} giây",
    tokens: "{count} token",
    legacy: "quay lại phiên bản cũ"
  },

  // Chinese (Simplified)
  "zh-Hans": {
    countries: ["CN"],
    thinking: "思考中...",
    thought: "已思考 {seconds} 秒",
    tokens: "{count} tokens",
    legacy: "返回旧版"
  },

  // Chinese (Traditional)
  "zh-Hant": {
    countries: ["TW", "HK", "MO"],
    thinking: "思考中...",
    thought: "已思考 {seconds} 秒",
    tokens: "{count} tokens",
    legacy: "返回舊版"
  }

};


// use this client-side and server-side

if (typeof(window) !== "undefined")
  window.AITranslations = AITranslations;

if (typeof(module) !== "undefined" && module.exports)
  module.exports = AITranslations;
