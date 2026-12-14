# Hudl Login Test Automation
[![Tests](https://github.com/toneluna/hudl-login-tests/actions/workflows/tests.yml/badge.svg)](https://github.com/toneluna/hudl-login-tests/actions/workflows/tests.yml)

Test automation portfolio built with Playwright: UI tests for the Hudl login flow in Python (pytest) and TypeScript (@playwright/test) using the Page Object Model, API tests against the QuickPizza demo API, and a k6 load test, all run in GitHub Actions CI.

## Prerequisites

- Python 3.10 or newer (the minimum required by Playwright and pytest; CI tests both 3.10 and 3.14)
- Git
- A Hudl test account (credentials are supplied separately and never committed)

## Setup

1. Clone the repository and move into it:

   ```
   git clone https://github.com/toneluna/hudl-login-tests.git
   cd hudl-login-tests
   ```

2. Create and activate a virtual environment:

   Windows (PowerShell):
   ```
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   ```

   macOS/Linux:
   ```
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. Install dependencies and the Playwright browser:

   ```
   pip install -r requirements.txt
   playwright install chromium
   ```

4. Configure credentials (needed only for tests that use a real account):

   ```
   copy .env.example .env      # Windows
   cp .env.example .env        # macOS/Linux
   ```

   Then open `.env` and fill in `HUDL_USERNAME` and `HUDL_PASSWORD`.
   The `.env` file is listed in `.gitignore` and must never be committed.

## Running the tests

| Goal | Command |
|---|---|
| Run everything (headless) | `pytest` |
| Watch the browser | `pytest --headed` |
| Smoke tests only | `pytest -m smoke` |
| Negative tests only | `pytest -m negative` |
| UI/element checks only | `pytest -m ui` |
| Tests that log in with the real account | `pytest -m auth` |
| Everything except real-account tests | `pytest -m "not auth"` |

On failure, screenshots and Playwright traces are saved to `test-results/`.
View a trace with `playwright show-trace <path-to-trace.zip>`.

## TypeScript version (`ts/`)

The same Page Object Model design, written in TypeScript with `@playwright/test`.
It ports the core of the Python suite: the login page UI, email validation, the
unknown-email path, the wrong-password error, and the password mask/toggle.
Tests are tagged (`@smoke`, `@negative`, `@ui`) the same way as the pytest markers.

Requires Node.js 20 or newer.

```
cd ts
npm ci
npx playwright install chromium
npm test                 # all tests
npm run test:smoke       # smoke tests only
npm run test:ui          # UI tests only (Hudl login page)
npm run test:api         # API tests only (QuickPizza)
npm run typecheck        # TypeScript type check
```

| Python | TypeScript |
|---|---|
| `pages/login_page.py` | `ts/pages/LoginPage.ts` |
| `conftest.py` fixtures | `ts/fixtures.ts` (`test.extend`) |
| `@pytest.mark.smoke` | `{ tag: '@smoke' }` |
| `@pytest.mark.parametrize` | a loop over test cases |

The config runs one worker at a time to keep load on live sites low. It has two
projects: `chromium` (UI tests in `ts/tests/`, against hudl.com) and `api`
(API tests in `ts/api/`, against QuickPizza).

## Load testing (k6)

`load-tests/smoke-load.js` is a small [k6](https://k6.io/) load test: it ramps up
to 5 virtual users over about 40 seconds and fails if more than 1% of requests
fail or if the 95th-percentile response time goes over 1 second.

```
k6 run load-tests/smoke-load.js
```

It targets [QuickPizza](https://quickpizza.grafana.com), Grafana's public demo
app built for k6 practice, **not** hudl.com. Load testing a production site
without the owner's permission isn't acceptable. Against a real staging
environment, the same script would run with `BASE_URL` set:
`k6 run -e BASE_URL=https://staging.example.com load-tests/smoke-load.js`.

## API tests (`ts/api/`)

API tests use Playwright's built-in API client (`request`) against
[QuickPizza](https://quickpizza.grafana.com)'s public demo API, the same app the
k6 test uses. Hudl doesn't offer a public API to test against.

```
cd ts
npm run test:api
```

- **Contract checks:** responses are compared field by field (`toEqual` with
  `expect.any(...)`), so a missing field, a wrong type, or an unexpected new field
  fails the test.
- **Business rules:** recommendations respect restrictions (vegetarian, calorie
  limit, excluded ingredients and tools, topping count), and the totals match the
  ingredients. Recommendations are random, so the restriction test checks five
  pizzas instead of one.
- **Negative cases:** a missing or invalid token (401), an unknown ingredient
  type, malformed JSON, and a wrong field type (400).

The auth token is QuickPizza's public demo token, not a secret, and can be
overridden with `QUICKPIZZA_TOKEN`. The tests don't create users or post ratings,
so they leave no data behind on the shared demo site.

### Observed behavior of the QuickPizza API

- **Impossible restrictions are silently ignored.** A limit of 100 calories per
  slice returned pizzas with 350–525 calories, and "at least 5, at most 2
  toppings" returned 2 toppings, with no error. Worth raising with the product
  owner: should the API return a 400, or tell the user no pizza fits?
- **`calories` doesn't include the dough.** It always equals the sum of the
  ingredients, so a Stuffed crust (300 calories per slice) isn't counted. This may
  be intended, but the field name suggests otherwise, so the rule should be
  confirmed. The test currently checks the observed behavior.
- **`GET /api/pizza` returns 404** instead of the more standard 405 Method Not
  Allowed.

## Linting and formatting

This project uses [Ruff](https://docs.astral.sh/ruff/).

```
ruff check .
ruff format .
```

## Continuous integration

GitHub Actions runs on every push to `main` and on every pull request
(see `.github/workflows/tests.yml`):

1. **Lint:** `ruff check` and `ruff format --check`. Tests do not run if this fails.
2. **Test:** on Python 3.10 (the minimum supported) and 3.14 (the version used
   in development), installs Chromium and runs `pytest -m "not auth"`. If a test
   fails, screenshots and traces are uploaded as a downloadable artifact.
3. **TypeScript tests:** type-checks and runs the `ts/` suite (UI and API tests),
   uploading traces and the HTML report on failure.
4. **Load test:** runs the k6 script and fails the build if its thresholds are missed.

Tests marked `auth` are not run in CI. They log in to the live Hudl site with a
real account, and running them on every push could trigger bot protection or
lock the account. In a team setting they would run against a staging
environment, with credentials stored as GitHub repository secrets.

## Project structure

```
.github/workflows/  CI pipeline (lint, then tests)
config/             Credentials from .env (settings.py) and shared test data (test_data.py)
pages/              Page objects: login_page.py (login flow), home_page.py (logged-in home)
tests/              Test files grouped by area of the flow
ts/                 TypeScript Playwright version (page object, fixtures, tests)
ts/api/             API tests for the QuickPizza demo API
load-tests/         k6 load test script
conftest.py         Shared fixtures
pyproject.toml      Pytest and Ruff configuration (markers, options, lint rules)
.env.example        Names of the required environment variables (no values)
```

## Design decisions

- **Page Object Model:** locators and actions live in page objects:
  `pages/login_page.py` (email and password steps) and `pages/home_page.py`
  (the logged-in home page and account menu). Tests hold the assertions, so a
  UI change means updating one page object, not every test.
- **Accessible locators:** elements are found by label and role instead of
  CSS or XPath, which keeps tests readable and resilient to markup changes.
  The one exception is the account menu on the home page, which has no
  accessible role or name, so it is located by its CSS class (`.hui-globaluseritem`).
- **Credentialed tests skip cleanly:** if `HUDL_USERNAME`/`HUDL_PASSWORD` are not
  set, tests marked `auth` are skipped with a message instead of failing. The
  password is excluded from the `Credentials` object's string form so it never
  appears in logs or test output.
- **No hard waits:** Playwright's auto-waiting and web-first assertions
  handle timing.
- **Fixtures:** `login_page` opens the page, `password_step` advances to the
  second step, `credentials` loads the test account from `.env`, and `home_page`
  logs in and returns the home page, so every test starts from a known state.
- **Test data in one place:** shared values such as the made-up email used for
  negative tests live in `config/test_data.py`, separate from the secrets in
  `config/settings.py`. The address uses the reserved `example.com` domain, so
  it can never belong to a real account.
- **Markers:** tests are tagged `smoke`, `negative`, `ui`, and `auth` so subsets
  can run. `--strict-markers` makes a mistyped marker an error instead of
  silently dropping the test from a run.
- **Secrets:** credentials are read from environment variables, never from code.

## Observed behavior of the login flow

The login is a two-step flow (email, then password) hosted on `identity.hudl.com`.
Findings from exploring the page, which the tests document:

- An empty email shows "Please enter your email address".
- An invalid email format shows "Enter a valid email."
- An email with no matching account still advances to the password step.
- A wrong password shows the generic "Incorrect username or password."
  Together with the previous point, the flow does not reveal whether an
  account exists.
- The Edit link returns to the email step with the email field cleared.
- The password field is masked and has a show/hide control.
- The Forgot Password page pre-fills the email entered on the previous step.
- The show/hide password control's label changes with its state ("Show password" or "Hide password").
- After logging in, the user lands on `hudl.com/home`.
- The account menu (top right) opens on hover, not click; Log Out is inside it.
- Logging out returns the user to the public site, `www.hudl.com`.
- After logging out, visiting `/home` redirects back to the login page.

## Scope and limitations

- **Not automated on purpose:** third-party sign-in flows (Google, Facebook,
  Apple) are only checked for presence, since they hand off to external sites.
  Account creation is not exercised.
- **No lockout or brute-force testing:** the tests run against a live
  production site and use a made-up address for negative cases, to avoid
  locking real accounts and to keep request volume low.
- **Bot protection:** no CAPTCHA or rate limiting was encountered during
  development. If Hudl adds bot protection, the `auth` tests are the most
  likely to be affected.
- **Known warning:** pytest may print a deprecation warning about a `base_url`
  fixture. It comes from a plugin interacting with a newer pytest, not from
  this project's code.
- **Credentialed tests:** successful login, logout, and "home requires login
  after logout" run against the supplied test account. They need `.env` to be
  filled in.

## Possible next steps

- Add cross-browser runs (Firefox and WebKit).
- Add accessibility checks.
