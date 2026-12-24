#!/usr/bin/env node

// Build-time fetch of the Maxmind-derived GeoIP data from a private S3 bucket.
//
// The .dat files are built from paid Maxmind data (see data/README.md), so they
// can't live in this repo. On Heroku this runs during slug compilation via the
// heroku-postbuild script, which bakes the files into the slug -- no runtime
// download, no boot penalty.
//
// Only the country files are fetched; app.js only ever reads `.country`.
//
// This also fetches the answers for ai(), which are kept out of the repo so
// that people can't read them all. Those are optional: failing to get them logs
// a warning, but doesn't fail the build.

var fs = require('fs');
var path = require('path');
var stream = require('stream');
var util = require('util');

var pipeline = util.promisify(stream.pipeline);

var FILES = ['geoip-country.dat', 'geoip-country6.dat'];
var AI_FILE = 'ai-answers.js';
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

  // GEOIP_FORCE deliberately doesn't apply here, so that it can't overwrite
  // answers someone is in the middle of writing.
  var missingAI = !present(AI_FILE);

  if (missing.length === 0) {
    console.log('[geoip] all data files already present in data/, skipping fetch');
    if (!missingAI) return;
  }

  if (!bucket && missing.length === 0) {
    console.warn('[ai] WARNING: no data/' + AI_FILE + ' and GEOIP_S3_BUCKET is not set. ai() will not work.');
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

  var download = async function(file, label) {
    var key = prefix + file;
    var dest = path.join(DATA_DIR, file);
    var tmp = dest + '.download';

    console.log('[' + label + '] fetching s3://' + bucket + '/' + key);

    var response = await client.send(new s3lib.GetObjectCommand({Bucket: bucket, Key: key}));
    await pipeline(response.Body, fs.createWriteStream(tmp));

    var size = fs.statSync(tmp).size;
    if (size === 0) {
      fs.unlinkSync(tmp);
      throw new Error('downloaded ' + key + ' but it was empty');
    }

    // rename last, so an interrupted build never leaves a half-written .dat
    // sitting there looking present to the next run.
    fs.renameSync(tmp, dest);
    console.log('[' + label + '] wrote data/' + file + ' (' + Math.ceil(size / 1024) + ' KB)');
  };

  for (var i = 0; i < missing.length; i++)
    await download(missing[i], 'geoip');

  if (missingAI) {
    try {
      await download(AI_FILE, 'ai');
    } catch (err) {
      console.warn('[ai] WARNING: could not fetch ' + AI_FILE + ', so ai() will not work: ' + err.message);
    }
  }
};

main().catch(function(err) {
  console.error('[geoip] fetch failed: ' + (err && err.message ? err.message : err));
  process.exit(1);
});
