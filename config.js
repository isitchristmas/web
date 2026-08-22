// Configuration, read from the environment.
//
// This used to be a gitignored config.js copied by hand from
// config.js.example. A PaaS has no opportunity to do that -- there's no step
// between "git push" and "boot" in which to place a file -- so everything now
// comes from environment variables instead.
//
// Development defaults are chosen so that `npm start` works with none of them
// set. Production defaults are quieter, and the values that would be wrong to
// guess at are required outright.

var env = process.env.NODE_ENV || 'development';
var production = (env === 'production');

// Accepts true/1/yes/on in any case. An unset or empty var takes the fallback,
// so that setting a var to "" on Heroku doesn't silently read as false.
var bool = function(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return ['true', '1', 'yes', 'on'].indexOf(String(value).toLowerCase()) !== -1;
};

var list = function(value) {
  if (!value) return null;

  var items = value.split(',').map(function(item) {
    return item.trim();
  }).filter(Boolean);

  return items.length ? items : null;
};

// The socket servers the front end connects to. index.html picks one at
// random, so an empty list would render "undefined/christmas" as the socket
// URL -- a silent breakage that's much easier to catch at boot than in the
// browser.
var streaming = list(process.env.STREAMING_URLS);

if (!streaming) {
  if (production)
    throw new Error("STREAMING_URLS is not set. Set it to a comma-separated list of socket server URLs, e.g. https://sockets.example.com");

  streaming = ["https://iic-sockets-50b9759044c4.herokuapp.com"];
}

module.exports = {
  // Heroku assigns PORT. -p on the command line still wins for local use.
  port: parseInt(process.env.PORT, 10) || 2000,

  visible: bool(process.env.VISIBLE, !production),

  streaming: streaming,

  log: {
    join: bool(process.env.LOG_JOIN, !production),
    info: bool(process.env.LOG_INFO, !production),
    debug: bool(process.env.LOG_DEBUG, false)
  },

  // If unset, api.js leaves the IFTTT endpoints unauthenticated.
  ifttt: process.env.IFTTT_KEY || "",
  ifttt_debug: bool(process.env.IFTTT_DEBUG, !production)
};
