# 001 – "Übrig" / "Left over" without securities
Status: Approved
Origin: Founder idea

## Problem
"Übrig" includes gains and losses from securities today. One share sale can therefore change the figure, even in a month with normal income and spending. The family wants "Übrig" to show only what remains of income after expenses and savings.

## Evidence
No research evidence yet. The change adds no screen, setting, option or step.

## Solution
**Übrig = income − expenses − savings**, everywhere and for all months, past ones too. Securities keep their own figure.

Worked examples (invented):

| Month | Income | Expenses | Savings | Securities | Übrig today | Übrig new |
|---|---|---|---|---|---|---|
| A: gain | 4.000 € | 3.000 € | 500 € | + 300 € | 800 € | **500 €** |
| B: loss | 4.000 € | 3.000 € | 500 € | − 200 € | 300 € | **500 €** |
| C: none | 4.000 € | 3.000 € | 500 € | – | 500 € | **500 €** |
| D: gain put into savings | 4.000 € | 3.400 € | 900 € | + 300 € | 0 € | **−300 €** |

Month D is accepted: the figure is negative although nothing is missing. The "?" text explains it.

**The figure changes in:** "Ihr Monat" on the home screen, the six figures, the line in "Rein und raus", the "Übrig" page (figure, comparison, monthly chart, average, months in the minus, categories, largest transactions), the analysis page with the year comparison, the year in review, and "Das haben wir gefunden".

**Texts**

| Where | German | English |
|---|---|---|
| "?" next to "Übrig" | Übrig = Einnahmen − Ausgaben − Gespart. „Gespart“ ist, was in Spar-Kategorien floss: eingezahlt minus entnommen. Gewinne und Verluste aus Wertpapieren zählen nicht mit. Wenn Sie einen Gewinn sparen, kann „Übrig“ deshalb ins Minus gehen, obwohl nichts fehlt. | Left over = income − expenses − saved. “Saved” is what went into savings categories, paid in minus taken out. Securities gains and losses are not counted. So if you save a gain, “Left over” can go below zero although nothing is missing. |
| Formula in "So ergibt sich die Zahl" | Einnahmen − Ausgaben − Sparen = Übrig | Income − expenses − savings = left over |
| Quiet line under the result, gain | Nicht enthalten: Wertpapiere + 300 € | Not included: securities + 300 € |
| Quiet line under the result, loss | Nicht enthalten: Wertpapiere − 200 € | Not included: securities − 200 € |

The README gets the new formula and says that securities are shown separately.

## Acceptance criteria
1. Given months A to D, when each is shown on the home screen, then "Übrig" is 500 €, 500 €, 500 € and −300 €.
2. Given months A to D, when each is opened on the "Übrig" page, then the box adds up income, expenses and savings only, and the result equals the figure at the top.
3. Given month A or B, when the "Übrig" page is open, then the quiet line shows + 300 € or − 200 €. It is neutral in colour and not part of the sum.
4. Given month C, or a period where gains and losses cancel out to 0 €, when the "Übrig" page is open, then there is no quiet line.
5. Given months A and B as one period, when the "Übrig" page is open, then "Übrig" is 1.000 € and the quiet line shows + 100 €.
6. Given month A, when the "Übrig" page is open, then no securities appear among its categories or largest transactions.
7. Given the same period, when "Übrig" is compared across all places listed above, then it is the same amount everywhere.
8. Given month B after month A, when the home screen compares them, then "Übrig" shows no change (500 € and 500 €).
9. Given any month, when old and new version are compared, then income, expenses, savings, savings rate, securities, wealth and tax figures are identical.
10. Given German or English, when the "?" and the "Übrig" page are opened, then the texts match the table above.
11. Given the README, when it is read, then it states the new formula.
12. Given the self-test and the example household, when they run, then their expected values use the new formula and all checks pass.

## Not included
- A message in the app that past figures have changed.
- Securities in the year in review. It shows the new "Übrig" but no securities amount; the year comparison table shows both.
- Changes to names, to the securities page, or to when securities appear on the home screen (still only in months with a securities amount).
- Changes to the spreadsheet export, the trend table and the 30-day outlook. They do not use "Übrig".
- Matching "Übrig" to the bank balance. A gain paid into the current account raises the balance, but not "Übrig".

## Open questions
None.
