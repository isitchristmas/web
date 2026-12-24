// Hands out pre-written "AI" answers, one at a time. No AI is involved.
//
// The answers live in data/ai-answers.js, which is gitignored and fetched from
// S3 at build time (see data/README.md). Nothing here may stop the site from
// starting: without a usable file, ai() just doesn't work.

var FILE = require('path').join(__dirname, 'data', 'ai-answers.js');

// strip the indentation that comes from writing answers inside an array
var clean = function(answers) {
  if (!Array.isArray(answers)) return [];

  return answers.filter(function(answer) {
    return typeof answer == "string" && answer.trim();
  }).map(function(answer) {
    return answer.trim().replace(/^[ \t]+/gm, "");
  });
};

var load = function() {
  try {
    delete require.cache[FILE];
    var answers = require(FILE);
    return {yes: clean(answers.yes), no: clean(answers.no)};
  } catch (e) {
    console.error("[ai] couldn't load data/ai-answers.js: " + e.message);
    return {yes: [], no: []};
  }
};

module.exports = function(app) {
  var answers = load();

  // christmas: "true" if it's Christmas for the visitor, going by their clock
  // last: the id of the last answer they saw, to avoid an immediate repeat
  return function(req, res) {
    if (app.get('env') != "production") answers = load();

    var list = answers[req.query.christmas === "true" ? "yes" : "no"];
    res.set("Cache-Control", "no-store");
    if (!list.length) return res.status(404).json({error: "No answers."});

    var ids = Object.keys(list).map(Number);
    if (ids.length > 1)
      ids = ids.filter(function(id) {return String(id) !== req.query.last});

    var id = ids[Math.floor(Math.random() * ids.length)];
    res.json({id: id, answer: list[id]});
  };
};
