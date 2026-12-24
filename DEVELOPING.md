# Developing isitchristmas.com

The web app behind [isitchristmas.com](https://isitchristmas.com). It answers
"Is it Christmas?" in the language of the visitor's country, which it works out
from their IP address.

It's a small Node/Express app with EJS templates and plain JavaScript on the
front end. There's no front-end build step.

## Running it locally

You'll need Node 22.

```bash
npm install
npm start
```

Then visit <http://localhost:2000>. To use another port:

```bash
node app.js -p 3000
```

The app also needs two GeoIP data files, `data/geoip-country.dat` and
`data/geoip-country6.dat`. They're built from paid Maxmind data, so they aren't
in this repo. See [data/README.md](data/README.md) for how to build them, or,
with S3 credentials in your environment (see below), fetch them with:

```bash
node scripts/fetch-geoip.js
```

There are no automated tests or linting.

### Useful query parameters

* `/?country=FR`: pretend to be in a given country
* `/?ip=193.51.208.14`: look up a given IP address instead of your own
* `/rss.xml?only=yes`: only include days that are Christmas

## Where things are

* `app.js`: the server, the `/` and `/rss.xml` routes, and the country lookup
* `api.js`: the API under `/api`, including the IFTTT integration
* `config.js`: reads settings from the environment
* `public/js/christmas.js`: countries, translations, and the check for whether
  it's Christmas; shared by the server and the browser
* `public/js/ai-translations.js`: translations for AI mode, the sparkles next to
  the answer. New languages and corrections are welcome; the file explains how.
* `views/`: the page and RSS templates
* `scripts/`: builds and fetches the GeoIP data

## API

* `GET /api/`: every Christmas since 2007. Accepts `country` and `timezone`
  (such as `America/New_York`; the default is `UTC`).
* `GET /api/test`: health check
* `/api/ifttt/v1/...`: endpoints for the IFTTT integration, which require an
  `IFTTT-Channel-Key` header if `IFTTT_KEY` is set

## Environment variables

None are needed for local development if the GeoIP files are already in `data/`.

Booleans accept `true`, `1`, `yes` or `on`. Anything else is false, except that
an empty value means the default.

### Needed in production

| Variable | Notes |
|---|---|
| `GEOIP_S3_BUCKET` | Private bucket holding the GeoIP files. The Heroku build fails without it. |
| `AWS_ACCESS_KEY_ID` | Needs only read access to those files. |
| `AWS_SECRET_ACCESS_KEY` | |
| `IFTTT_KEY` | If unset, the IFTTT endpoints are left **unauthenticated**. |
| `TZ` | Set to `America/New_York`. The RSS feed and the page's initial HTML use the server's clock, and Heroku defaults to UTC. |
| `CANONICAL_HOST` | Set to `isitchristmas.com` once the domain points at the app. Requests for any other host are redirected to it, so leave it unset while testing on a `herokuapp.com` URL. |

### Optional

| Variable | Default | Notes |
|---|---|---|
| `GEOIP_S3_REGION` | `us-east-1` | |
| `GEOIP_S3_PREFIX` | none | Prepended as is to the file names, so include any trailing slash. |
| `GEOIP_FORCE` | off | Set to `1` to download the GeoIP files even if they're already in `data/`. |
| `STREAMING_URLS` | none | Comma-separated socket server URLs. Unset disables streaming. |
| `VISIBLE` | on in development, off in production | |
| `LOG_JOIN`, `LOG_INFO` | on in development, off in production | Browser console logging. |
| `LOG_DEBUG` | off | More browser console logging. |
| `IFTTT_DEBUG` | on in development, off in production | Logs IFTTT requests on the server. |
| `PORT` | `2000` | Heroku sets this itself. If set, it overrides `-p`. |
| `NODE_ENV` | `development` | Heroku sets this to `production` itself. |

## Deploying to Heroku

Set the production variables above, using `heroku config:set`, before the first
deploy. Then:

```bash
git push heroku master
```

The build downloads the GeoIP files from S3 and includes them in the deployed
app. After uploading new GeoIP files, you need a new build to pick them up.

In production, the app redirects HTTP to HTTPS and sends an HSTS header.

## Once a year

Rebuild the GeoIP files from fresh Maxmind data, upload them to S3, and
redeploy. The steps are in [data/README.md](data/README.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).
