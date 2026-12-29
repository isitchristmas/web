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
- `mcp.js` - MCP server at `/mcp`, with one tool, `isitchristmas`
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

**MCP server:** `/mcp` uses the official SDK, with no sessions or login. Its one
tool returns only the site's one-word answer, on purpose. The time zone is
required and country is optional, and neither is guessed by GeoIP, since
requests often come from an AI company's servers. Browsers that visit `/mcp` get
`views/mcp.html`, which doubles as the documentation and privacy policy for
directory listings. `server.json` is the listing for the official MCP Registry;
raise its `version` to publish a change.

## Configuration

All settings come from environment variables, read by `config.js` (committed;
there is no `config.js.example`). `DEVELOPING.md` documents every variable,
including the build-time ones for fetching GeoIP data from S3. Keep that list
up to date when adding or changing one, rather than duplicating it here.

Country override: append `?country=XX` query param (e.g., `?country=FR`).

## GeoIP Data

The app needs `data/geoip-country.dat` and `data/geoip-country6.dat`. They're
gitignored, built from paid Maxmind data, and fetched from a private S3 bucket
at build time by `scripts/fetch-geoip.js`. `scripts/build-geoip.js` rebuilds
them from a Maxmind CSV zip. See `data/README.md`.

`geoip-lite` is pinned to `^1.3.5` deliberately. 2.x is available, but the
`.dat` files sitting in S3 were built for 1.x, so upgrading means rebuilding
and re-uploading them first.

`npm audit` flags `ip-address`, a geoip-lite dependency, and nothing else.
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

Production is the Heroku app `iic-web`; the streaming servers are a separate
app, `iic-sockets`. DNS is hosted at DNSimple, because the bare domain needs an
ALIAS to Heroku's `herokudns.com` target and iwantmyname, the registrar, can't
serve one. Never point an A record at Heroku's IPs: they aren't stable.

The domain is on the HSTS preload list, so visitors can't click past a
certificate error. Have a working certificate in place before any hosting or
DNS change. To test a host before DNS points at it:

```bash
curl -I --connect-to isitchristmas.com:443:<dns-target>:443 https://isitchristmas.com/
```

## Privacy policy

The "Privacy" paragraph in `views/mcp.html` is a real promise to visitors, and
the privacy policy link in directory listings for the MCP server. Any change
that affects privacy must update it in the same commit, so that it's always true
of what's deployed. That includes:

- logging or storing anything about visitors, or about MCP requests, such as the
  time zone or country
- adding analytics or any other third-party script or service. The paragraph
  allows for Google Analytics on the website, but not for the MCP server
- changing how logs are kept: a Heroku logging add-on or log drain, a different
  host, or a proxy or CDN in front of the app

Point it out to whoever asked for the change, too. Some of these, such as adding
a log drain, happen outside this repo.

## Gotchas

- The sparkles button (or `ai()` in the browser console) swaps the big answer for
  a chatbot parody: a long fake "Thinking..." with a fake token counter, then the
  usual localized answer. A link, or `legacy()`, switches back. It's all in
  `views/index.html`, and no AI is involved. Its translations are in
  `public/js/ai-translations.js`, grouped by language, unlike the per-country
  answers in `christmas.js`.
- `public/sw.js` only uninstalls the service worker the site used to have. Don't
  delete it, or returning visitors could be stuck with the old one.
- `/rss.xml` and the answer in the homepage's initial HTML use the server's
  clock. Heroku defaults to UTC, which would announce Christmas hours early in
  the US, so production sets `TZ`.
- The site is switched on and off each year by commits to `views/index.html`
  (the `setTimers()` and `connect(url)` calls at the bottom).
- In production, the error handler in `app.js` sends only a short status message,
  and logs only 500s. Errors about bad requests can quote what was sent, which
  the privacy policy says isn't logged.
- Run `git fetch` and compare with `origin/master` before branching or
  deploying. A stale local `master` once nearly shipped without 18 commits.
