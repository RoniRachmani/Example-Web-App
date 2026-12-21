# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Overview

Blogify is a small full-stack blog. There are two independent npm packages with no shared workspace:

- `front-end/`: React 19 SPA built with Vite. Routes are defined in `src/App.jsx` with React Router 7 data loaders (`ArticlePage` exports a `loader`). Article text is static in `src/article-content.js`. Firebase Auth (email/password) runs client-side, with a password policy set in the Firebase project (at least 8 characters, enforced at sign-up) that `MIN_PASSWORD_LENGTH` in `src/formValidation.js` must match; and the Firebase client config is in `src/firebase.js`, which `main.jsx` imports first because the router starts the first loader as soon as `App.jsx` loads. Google Analytics is loaded (with a dynamic import) only after the visitor accepts the cookie banner; `src/analytics.js` keeps that choice.
- `back-end/`: Express 5. `src/app.js` builds the app with `createApp({ db, verifyIdToken })`: it serves `../dist` (the copied front-end build) and a small `/api` backed by MongoDB. Hashed files under `/assets` are cached for a year; `index.html` and other unhashed files are sent without an ETag or Last-Modified, because App Engine resets file dates and those validators then match across deploys. Write routes sit behind a middleware that verifies the Firebase ID token in the `authtoken` header and take the user from `req.user`, never from the request body. `helmet` sets the security headers on every response, with a Content-Security-Policy that lists the outside hosts the page may use (Firebase Auth and Google Analytics), so add a host there when the front end starts calling another service; `app.yaml` redirects HTTP to HTTPS. `express-rate-limit` limits every request per client IP (App Engine's `X-AppEngine-User-IP` header) and writes per user; `createApp` takes an optional `rateLimits` so tests can use small limits. `src/server.js` is only startup: it initialises firebase-admin with just the project ID (verifying ID tokens needs no service account key), loads the MongoDB password from Secret Manager when `MONGODB_PASSWORD_SECRET` is set and `MONGODB_PASSWORD` isn't (`src/secrets.js`), connects to MongoDB with `src/db.js` (`MONGODB_URI`, or the Atlas URI built from `MONGODB_USERNAME`/`MONGODB_PASSWORD`) and listens. On App Engine the app runs as the `blogify-app` service account set in `app.yaml`, which has no project roles beyond writing logs and may read only the `mongodb-password` secret; don't switch it back to the default account, which has Editor. `scripts/` holds one-off maintenance scripts run against that database (`npm run anonymize-emails` replaces old comment authors saved as email addresses; `npm run backup-db` saves a `mongodump` archive to the gitignored `backups/`, since the free Atlas tier keeps no backups); they're tested in `test/` with the fake database and kept out of deploys by `.gcloudignore`.

MongoDB only stores `{ name, upvotes, upvoteIds, comments }` per article, with each comment as `{ uid, postedBy, text, postedAt }` (comments from before October 2026 have no `postedAt`). Articles are keyed by the article `name` from `article-content.js`. The API never sends that document as it is: `publicArticle` in `app.js` returns `{ name, upvotes, upvoted, comments }` with each comment as `{ postedBy, text, postedAt }`, so who upvoted and commenters' uids stay private. `GET /api/articles` sends only `{ name, upvotes, comments }` per article, where `comments` is a count; the home and articles pages load it for the numbers under each preview and still render without it. A comment's `postedBy` is the display name, or `Anonymous`; never put the user's email in it.

## Commands

Run each command in its package directory.

```bash
# front-end/
npm run dev      # Vite on :5173, proxies /api to :8000
npm run lint     # ESLint (flat config in eslint.config.js)
npm run build    # outputs front-end/dist
npm run test:e2e # Playwright browser tests against the production build; Firebase is faked, /api is the real back end

# back-end/
npm run dev      # node --watch on :8000, with MONGODB_* injected from 1Password by `op run --env-file=.env.tpl`
npm start
npm test         # node:test API tests with in-memory fakes; no DB or secrets needed
```

CI (`.github/workflows/ci.yml`) runs front-end `lint`, `build` and `test:e2e`, back-end `npm test`, and checks that `back-end/src/server.js` gets as far as connecting to MongoDB (it expects `ECONNREFUSED`), which proves its imports resolve. Before you push, run the same checks. API changes need tests in `back-end/test/`, using the fakes passed to `createApp` rather than a real database. Return `401` for missing or invalid tokens, `404` for unknown articles and `400` for invalid input. The rate limiter returns `429`.

Browser tests live in `front-end/e2e/`. `e2e/fixtures.js` fakes Firebase Auth's REST API inside the browser, sends `/api` to the real back end (`createApp` with the in-memory database from `back-end/test/fake-db.js`, a fresh one per test) and stubs every other outside request, so the tests need no Firebase project, MongoDB or network. They import from `back-end/`, so install both packages first. Don't reimplement server logic in the fixtures. Add or update tests there when you change sign-up, log-in, the profile page, the article page (upvotes and comments), the cookie banner or the nav bar. Outside Claude Code on the web, run `npx playwright install chromium` once before `npm run test:e2e`.

In Claude Code on the web, the SessionStart hook (`.claude/hooks/session-start.sh`) runs `npm ci` in both packages, so these checks work straight away. `playwright.config.js` uses the container's preinstalled Chromium there, since the sandbox can't download one, and warns when its build doesn't match what Playwright expects. CI installs the matching build, so trust CI if results differ.

## Secrets and local setup

Never create, print or commit the contents of these gitignored files:

- `back-end/.env`: not needed day to day; `npm run dev`, `backup-db` and `anonymize-emails` read `MONGODB_USERNAME` and `MONGODB_PASSWORD` from 1Password with `op run --env-file=.env.tpl`. Only `secrets:push` reads it: pull, edit, push, then delete it
- `back-end/prod-env.yaml`: `MONGODB_USERNAME` and `MONGODB_PASSWORD_SECRET` (the Secret Manager version name, not the password) for App Engine, included by `app.yaml`. The password itself is the `mongodb-password` secret; after rotating it, add a version with `op read ... | gcloud secrets versions add mongodb-password --data-file=-` so it's never printed

Both are kept in 1Password (Private vault). `npm run secrets:pull` in `back-end/` rebuilds them, using the committed `.env.tpl` and `prod-env.yaml.tpl` (references only, no values). After a key is added, changed or removed, `npm run secrets:push` (`scripts/secrets-1password.js`) updates 1Password and the `.tpl` files; commit the `.tpl` changes. `.env` and `prod-env.yaml` are separate items so local-only keys never reach App Engine.

For agents, the 1Password setup from `https://www.1password.dev/agent-setup/prompt.md` is done at user level on the owner's Mac: the `op` CLI, signed in through the 1Password desktop app, and the `1password@anthropic-plugin-directory` Claude Code plugin (an MCP server for 1Password Environments and the `1password:1password-environments` skill). Don't reinstall them. Use `op` through the npm scripts above, and never read or print a secret's value. If `op` or the plugin's `authenticate` fails, ask the owner to unlock 1Password and turn on Settings → Developer → "Integrate with 1Password CLI" and "Integrate with MCP clients"; don't change 1Password settings yourself. None of this is available in Claude Code on the web.

The Firebase *web* config in `front-end/src/firebase.js` is public by design and is not a secret.

Audit logs (set up in the Cloud console, not in this repo): Admin Activity logs stay 400 days in the locked `_Required` bucket. Data Access logs are on only for Secret Manager, and the `audit-data-access` sink copies them to a bucket of the same name that keeps them 400 days (`_Default` keeps 30). Two log-based alerts email the owner: "IAM or service account change" (any `SetIamPolicy`, including on the secret or a service account, and service account or key creation) and "Secret read by someone other than the app" (any `AccessSecretVersion` not made as `blogify-app`). If you add a service account or secret, check these filters still fit.


## Google Cloud documentation on the owner's Mac

The Google Cloud Developer plugin uses the Developer Knowledge API to look up Google Cloud documentation. This is optional tooling for Claude. Blogify's local server, tests, and App Engine deployment do not require the documentation key.

When you need the plugin in Claude Desktop, run this in Terminal:

```sh
launchctl kickstart "gui/$(id -u)/com.ronirachmani.devknowledge-env"
```

Approve Touch ID if 1Password asks. Once the job finishes, open Claude Desktop or quit and reopen it if it was already running so it picks up the key. The LaunchAgent starts only on request. Keep the lookup out of shell startup files so routine shell commands do not prompt for 1Password access.

## Conventions

- ES modules everywhere (`"type": "module"`), with 2-space indentation.
- Match the existing style: function components, and `async/await` with Axios.
- Node 26 is the target in CI and on App Engine (`runtime: nodejs26`). Keep `.nvmrc`, `app.yaml` and CI in sync.
- React lint rules come from `@eslint-react/eslint-plugin` plus `eslint-plugin-react-hooks`. Don't add `eslint-plugin-react` back: it doesn't support ESLint 10.
- `back-end/src/text.js` and `front-end/src/text.js` (text limits and display-name clean-up) must stay identical. Edit one and copy it over; a back-end test fails if they differ.
- The `overrides` blocks in both `package.json` files pin transitive dependencies to fix security advisories. Don't remove entries without checking `npm audit`. Use a caret range, not an exact version: Dependabot can't move past an exact override. `.github/workflows/security-auto-fix.yml` runs daily and opens a PR for advisories Dependabot can't fix (`.github/scripts/fix-advisories.js`); it auto-merges after CI unless a package changes major version. It needs the `SECURITY_AUTOFIX_TOKEN` repo secret, a fine-grained token limited to this repo with Contents and Pull requests write access.
