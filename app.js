
// allow port to be passed in via command line, e.g. -p 3000.
// this was optimist, whose unmaintained minimist dependency carries a
// prototype pollution advisory, for a job that's a few lines inline.
var portArgument = function() {
  var argv = process.argv;

  for (var i = 2; i < argv.length; i++) {
    if (argv[i] == "-p" || argv[i] == "--port") return argv[i + 1];

    var match = /^--port=(.+)$/.exec(argv[i]);
    if (match) return match[1];
  }

  return null;
};

var index = function(req, res) {
  var country = findCountry(req);

  res.render('index', {
    answer: Christmas.answer(country),
    country: country,

    config: config,
    env: app.get('env')
  });
};

var rss = function(req, res) {
  res.set({'Content-Type': 'application/rss+xml'});

  res.render('rss.xml', {
    country: findCountry(req),
    Christmas: Christmas,
    dateFormat: dateFormat,

    config: config,
    env: app.get('env')
  });
};


/** helpers **/

// must have downloaded a country-level geoip dat file ahead of time.
// geoip-lite resolves its data directory from this global, which has to be set
// before the module is required. data/ is filled by scripts/fetch-geoip.js.
global.geodatadir = require('path').join(__dirname, 'data');
var geoip = require('geoip-lite');

var findCountry = function(req) {
  if (req.query.country) return req.query.country;

  // X-Forwarded-For is a list once there's more than one proxy in front of
  // us, and geoip-lite returns null for the whole comma-joined string. With
  // trust proxy on, req.ip is the leftmost entry -- the actual client.
  var ip = req.query.ip || req.ip || req.socket.remoteAddress || "";

  // geoip-lite doesn't recognize IPv4-mapped IPv6 addresses.
  ip = ip.replace(/^::ffff:/, "");

  // debug: French IP
  // ip = "193.51.208.14";
  // debug: US IP
  // ip = "207.97.227.239";
  // console.log("Looking up IP [" + ip + "]");

  var data = geoip.lookup(ip);
  var country = data ? data.country : null;

  // console.log("Found country [" + country + "]");
  return country;
};


/** configuration **/

var express = require('express'),
    http = require('http'),
    dateFormat = require('dateformat').default, // an ES module
    Christmas = require("./public/js/christmas"); // re-use christmas.js

var app = express(),
    config = require('./config');

// nginx did this before the move to a PaaS: send www to the bare domain,
// send http to https, and set HSTS. There is no nginx in front anymore.
// CANONICAL_HOST is left unset for a herokuapp.com deploy, where there's no
// host to redirect to yet.
var canonicalHost = process.env.CANONICAL_HOST;

var canonical = function(req, res, next) {
  // http is the whole point locally, so only enforce this in production
  if (app.get('env') != "production") return next();

  // Heroku terminates TLS at its router and forwards the original scheme
  var secure = (req.header("X-Forwarded-Proto") || req.protocol) == "https";

  if (secure)
    res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");

  if (!secure || (canonicalHost && req.hostname != canonicalHost))
    return res.redirect(301, "https://" + (canonicalHost || req.hostname) + req.originalUrl);

  next();
};

app.enable('trust proxy')
  .use(canonical)
  .set('view engine', 'html')
  .engine('.xml', require('ejs').__express)
  .engine('.html', require('ejs').__express)
  .use(require('serve-favicon')(__dirname + '/public/favicon.ico'))
  .use(express.static(__dirname + '/public'))
  .use(express.json())
  .use(function(req,res,next){
    res.locals.req = req;
    next();
  })
  .set('port', parseInt(process.env.PORT || portArgument() || config.port, 10));

// small app
app.get('/', index);
app.get('/rss.xml', rss);

// mount the api
app.use('/api', require('./api')(app, config, findCountry));

// mount the MCP server
app.all('/mcp', require('./mcp'));

// error handlers have to come after everything else
if (app.get('env') == "development")
  app.use(require('errorhandler')());
else
  app.use(function(err, req, res, next) {
    if (res.headersSent) return next(err);

    // only log our own mistakes. a bad request's error can quote what was sent
    var status = err.status || 500;
    if (status >= 500) console.error(err.stack || err);

    res.status(status).type('text').send(http.STATUS_CODES[status]);
  });

app.listen(app.get('port'), function() {
  console.log("Express %s server listening on port %s", app.get('env'), app.get('port'));
});