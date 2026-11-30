# Nestfolio (repo: haushalt)

Private household-finance PWA for one family (Dalibor + partner, two children). Live on GitHub Pages:
https://dalibormiskov.github.io/haushalt/ – every push to `main` goes live, so `main` must always work.

## Structure
- `index.html` – the whole app (HTML, CSS, JS in one file, ~330 KB). No build step, no framework, no npm.
- `selftest.js` – built-in self-test, loaded only via `./?selftest=1` (Settings → Selbsttest). Holds fixture data and expected values.
- `tests/selftest/gen.py` – Python generator for the self-test's expected values (exact decimal / integer-cent maths, independent of the app). If missing, ask the user before writing new expected values.
- `sw.js` – service worker (offline cache). Bump `V` when cached files change.
- `manifest.webmanifest`, icons – PWA metadata.
- `README.md` – user-facing description + Google Cloud setup guide. Keep it in sync with features.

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
- v1.4 in progress, released after the user checked all three stages: A (Nestfolio name, decisions page, detail tiles) and B ("Was wir sehen" insights) done; **C = tax helper stage 1** next.
- Stage C open design point: receipts in Drive with a partner – each person's uploads in their own app-created folder shared with the family; a tax package built on one device can only include files that account can read (others as links).
- Later phases: ETF buckets / retirement, contracts & subscriptions, onboarding + encryption, app-store packaging (Capacitor for iOS/Android/Mac, PWA for Microsoft Store).
