# Nestfolio backlog

In order of priority, most important first. The product manager maintains this list; the user decides the order. An entry gets a spec in `docs/specs/` before it is built. This file is public: no real names or figures.

Goal of v1.5 "Einfach": data in → confirm → read your month, in about 5 minutes. Everything else is there when you look for it.

## Next
1. **Check v1.5 so far on your own devices.** Already online: calm home screen (stage 1), example mode, setup and "Das haben wir gefunden" (stage 2), phone bottom bar, living-cost and car checks by month and year. Problems found become new entries here.
2. **Take securities out of "Übrig" / "Left over".** New formula: income − expenses − savings. Securities gains and losses stay visible as their own figure. This changes the figures shown for past months too. Origin: Founder idea (no research evidence yet). Spec: [001](specs/001-left-over-without-securities.md), approved 2026-12-27.
3. **Script for testing in the real Safari app.** So every change is tested there the same way.

## v1.5, stage 3 – The monthly loop
Done when an import, the decisions and reading the month take about 5 minutes in a normal month.
- **Monatsbrief:** one short monthly summary on the home screen at the start of the month, at most 3 points plus "Alles andere ansehen".
- **Decisions one at a time:** a card with the suggestion and the reason; accept, other category, or always like this. "Partner fragen" shows the payment to the other person.
- **Painless CSV import:** three steps with pictures for each bank (Commerzbank first), several files at once, duplicates removed silently, catching up several months works.
- **Up to date at a glance:** "Daten bis …" for each account with a green or amber dot; one reminder at the start of the month. No streaks, no guilt.

## v1.5, stage 4 – Expert parts made quiet
- **Loans:** "Haben Sie den Tilgungsplan der Bank?" → import → done. Overlaps are resolved automatically; the app asks only when it is truly unclear.
- **Tax page:** only when the area is switched on; at most one card on the home screen, in season.

## Before the v1.5 release
- **Test with 5 people** on their own devices, using the example household: import a month, sort decisions, find the grocery spending of one month, find a loan's remaining debt. Fix what makes them hesitate.

## Later
- ETF buckets and retirement
- Contracts and subscriptions
- Onboarding and encryption
- Invite link or QR code for partners
- iCloud as a storage option
- Store app (iPhone, Android, Mac, Windows), then: direct bank access (FinTS), Face ID, share menu for receipts, AI on the device

## Done
- 2026-12-02 – v1.5 stages 1 and 2, phone bottom bar, living-cost and car checks: built and online, not yet checked by the user (see Next, 1)
