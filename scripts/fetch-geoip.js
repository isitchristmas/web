#!/usr/bin/env node

// Build-time fetch of the Maxmind-derived GeoIP data from a private S3 bucket.
//
// The .dat files are built from paid Maxmind data (see data/README.md), so they
// can't live in this repo. On Heroku this runs during slug compilation via the
// heroku-postbuild script, which bakes the files into the slug -- no runtime
// download, no boot penalty.
//
// Only the country files are fetched; app.js only ever reads `.country`.

var fs = require('fs');
var path = require('path');
var stream = require('stream');
var util = require('util');

var pipeline = util.promisify(stream.pipeline);

var FILES = ['geoip-country.dat', 'geoip-country6.dat'];
var DATA_DIR = path.join(__dirname, '..', 'data');

var bucket = process.env.GEOIP_S3_BUCKET;
var region = process.env.GEOIP_S3_REGION || 'us-east-1';
var prefix = process.env.GEOIP_S3_PREFIX || '';
var force = process.env.GEOIP_FORCE === '1';

// a file we already have is a file we don't need to download, so that local
// development doesn't require S3 credentials at all.
var present = function(file) {
  try {
    return fs.statSync(path.join(DATA_DIR, file)).size > 0;
  } catch (e) {
    return false;
  }
};

var main = async function() {
  var missing = force ? FILES : FILES.filter(function(f) { return !present(f); });

  if (missing.length === 0) {
    console.log('[geoip] all data files already present in data/, skipping fetch');
    return;
  }

  if (!bucket) {
    console.error('[geoip] missing ' + missing.join(', ') + ' and GEOIP_S3_BUCKET is not set.');
    console.error('[geoip] Set GEOIP_S3_BUCKET (and AWS credentials), or place the .dat files in data/ by hand.');
    process.exit(1);
  }

  // required at build time only; Heroku prunes devDependencies out of the slug.
  var s3lib = require('@aws-sdk/client-s3');
  var client = new s3lib.S3Client({region: region});

  fs.mkdirSync(DATA_DIR, {recursive: true});

  for (var i = 0; i < missing.length; i++) {
    var file = missing[i];
    var key = prefix + file;
    var dest = path.join(DATA_DIR, file);
    var tmp = dest + '.download';

    console.log('[geoip] fetching s3://' + bucket + '/' + key);

    var response = await client.send(new s3lib.GetObjectCommand({Bucket: bucket, Key: key}));
    await pipeline(response.Body, fs.createWriteStream(tmp));

    var size = fs.statSync(tmp).size;
    if (size === 0) {
      fs.unlinkSync(tmp);
      throw new Error('[geoip] downloaded ' + key + ' but it was empty');
    }

    // rename last, so an interrupted build never leaves a half-written .dat
    // sitting there looking present to the next run.
    fs.renameSync(tmp, dest);
    console.log('[geoip] wrote data/' + file + ' (' + Math.round(size / 1024 / 1024) + ' MB)');
  }
};

main().catch(function(err) {
  console.error('[geoip] fetch failed: ' + (err && err.message ? err.message : err));
  process.exit(1);
});
