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

# Production (uses forever process manager)
NODE_ENV=production forever start app.js -p 2000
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

Booleans accept `true`/`1`/`yes`/`on`, case-insensitively. An empty value falls
back to the default rather than reading as false.

Build-time only, for fetching GeoIP data from S3 (see `data/README.md`):
`GEOIP_S3_BUCKET`, `GEOIP_S3_REGION`, `GEOIP_S3_PREFIX`, `AWS_ACCESS_KEY_ID`,
`AWS_SECRET_ACCESS_KEY`.

Country override: append `?country=XX` query param (e.g., `?country=FR`).

## GeoIP Data

The app requires binary `.dat` files in `data/` directory. See `data/README.md` for update instructions involving Maxmind GeoIP2 CSVs and geoip-lite's update script.

## Deployment

Uses Fabric (`deploy/fabfile.py`) with:
- Two Node instances on ports 2000/2001 behind nginx
- forever process manager
- Keeps last 5 versions
