# Nestfolio (repo: Haushalt)

Private household-finance PWA for one family (Dalibor + partner, two children). Live on GitHub Pages:
https://dalibormiskov.github.io/Haushalt/ (capital H; the lowercase address gives "page not found") – every push to `main` goes live, so `main` must always work.

## Structure
- `index.html` – the whole app (HTML, CSS, JS in one file, ~330 KB). No build step, no framework, no npm.
- `selftest.js` – built-in self-test, loaded only via `./?selftest=1` (Settings → Für Fachleute). Holds fixture data and expected values. **Generated – don't edit it by hand** (see Test setup).
- `tests/` – self-test sources and headless runner (see Test setup).
- `sw.js` – service worker (offline cache). Bump `V` when cached files change.
- `manifest.webmanifest`, icons – PWA metadata.
- `README.md` – user-facing description + Google Cloud setup guide. Keep it in sync with features.

## Test setup
Details for the user are in `tests/README.md`. All test data is synthetic.

Files:
- `tests/selftest/gen.py` – synthetic test household and expected values (exact decimal / integer-cent maths, independent of the app). Writes `tests/selftest/data.json` (generated, ignored by Git). If `gen.py` is missing, ask the user before writing new expected values.
- `tests/selftest/selftest.src.js` – the self-test code; edit checks here. `/*DATA*/null` is the placeholder for the data.
- `tests/selftest/make.py` – joins the source and `data.json` into `selftest.js` in the repo root.
- `tests/selftest-run.js` – headless runner (Playwright, Chromium, desktop and iPhone size).
- `tests/package.json`, `tests/package-lock.json` – pin the Playwright version (committed; the app itself still uses no npm).

Rebuild (from the repo root):
1. `python3 tests/selftest/gen.py`
2. `python3 tests/selftest/make.py`
3. If `selftest.js` changed, set `ST_VER` in `index.html` to the first 10 characters of `shasum -a 256 selftest.js` (otherwise browsers may keep the old file). Commit `selftest.js`, `index.html` and the test sources together.
4. **After any change inside the `<script>` of `index.html`** (including `ST_VER`): update `'sha256-…'` in the Content-Security-Policy meta tag (line 5), or the app does not start. Do this last. Value:
   `python3 -c "import re,hashlib,base64;print(base64.b64encode(hashlib.sha256(re.search(rb'<script>(.*?)</script>',open('index.html','rb').read(),re.S).group(1)).digest()).decode())"`

Run:
- Once per machine (needs Python 3 and Node.js): `cd tests && npm install playwright && npx playwright install chromium`. Never commit `node_modules/`.
- Server, from the repo root: `python3 -m http.server 8766 --bind 127.0.0.1`
- Second terminal: `cd tests && APP=http://127.0.0.1:8766/ node selftest-run.js` (add `desktop` or `iphone` to run only one).
- Green = 0 failed, own data unchanged, back in app, no page errors, stranger stays locked, for both sizes; exit code 0.
- Reports (`REPORT=selftest-report …`) must keep that name so `.gitignore` excludes them.

## Hard rules
- **No real financial data in this repo – it is public.** Never commit bank CSVs, loan plans (`*_Monatsraten.csv`), backups (`*.json` exports), self-test reports with "Ihre Kredite" figures, or screenshots showing real numbers or names. Test data is synthetic only.
- Keep these names stable (existing users' data depends on them): Drive file `Haushalt-Daten.json`, `appProperties.hausbudget`, localStorage keys (`LS` prefix), category ids, pseudo categories `_xfer`, `_unk_o`, `_unk_i`.
- `GOOGLE_CLIENT_ID` and `GOOGLE_API_KEY` in `index.html` are public by design (restricted to the site). Don't change them.
- Data never leaves the device except to the user's own Google Drive (`drive.file` scope only). No analytics, no third-party calls, no new external scripts without asking.
- Money is calculated in exact integer cents (loans: BigInt). No floating-point money maths.
- Every UI text in German and English via `Tx('English','Deutsch')`. German is the default. German number format (1.234,56 €, 3,2 %) in both languages.
- Insights ("Was wir sehen") show, never prescribe; always with the disclaimer (no financial / tax advice).
- Contrast: all text WCAG 4.5:1 (large 3:1) in dark and light theme – the self-test checks this.

## Workflow
- Before changing code, read only the relevant parts of `index.html` (search with grep; don't load the whole file).
- Every feature or fix gets self-test checks; expected values come from `gen.py`, never from the app's own output. Plant a bug once to confirm the new checks catch it.
- Run the self-test (4 passes: DE/EN × dark/light) before saying a change is done. Full regression must be green.
- Commit in small steps with clear messages. Push only when the user says so. Releases are tagged (`v1.3`, `v1.4`, …) after the user has checked on his devices.
- The user communicates in English or German; app texts in both. Explain changes in plain words – the user is not a developer.

## Current state
- v1.2 released; v1.3 (loan time before the bank plan) built, waiting for release.
- v1.4: stages A (Nestfolio name, decisions page, detail tiles), B ("Was wir sehen" insights) and C (tax helper stage 1) are done and live. v1.4 will be released once the user has checked all three stages on their devices.
- Receipts (tax page): attached to a confirmed payment (PDF or photo, max. 20 MB each, each payment keeps links to its last 10); needs Google Drive. The file goes into the uploader's own Drive folder "Nestfolio – Belege <payment year>" (English UI: "Receipts"); the household file stores only file id, name and uploader. Removing your own receipt (Drive connected) moves the file to the Drive trash; removing someone else's only unlinks it.
- Receipt folder sharing (`rcSync` / `rcPlan`): the other people on the household file get read access. Each app changes only its own folders – on invite, on remove, before an upload, and after a sync (at most every 10 minutes), so other members' folders follow when they next open the app signed in. Folders carry `appProperties` `hh` (household file id) and `sh_<permission id>` (shares the app manages); only those are revoked automatically, hand-made shares stay. Removing someone in the app also revokes them from all of the remover's receipt folders. If the member list cannot be loaded or lacks the owner or the current account, nothing changes automatically (an explicit removal still revokes that one person). A failed revocation is marked and retried. Limit: shares from before this change are only managed once the folder owner's updated app has run while that person was still a member.
- Tax package (per year): ZIP built on the device with an overview (HTML) and a table (CSV) of the confirmed payments, commute entries, and the receipts the app can download; any it cannot load appear as links. Because of the narrow `drive.file` permission, that is normally the case for a partner's receipts. The overview also shows securities gains/losses and the number of unchecked payments, and can be printed on its own.
- v1.5 "Einfach" (plan: `SIMPLICITY-PLAN.md`, built stage by stage). Stage 1 (calm home screen) is built, waiting for the user's check. `APP_VER` in `index.html` is the version shown in Settings.
- Home screen: view `dashboard` = home built from pieces (`HOME_ALL`: month, decide, wealth on by default; kpis, cash, donut, stack, top, trends off), view `numbers` = "Zahlen & Diagramme" (the former overview). Home cards: `homeCards` (max. 3; warnings, amount `impact`, newness; 14 days from first display of the same `sig`). Every new insight needs `sig` (stable figures, no day counters) and, if it is about money, `impact`; add its name to `INS_TYPES`.
- `S.ui.home`, `S.ui.insOff`, `S.ui.insSeen` are per device and must not enter the Drive file or backups.
- Colours: `--exp` / `C.exp` is the calm orange for expenses; `--alert` (red) only for things that need attention. Comparison and trend badges are neutral.
- Everyday words with `help(key)` for the precise term (never inside another button, `<label>` or `<option>`).
- Later phases: ETF buckets / retirement, contracts & subscriptions, onboarding + encryption, app-store packaging (Capacitor for iOS/Android/Mac, PWA for Microsoft Store).
