# Nestfolio backlog

In order of priority, most important first. The product manager maintains this list; the user decides the order. An entry gets a spec in `docs/specs/` before it is built. This file is public: no real names or figures.

Goal of v1.5 "Einfach": data in → confirm → read your month, in about 5 minutes. Everything else is there when you look for it.

**Origin** says where an entry comes from: a research finding (F-NNN), a founder idea, or a fix. The findings come from public reviews, forums and surveys. They show what some people say, not what share of all families thinks so. "Strong" means at least 5 people from 2 kinds of source, or a solid survey. "Supported by" is not an origin.

## Next
1. **Check v1.5 so far on your own devices.** Already online: calm home screen (stage 1), example mode, setup and "Das haben wir gefunden" (stage 2), phone bottom bar, living-cost and car checks by month and year. Problems found become new entries here.
2. **Script for testing in the real Safari app.** So every change is tested there the same way. Origin: to be confirmed.

## v1.5, stage 3 – The monthly loop
Done when an import, the decisions and reading the month take about 5 minutes in a normal month.

3. **Painless CSV import:** three steps with pictures for each bank (Commerzbank first), several files at once, duplicates removed silently, catching up several months works. New: remember the columns chosen by hand for a bank. Origin: to be confirmed. Supported by F-004, strong: getting data in must work for every bank ([Finanzguru reviews](https://de.trustpilot.com/review/finanzguru.de?stars=1), [MijnGeldzaken reviews](https://nl.trustpilot.com/review/mijngeldzaken.nl)); and F-006, strong: many couples have several accounts ([Postbank/YouGov survey](https://www.postbank.de/unternehmen/medien/postbank-pressedienst/konto/lieber-getrennt-so-organisieren-paare-ihre-bankkonten.html)).
4. **Recognise money between own accounts reliably (new).** Today the app needs certain words in the text or a learned rule; otherwise a transfer can count as income or spending until it is marked. Also check refunds and PayPal. Origin: Finding F-009, strong: wrong categories and double counting destroy trust ([Finanzguru reviews](https://de.trustpilot.com/review/finanzguru.de?stars=2&stars=3), [Finanztest column](https://web.de/magazine/ratgeber/finanzen-verbraucher/haushaltsbuch-apps-sparen-teuer-38786860)).
5. **Test with 5 people** on their own devices, using the example household: import a month, sort decisions, find the grocery spending of one month, find a loan's remaining debt. Fix what makes them hesitate. Origin: to be confirmed. Supported by F-012, strong: an app that is not simple is not used ([Stiftung Warentest](https://www.test.de/Haushaltsbuch-App-Test-5600647-0/)). The result helps decide 6 to 8.
6. **Decisions one at a time:** a card with the suggestion and the reason; accept, other category, or always like this. It should replace the present list, not add a second way. Origin: to be confirmed. F-009 supports easy correcting, but not this particular layout.
7. **Monatsbrief inside "Ihr Monat":** at the start of the month, the existing card shows a short summary, at most 3 points plus "Alles andere ansehen". No separate block. Origin: to be confirmed. Supported by F-013, only medium: a quick look now and then is enough for some people ([Finanztip forum](https://www.finanztip.de/community/forum/thema/13418-haushaltsbuch-per-app-erfahrungen-und-eierlegende-wollmilchsau/)).
8. **Up to date at a glance:** "Daten bis …" for each account with a green or amber dot. No reminder, no streaks, no guilt. The app already points out accounts without a transaction for more than 35 days. Origin: to be confirmed. No research evidence yet.

## v1.5, stage 4 – Expert parts made quiet
Both make the app simpler, so they do not need strong evidence.

9. **Loans:** "Haben Sie den Tilgungsplan der Bank?" → import → done. Overlaps are resolved automatically; the app asks only when it is truly unclear. Origin: to be confirmed. No research evidence yet.
10. **Tax page:** only when the area is switched on; at most one card on the home screen, in season. Origin: to be confirmed. No research evidence yet.

## Later
11. **Contracts and subscriptions:** a short, correct list of regular payments and what is coming up. Much of it already appears under "Was wir sehen"; build on that. Origin: to be confirmed. Supported by F-008, strong ([Finanzguru reviews](https://de.trustpilot.com/review/finanzguru.de), [Dyme reviews](https://nl.trustpilot.com/review/dyme.app)). Warning from the same sources: automatic detection often goes wrong.
12. **Easier access for partners:** invite link or QR code. First check whether the two known hurdles can go: adding the partner by hand in Google Cloud, and Google's new approval about once a week. A link alone solves neither. Origin: to be confirmed. Supported by F-005, strong for sharing one record ([app reviews](https://apps.apple.com/de/app/familien-haushaltsbuch/id879507285?see-all=reviews)); no direct evidence that joining is the hurdle.
13. **Onboarding and encryption.** A short setup is already online; what is still missing needs to be clarified. Origin: to be confirmed.
14. **Direct bank access (FinTS)**, needs a store app. Origin: to be confirmed. F-003: people are split. Some refuse bank access, others expect it ([Dutch central bank](https://www.dnb.nl/algemeen-nieuws/nieuwsberichten-2023/gaan-we-goed-om-met-onze-financiele-data/)). Broken bank links are also a common complaint (F-004). If built, it must stay optional.
15. **Store app** (iPhone, Android, Mac, Windows), then Face ID and a share menu for receipts. Origin: to be confirmed. No research evidence yet. If it ever costs money: sudden price changes drive people away (F-010, strong, [Finanztip forum](https://www.finanztip.de/community/forum/thema/48041-money-money-stellt-auf-abo-modell-um/)).

## Open ideas – not decided
- **"Left to spend" (new).** Origin: Finding F-007. It meets the bar for strong, but part of the sample uses budget apps and likes budgets anyway, and some forum users see little use in limits ([app reviews](https://apps.apple.com/de/app/todays-budget-haushaltsbuch/id1593868439?see-all=reviews), [Finanztip forum](https://www.finanztip.de/community/forum/thema/39667-budgetplaner/)). Most of these people want to compare with a limit they set.
  - Suggested form: one simple figure on the home screen, no budgeting system. This form is our own assumption, not evidence.
  - "Übrig" already shows income − expenses − savings for the running month, but does not subtract bills still to come. A second, similar figure could confuse.
  - It is only as current as the last import. So look at it again after stage 3.

## Rejected
Decided by the user on 2026-12-27. Rule: a new screen, setting, option or regular step needs strong evidence. "Not researched" means nobody has looked yet; new evidence can bring an idea back.
- 2026-12-27 – "Partner fragen": no strong evidence; the partner already sees the same open decisions in the shared household.
- 2026-12-27 – Monthly reminder: no strong evidence; the app already points out missing data.
- 2026-12-27 – Monatsbrief as its own block: only medium evidence; it goes into "Ihr Monat" instead (see 7).
- 2026-12-27 – ETF buckets and retirement: no evidence, not researched.
- 2026-12-27 – iCloud as a storage option: no evidence, not researched.
- 2026-12-27 – AI on the device: no evidence, not researched.

## Done
- 2026-12-27 – "Übrig" / "Left over" without securities: income − expenses − savings, for past months too. Founder idea. Spec: [001](specs/001-left-over-without-securities.md). Accepted by the user; tested in the real Safari app at Mac and iPhone width. Still to be checked on a real iPhone once online.
- 2026-12-02 – v1.5 stages 1 and 2, phone bottom bar, living-cost and car checks: built and online, not yet checked by the user (see Next, 1)
