# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Is It Christmas?** (isitchristmas.com) - A web application that answers "Is it Christmas?" with localized responses in 100+ languages based on the user's location via GeoIP.

## Commands

```bash
# Install dependencies
npm install

# Run development server (port 2000)
NODE_ENV=development npm start

# Run with custom port
node app.js -p 3000

# Rebuild the GeoIP .dat files from a Maxmind CSV zip (once a year)
npm run build:geoip -- ~/Downloads/GeoIP2-Country-CSV_20261224.zip
```

No test or lint commands exist.

## Architecture

**Tech Stack:**
- Node.js/Express with EJS templating
- Vanilla JavaScript frontend (no build system, no transpilation)
- geoip-lite for IP-based country detection
- moment-timezone for timezone handling

**Key Files:**
- `app.js` - Express server, routes (`/`, `/rss.xml`), GeoIP lookup
- `api.js` - REST API mounted at `/api`, includes IFTTT integration
- `public/js/christmas.js` - Core logic: country data, translations, Christmas detection (shared between server and client via `require()`)
- `config.js` - Reads all settings from environment variables (committed)

**Request Flow:**
1. Request hits Express server
2. `findCountry()` extracts IP from X-Forwarded-For or socket, queries geoip-lite
3. Country code passed to `Christmas.answer()` for localized response
4. EJS template renders with answer, country, and config

**API Endpoints:**
- `GET /api/` - Christmas status with history since 2007
- `GET /api/test` - Health check
- `POST /api/ifttt/v1/triggers/christmas` - IFTTT trigger (requires `IFTTT-Channel-Key` header matching `config.ifttt`)

## Configuration

All settings come from environment variables. `config.js` reads them and is
committed to the repo -- there is no longer a `config.js.example` to copy into
place, since a PaaS has no step in which to do that.

| Variable | Development default | Notes |
|---|---|---|
| `PORT` | 2000 | Heroku sets this. `-p` still works locally. |
| `STREAMING_URLS` | unset | Comma-separated socket server URLs. Leaving it unset disables streaming: the page renders no socket URL and `connect()` is a no-op. This is the current state. |
| `VISIBLE` | true | false in production |
| `LOG_JOIN` / `LOG_INFO` | true | false in production |
| `LOG_DEBUG` | false | |
| `IFTTT_KEY` | unset | If unset, `api.js` leaves the IFTTT endpoints unauthenticated. |
| `IFTTT_DEBUG` | true | false in production |
| `CANONICAL_HOST` | unset | Production only. Set to `isitchristmas.com` to redirect other hosts (e.g. `www.`) to it. Leave unset on a `herokuapp.com` deploy. |

Booleans accept `true`/`1`/`yes`/`on`, case-insensitively. An empty value falls
back to the default rather than reading as false.

Build-time only, for fetching GeoIP data from S3 (see `data/README.md`):
`GEOIP_S3_BUCKET`, `GEOIP_S3_REGION`, `GEOIP_S3_PREFIX`, `AWS_ACCESS_KEY_ID`,
`AWS_SECRET_ACCESS_KEY`.

Country override: append `?country=XX` query param (e.g., `?country=FR`).

## GeoIP Data

The app needs `data/geoip-country.dat` and `data/geoip-country6.dat`. They're
gitignored, built from paid Maxmind data, and fetched from a private S3 bucket
at build time by `scripts/fetch-geoip.js`. `scripts/build-geoip.js` rebuilds
them from a Maxmind CSV zip. See `data/README.md`.

`geoip-lite` is pinned to `^1.3.5` deliberately. 2.x is available, but the
`.dat` files sitting in S3 were built for 1.x, so upgrading means rebuilding
and re-uploading them first.

`npm audit` reports three advisories in `ip-address`, a geoip-lite dependency.
They aren't reachable here: `ip-address` appears nowhere in geoip-lite's
runtime lookup path (`lib/`), only in its update script, which we don't use --
`scripts/build-geoip.js` replaced it, and it parses trusted Maxmind CSVs at
build time rather than anything user-supplied.

## Deployment

Deploys to Heroku. `Procfile` runs `node app.js`; `heroku-postbuild` fetches
the GeoIP data into the slug during the build, so there's no runtime download.

The app handles what nginx used to do, since there's no proxy in front of it
anymore: http to https, `CANONICAL_HOST` redirects, and the HSTS header. Static
files under `public/` are served by `express.static`.
