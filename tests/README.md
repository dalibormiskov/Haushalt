# Self-test toolkit

These files build the app's self-test (`selftest.js` in the repo root) and run it in a browser without anyone clicking.

| File | What it does |
|---|---|
| `selftest/gen.py` | Made-up test household plus the expected results, calculated independently of the app in Python (exact decimal maths, loans to the cent). Writes `selftest/data.json`. |
| `selftest/selftest.src.js` | The self-test itself (what runs under Settings → Für Fachleute → Selbsttest starten). Contains the placeholder `/*DATA*/null`, which is replaced by `data.json`. |
| `selftest/make.py` | Puts `selftest.src.js` and `data.json` together into `selftest.js`. |
| `selftest-run.js` | Opens the app in Chromium or WebKit, Safari's engine (desktop and iPhone size), runs the self-test, then walks through "Erst ausprobieren" (example family and empty start) and prints the result. |
| `demo/make_demo.py` | The made-up example household and its example bank statements. Writes `demo.js` in the repo root and `demo/expected.json` (figures the runner compares). |

All test data is invented. No real names, accounts or loan figures belong in this folder, because the repo is public.

## What you need on the Mac (once)

1. **Python 3**: run `python3 --version` in Terminal. If it's missing, macOS offers to install it (Command Line Tools).
2. **Node.js**: from <https://nodejs.org> (LTS) or `brew install node`.
3. **Playwright with Chromium and WebKit**, inside the `tests` folder:
   ```
   cd tests
   npm install playwright
   npx playwright install chromium webkit
   ```
   This creates `tests/node_modules`, `package.json` and `package-lock.json`. Don't commit `node_modules`.

## Rebuild `selftest.js`

Run this from the repo root:

```
python3 tests/demo/make_demo.py
python3 tests/selftest/gen.py
python3 tests/selftest/make.py
```

`gen.py` must run first whenever test data or expected values change; `make.py` only joins the files.

`make.py` writes `selftest.js` into the repo root, found relative to the script, so it works from any folder.

Upload `selftest.js` together with the matching `index.html`: the self-test checks the app version it was built for.

After a change to the app or to `selftest.js`, three values in `index.html` must match, in this order: `DEMO_VER` (first 10 characters of `shasum -a 256 demo.js`), `ST_VER` (the same for `selftest.js`) and the `sha256-…` fingerprint of the script in the Content-Security-Policy line near the top. If the fingerprint is wrong, the app shows an empty page. `CLAUDE.md` has the command.

## Run the tests

1. Terminal window 1, from the repo root, start a small local web server:
   ```
   python3 -m http.server 8766 --bind 127.0.0.1
   ```
2. Terminal window 2:
   ```
   cd tests
   APP=http://127.0.0.1:8766/ node selftest-run.js
   ```
   `node selftest-run.js desktop` or `... iphone` runs only one of the two.
   `ENGINE=webkit` in front of `node` runs the same tests in Safari's engine.

Expected output (about 30 seconds each):

```
[desktop] settings button present: true | tucked away under "For experts": true
[desktop] 3386/3386 passed, 0 failed in 47.8 s
[desktop] own data unchanged after test & back: true | back in app: true | page errors: none
[desktop] stranger opening ?selftest=1 stays locked: true
[desktop] example household ("Erst ausprobieren"): ok
```

Failed checks are listed with `✗` and the reason. The runner uses a fresh browser with placeholder data, blocks Google sign-in and never touches your real data or Drive.

Optional: `REPORT=selftest-report node selftest-run.js` also saves the full report as `selftest-report-desktop.txt`. The repo's `.gitignore` already keeps files named `*selftest-report*` out of GitHub. Keep that name, because a report made on your own device can contain your loan figures.
