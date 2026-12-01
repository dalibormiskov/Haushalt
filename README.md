# Nestfolio

A private household-finance app that runs in the browser (Mac, iPhone, any device) and keeps its data in **your own Google Drive**. It only opens for the Google accounts you allow. Everyone else sees a sign-in screen and can't get past it.

- German and English (switch in Settings or on the sign-in screen)
- Income, expenses, savings and trading in separate categories, grouped for the overview
- Filters by month, quarter, year or several years; group and person filters
- Trends, heatmap, year-over-year comparison, drill-down per category
- Bank statement import (Commerzbank CSV and similar), with learned rules. Nothing is held back: what the app knows is booked, its suggestions and unknown payees are imported too and wait under **Decisions needed** (a block on the home screen, a banner on the other pages) – accept, choose another category, "always like this" (learns the payee) or look the payee up on the web yourself
- **Calm home screen**, built by each person: by default **Your month** (income, expenses, left over, saved and – if there were any – securities, compared with the month before, plus at most 3 observations), **open decisions** (only when there are some) and **wealth today** (only when accounts with a balance, assets or loans exist). It shows the newest month that has data; a running month is compared up to the same day. *Customise home screen* switches these blocks and the charts on or off and changes their order. *Figures & charts* is one tap away and always shows the six figures, all charts and the trend table with the period filter. The layout is saved on each device only.
- Everyday words (for example “Between own accounts”, “What is this?”, “Money in and out”) with a **?** that names the precise term. Comparisons and trends are neutral grey with arrows; red is kept for things that need attention.
- Figures open a detail page: what the number is made of, what changed compared with the period before, month by month, the largest transactions, and for left over / savings / trading how it adds up
- **What we see** (Was wir sehen): observations from your own data – shown, never prescribed, always with the note that this is not financial or tax advice. The home screen shows at most 3 (titles only; warnings first, then the larger amount, then the newer one). A card stays there for 14 days after it first appeared or its figures changed. **Don’t show again** (⋯) removes that kind of card from the home screen of this device; Settings brings it back. The page "What we see" shows all of them, *Figures & charts* the 4 most important, and each detail page the ones that belong to its number: the last month against your own average, unusually high payments, possible double charges, new payees, regular payments with their monthly total, amounts that changed, quarterly and yearly bills coming up, regular payments that did not arrive, the next 30 days on the current account, savings per bucket and how many months of spending your savings accounts cover, end of the fixed interest rate, special repayments used, interest vs. repayment, loans vs. property value, what moved your net worth, costs per child, a year in review, what next month cost a year ago, top payees, bank fees, what is new since your last visit, and accounts without recent transactions. Everything is calculated on the device from your data; nothing is sent anywhere.
- Comparisons with the period before only when that period is fully covered by data (otherwise "no comparison" with the reason), so short histories don't show misleading percentages
- Wealth: accounts with balance check, investments and other assets with value history, mortgage and loans with special repayments and what-if scenarios, net worth over time
- Loan import: load the bank's repayment plan (Tilgungsplan as CSV, one file per loan). The app takes over every payment exactly as the bank planned it (including payments moved to the next working day and commitment interest), checks the plan against its own calculation, and only calculates itself after the plan ends or from an extra special repayment onwards. If you entered the loan by hand before, the import offers to attach the plan to it; a loan that seems to be counted twice (entered by hand and imported, or entered as the total of several plans) is flagged on the Wealth page and can be merged. If a loan already ran before its bank plan (the plan starts below the original amount), the app finds the first payment month at which the original amount reaches exactly the bank's starting balance and offers to add those months, so the net-worth history is complete; the import and merging do the same. The original amount can be entered in the loan form.
- Family: share one household with your partner; everyone signs in with their own Google account
- **Taxes** (Steuern, Germany): the app collects payments from your bank data that may matter for the tax return – tradespeople and household services (§ 35a, with labour costs and the 20 % calculation), childcare, school fees, donations, union dues and other work expenses, insurances that are not reported automatically – plus the commuting allowance and a reminder for the loss certificate (by 15 December). You confirm or dismiss each payment; nothing is advice. Receipts (PDF or photo) are attached to the payment and saved in **your own Google Drive**, folder “Nestfolio – Belege <year>”, which the app shares with your family (read only; see below for inviting and removing people). The **tax package** is one ZIP file with an overview for your tax adviser (also printable), a table (CSV) and the receipts.
- Works offline; changes sync when you're back online
- Can be added to the iPhone home screen like an app

## Self-test

Settings shows *Calculations checked (version …)*: each version is checked with made-up test data before it is published. The test itself is under *For experts → Run self-test*. It checks the app on built-in test data in about 20 seconds, four times over: German and English, each in dark and light mode. It checks every total, average, trend and comparison, the charts (bar heights, lines, tooltips and axis labels are read back and compared with the numbers), net worth, account balances, the full loan repayment plan to the cent, bank import, backup/restore, CSV export, loan-plan import, language switch and basic security, plus whether every text on every page is easy to read (contrast) and whether any text is left in the wrong language. The expected values were calculated independently beforehand (exact decimal maths), not by the app itself.

- It runs only on a device where the app is already unlocked, uses its own storage slot and a fixed date (15.11.2026), sends nothing to the internet and does not change your own data.
- Last section, *Your loans (read only)*: reads the loans saved on the device (without changing them) and recalculates each one with a second, independent calculation, to the cent, including today's remaining debt. For an imported bank plan it also checks that the bank's figures add up and follow the same formula (balance × rate ÷ 12). A loan entered by hand is put side by side with the matching bank plan (or with several plans, if it was entered as their total): rate, payment, start, balance at the start of the plan, special repayments, month-by-month figures with the first differing month and the reason, remaining debt today and at the end of the fixed-rate period, and a warning if the same debt is counted twice. These are notes, not failed checks. The report then contains your loan figures, so only share it on purpose.
- The test file is `selftest.js`. Upload it together with `index.html`.

## Where is my data?

- **On each device** (browser storage), so the app works offline.
- **In your Google Drive** as one file, `Haushalt-Daten.json`. The app only has access to files it created itself or that you picked in Google's file picker (`drive.file` permission), nothing else in your Drive.
- **Shared household:** the file stays in the owner's Drive and is shared with family members through normal Google Drive sharing.
- **Receipts** are separate files in the Drive of the person who added them (folder “Nestfolio – Belege <year>”, created by the app and shared read-only with the family). The household file only stores a link to them. Because of the narrow `drive.file` permission, the app can download only the receipts you added yourself; your partner's receipts appear in your tax package as links.
- **Receipt folders follow the household:** inviting someone also gives them your receipt folders; removing someone also takes your folders away from them. The folders of other members follow the next time those members open the app signed in. The app only takes back access it manages itself – people you shared a folder with by hand in Google Drive (for example your tax adviser) keep it. Anyone removed before this behaviour existed may still have access: check the folders in Google Drive.
- **Not in this repository.** This repository only contains the app's code. It holds no financial data and no personal names.

## Setup (one time)

1. **GitHub Pages:** Settings → Pages → Source: *Deploy from a branch*, then choose branch `main`, folder `/ (root)`. The app is then available at `https://<your-username>.github.io/Haushalt/` (the last part is the repository name; capital letters matter).
2. **Google Cloud** (free), at <https://console.cloud.google.com>:
   1. Create a project (e.g. "Nestfolio").
   2. *APIs & Services → Library:* enable the **Google Drive API** and the **Google Picker API**.
   3. *Google Auth Platform → Get started:* app name "Nestfolio", your e-mail, audience **External**.
   4. *Data Access → Add or remove scopes:* add `https://www.googleapis.com/auth/drive.file`.
   5. *Audience:* keep the status at **Testing** and add, as **test users**, only the Google accounts that may use the app. Google refuses everyone else. In this mode Google asks you to re-approve access about once a week.
   6. *Clients → Create client:* type **Web application**, with authorized JavaScript origin `https://<your-username>.github.io`. Copy the **Client ID**.
   7. *APIs & Services → Credentials → Create credentials → API key* (needed only for family members to join a shared household). Restrict it: *Application restrictions* → **Websites**, `https://<your-username>.github.io/*`; *API restrictions* → **Google Picker API** only.
3. Put the Client ID into `index.html` (the `GOOGLE_CLIENT_ID` line) and the API key into the `GOOGLE_API_KEY` line.
4. Open the app and choose **Sign in with Google**. Do this once on each device.

The Client ID and the API key are not secrets. The key only works from your website and only for Google's file picker; without a Google sign-in neither gives access to anything.

## Sharing with your family

1. Owner: *Settings → Family* → enter the partner's Google e-mail → **Invite**. Google sends an e-mail.
2. While the app is in Google's test mode, add that e-mail as a **test user** in Google Cloud (*Audience*).
3. Partner: open the app, sign in with that Google account, choose **Join a household** and pick the shared file once. On further devices it's one tap.
4. Owner can remove access at any time in *Settings → Family*.
