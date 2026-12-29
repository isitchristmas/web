#!/usr/bin/env node

// Builds the geoip-lite .dat files from a Maxmind GeoIP2 Country CSV zip.
//
//   node scripts/build-geoip.js ~/Downloads/GeoIP2-Country-CSV_20261224.zip
//
// This replaces the process described in older versions of data/README.md,
// which required symlinking data/ over node_modules/geoip-lite/data, editing
// that package's updatedb.js by hand, and serving the zip over a local HTTP
// server so the script could "download" it. All of those edits lived inside
// node_modules, where any npm install would silently wipe them.
//
// Only the two country files are built. app.js only ever reads .country, so
// the city data (~160MB) is dead weight -- and, contrary to the old README,
// the country conversion has no dependency on it.

var fs = require('fs');
var os = require('os');
var path = require('path');
var readline = require('readline');
var createRequire = require('module').createRequire;

var DATA_DIR = path.join(__dirname, '..', 'data');

// Resolve the parsing libraries through geoip-lite's own module resolution
// rather than declaring our own copies, so that we compute ranges with the same
// version its own updatedb does, and the .dat files match what its reader
// expects.
var geoipRequire;
try {
  geoipRequire = createRequire(require.resolve('geoip-lite'));
} catch (e) {
  console.error('[build-geoip] cannot find geoip-lite; run npm install first');
  process.exit(1);
}

var yauzl = geoipRequire('yauzl');
var ipAddress = geoipRequire('ip-address');
var Address4 = ipAddress.Address4;
var Address6 = ipAddress.Address6;
var utils = require('geoip-lite/lib/utils');

// Maxmind names these consistently across the paid (GeoIP2) and free
// (GeoLite2) bundles, so match on the suffix and accept either prefix.
var WANTED = {
  locations: /Country-Locations-en\.csv$/,
  v4: /Country-Blocks-IPv4\.csv$/,
  v6: /Country-Blocks-IPv6\.csv$/
};

// RFC4180-ish: handles quoted fields containing commas (country_name does)
// and doubled quotes inside them.
var parseCsvLine = function(line) {
  var fields = [];
  var field = '';
  var quoted = false;

  for (var i = 0; i < line.length; i++) {
    var c = line[i];

    if (quoted) {
      if (c === '"') {
        if (line[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += c;
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      fields.push(field);
      field = '';
    } else field += c;
  }

  fields.push(field);
  return fields;
};

var eachLine = function(file, onLine) {
  return new Promise(function(resolve, reject) {
    var first = true;
    var reader = readline.createInterface({
      input: fs.createReadStream(file),
      crlfDelay: Infinity
    });

    reader.on('line', function(line) {
      if (first) { first = false; return; } // header
      if (line) onLine(line);
    });
    reader.on('close', resolve);
    reader.on('error', reject);
  });
};

var unzip = function(zipPath, destDir) {
  return new Promise(function(resolve, reject) {
    var extracted = {};

    yauzl.open(zipPath, {autoClose: true, lazyEntries: true}, function(err, zipfile) {
      if (err) return reject(err);

      zipfile.readEntry();
      zipfile.on('entry', function(entry) {
        var name = entry.fileName.split('/').pop();
        var wanted = Object.keys(WANTED).filter(function(k) {
          return WANTED[k].test(name);
        })[0];

        if (!wanted) return zipfile.readEntry();

        zipfile.openReadStream(entry, function(err, readStream) {
          if (err) return reject(err);

          var out = path.join(destDir, name);
          extracted[wanted] = out;
          var writeStream = fs.createWriteStream(out);

          writeStream.on('close', function() { zipfile.readEntry(); });
          readStream.pipe(writeStream);
        });
      });
      zipfile.on('error', reject);
      zipfile.once('end', function() { resolve(extracted); });
    });
  });
};

// geoname_id -> ISO country code, from the Locations CSV.
var readLookup = async function(file) {
  var lookup = {};
  var count = 0;

  await eachLine(file, function(line) {
    var fields = parseCsvLine(line);
    if (fields.length < 6) return;
    if (fields[4]) { lookup[fields[0]] = fields[4]; count++; }
  });

  console.log('[build-geoip] mapped ' + count + ' geoname ids to country codes');
  return lookup;
};

// Record layout expected by geoip-lite's reader: start IP, end IP, then a
// 2-byte country code at the end. 10 bytes for v4, 34 for v6. Rows stay in
// CSV order, which Maxmind ships sorted -- the reader binary-searches it.
var writeDat = async function(src, dest, lookup, v6) {
  var size = v6 ? 34 : 10;
  var fd = fs.openSync(dest, 'w');
  var pending = [];
  var written = 0;
  var skipped = 0;

  var flush = function() {
    if (!pending.length) return;
    var chunk = Buffer.concat(pending);
    fs.writeSync(fd, chunk, 0, chunk.length, null);
    pending = [];
  };

  await eachLine(src, function(line) {
    var fields = parseCsvLine(line);
    if (fields.length < 6) return;

    var cc = lookup[fields[1]];
    if (!cc) { skipped++; return; } // no geoname_id, same as upstream

    var b = Buffer.alloc(size);
    var range;
    var i;

    if (v6) {
      range = new Address6(fields[0]);
      var sip = utils.aton6(range.startAddress().correctForm());
      var eip = utils.aton6(range.endAddress().correctForm());

      for (i = 0; i < sip.length; i++) b.writeUInt32BE(sip[i], i * 4);
      for (i = 0; i < eip.length; i++) b.writeUInt32BE(eip[i], 16 + (i * 4));
    } else {
      range = new Address4(fields[0]);
      b.writeUInt32BE(Number(range.startAddress().bigInt()), 0);
      b.writeUInt32BE(Number(range.endAddress().bigInt()), 4);
    }

    b.write(cc, size - 2);

    pending.push(b);
    written++;
    if (pending.length >= 4096) flush();
  });

  flush();
  fs.closeSync(fd);

  console.log('[build-geoip] wrote ' + path.relative(process.cwd(), dest) +
    ' (' + written + ' ranges, ' + skipped + ' skipped for no country)');
};

// If something never calls back, Node quietly exits with a success code. That
// happened when Node 26 broke the old unzipping library.
var finished = false;
process.on('exit', function(code) {
  if (code === 0 && !finished) {
    console.error('[build-geoip] stopped before finishing');
    process.exitCode = 1;
  }
});

var main = async function() {
  var zipPath = process.argv[2];

  if (!zipPath) {
    console.error('usage: node scripts/build-geoip.js <GeoIP2-Country-CSV_YYYYMMDD.zip>');
    process.exit(1);
  }

  if (!fs.existsSync(zipPath)) {
    console.error('[build-geoip] no such file: ' + zipPath);
    process.exit(1);
  }

  var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'geoip-build-'));

  try {
    console.log('[build-geoip] extracting ' + path.basename(zipPath));
    var csvs = await unzip(zipPath, tmpDir);

    var missing = ['locations', 'v4', 'v6'].filter(function(k) { return !csvs[k]; });
    if (missing.length) {
      throw new Error('zip is missing the ' + missing.join(', ') +
        ' CSV(s) -- is this a Country bundle rather than City?');
    }

    fs.mkdirSync(DATA_DIR, {recursive: true});

    var lookup = await readLookup(csvs.locations);
    await writeDat(csvs.v4, path.join(DATA_DIR, 'geoip-country.dat'), lookup, false);
    await writeDat(csvs.v6, path.join(DATA_DIR, 'geoip-country6.dat'), lookup, true);
  } finally {
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }

  // Load what we just built and confirm it actually resolves.
  global.geodatadir = DATA_DIR;
  var geoip = require('geoip-lite');
  var checks = [['8.8.8.8', 'US'], ['193.51.208.14', 'FR'], ['2001:4860:4860::8888', null]];
  var failed = false;

  checks.forEach(function(check) {
    var got = geoip.lookup(check[0]);
    var cc = got ? got.country : null;
    var ok = check[1] ? cc === check[1] : !!cc;

    console.log('[build-geoip] ' + (ok ? 'ok  ' : 'FAIL') + ' ' + check[0] + ' -> ' + cc);
    if (!ok) failed = true;
  });

  if (failed) {
    console.error('[build-geoip] built files did not pass sanity checks');
    process.exit(1);
  }

  finished = true;
  console.log('[build-geoip] done. Upload with:');
  console.log('  aws s3 cp data/geoip-country.dat  s3://isitchristmas/');
  console.log('  aws s3 cp data/geoip-country6.dat s3://isitchristmas/');
};

main().catch(function(err) {
  console.error('[build-geoip] ' + (err && err.stack ? err.stack : err));
  process.exit(1);
});
