## GeoIP data for isitchristmas.com

The app resolves a visitor's country with [`geoip-lite`](https://github.com/bluesmoon/node-geoip),
which reads a binary `.dat` format rather than Maxmind's CSVs directly. This
directory holds the only two files it needs:

* `geoip-country.dat` — IPv4 ranges
* `geoip-country6.dat` — IPv6 ranges

Both are gitignored. They're built from **paid** Maxmind GeoIP2 Country data,
which can't be redistributed in this repo, so they live in a private S3 bucket
and are pulled in at build time by `scripts/fetch-geoip.js`.

Maxmind's city data isn't used at all — `app.js` only ever reads `.country` —
so it's neither built nor shipped. That keeps this directory at ~27MB instead
of ~185MB, which is also why the app now boots in about a second.

### Rebuilding (once a year)

1. Download the paid **GeoIP2 Country CSV** zip from Maxmind. It's the only
   file needed; the free GeoLite2 City CSV is not required.

2. Build the `.dat` files:

   ```
   npm run build:geoip -- ~/Downloads/GeoIP2-Country-CSV_20261224.zip
   ```

   This extracts the CSVs, converts them, writes both files into this
   directory, then loads the result and resolves a few known IPs to confirm
   they work. It exits non-zero rather than leaving behind files that don't
   resolve.

3. Upload them:

   ```
   aws s3 cp data/geoip-country.dat  s3://isitchristmas/
   aws s3 cp data/geoip-country6.dat s3://isitchristmas/
   ```

4. Redeploy. The data is baked into the slug at build time, so uploading alone
   changes nothing until a new build runs.

### How the app finds these files

`app.js` sets `global.geodatadir` to this directory before requiring
`geoip-lite`, which is that library's supported way to override its default
data location.

An earlier version of this process instead symlinked this directory over
`node_modules/geoip-lite/data` and hand-edited that package's `updatedb.js`.
Both of those edits lived inside `node_modules`, where any `npm install` could
silently destroy them. Neither is needed now.

### Notes on the build script

`scripts/build-geoip.js` is a standalone replacement for geoip-lite's
`updatedb.js`, which could only fetch its input over HTTP (hence the old
instructions to run a local static file server) and could only be pointed at a
different dataset by editing it in place.

It resolves `ip-address` and `yauzl` through geoip-lite's own module
resolution rather than declaring separate copies, so the range math matches what
its reader expects.

Files built before geoip-lite 2 (December 2026) have the wrong range for a
handful of IPv6 blocks, because of a bug in the older `ip-address`. The next
rebuild fixes that.

Blocks with no `geoname_id` are skipped, matching upstream behavior. Those rows
usually carry a `registered_country_geoname_id` instead; falling back to it
would add a little coverage, at the cost of diverging from what geoip-lite
itself produces.
