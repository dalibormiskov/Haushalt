#!/usr/bin/env python3
"""Example household for "Erst ausprobieren" (try it first) – entirely made up.

Writes demo.js in the repo root (loaded by the app only in example mode) and tests/demo/expected.json
(figures the headless runner compares with what the app shows; calculated here in exact decimal maths).
The family has the same shape as the self-test household (two salaries, child benefit, mortgage, ETF savings
plan, current and savings account), with realistic payees and booking types so imports and suggestions can be tried.
Dates are written for a template "today" in December 2026; the app moves them so the data always ends recently:
the stored months end two months ago, the example bank statement adds the last complete month.
usage: python3 tests/demo/make_demo.py
"""
import json, math, os, random, hashlib
from decimal import Decimal as D, ROUND_HALF_UP
from datetime import date, timedelta

CUR = '2026-12'                       # template "current month"
BASE = ('2025-01', '2026-10')         # stored data (ends two months before CUR)
LAST = '2026-11'                      # example statement "last month"
YEAR = ('2025-12', '2026-11')         # example statement "12 months" (empty start)
IBAN = 'DE02100100100006820101'       # well-known public test IBAN (no real account)
GIRO, TAGES = 'dg_giro', 'dg_tages'


def addm(k, n):
    y, m = int(k[:4]), int(k[5:7]) - 1 + n
    y += m // 12; m %= 12
    return f'{y}-{m + 1:02d}'


def mrange(a, b):
    out = []; k = a
    while k <= b: out.append(k); k = addm(k, 1)
    return out


def days_in(k):
    y, m = int(k[:4]), int(k[5:7])
    return (date(y + (m == 12), m % 12 + 1, 1) - timedelta(days=1)).day


def day(m, d): return f'{m}-{min(d, days_in(m)):02d}'


CATS = [  # id, name, group, person, type
 ('dc_ga', 'Gehalt Anna', 'Einkommen', 'Anna', 'income'), ('dc_gb', 'Gehalt Ben', 'Einkommen', 'Ben', 'income'), ('dc_kg', 'Kindergeld', 'Einkommen', 'Familie', 'income'),
 ('dc_hy', 'Hypothek', 'Wohnen', 'Familie', 'expense'), ('dc_st', 'Strom', 'Wohnen', 'Familie', 'expense'), ('dc_wg', 'Wohngebäudeversicherung', 'Versicherungen', 'Familie', 'expense'),
 ('dc_in', 'Internet', 'Kommunikation', 'Familie', 'expense'), ('dc_te', 'Telefon', 'Kommunikation', 'Familie', 'expense'), ('dc_tv', 'Fernsehen', 'Kommunikation', 'Familie', 'expense'),
 ('dc_la', 'Leasing Auto', 'Auto', 'Familie', 'expense'), ('dc_ta', 'Tanken', 'Auto', 'Familie', 'expense'), ('dc_va', 'Versicherung Auto', 'Auto', 'Familie', 'expense'),
 ('dc_sl', 'Sport Lena', 'Kinder', 'Lena', 'expense'), ('dc_ft', 'Musikschule Tim', 'Kinder', 'Tim', 'expense'), ('dc_ki', 'Kita Tim', 'Kinder', 'Tim', 'expense'),
 ('dc_le', 'Lebensmittel', 'Lebenshaltung', 'Familie', 'expense'), ('dc_dr', 'Drogerie', 'Lebenshaltung', 'Familie', 'expense'), ('dc_kl', 'Kleidung', 'Lebenshaltung', 'Familie', 'expense'),
 ('dc_on', 'Online-Shopping', 'Lebenshaltung', 'Familie', 'expense'), ('dc_bg', 'Bargeld', 'Lebenshaltung', 'Familie', 'expense'),
 ('dc_ge', 'Gesundheit', 'Lebenshaltung', 'Familie', 'expense'), ('dc_re', 'Restaurants & Bars', 'Freizeit', 'Familie', 'expense'), ('dc_ur', 'Urlaub', 'Freizeit', 'Familie', 'expense'),
 ('dc_et', 'ETF', 'Sparen', 'Familie', 'savings'),
 ('dc_tg', 'Trading Gewinne', 'Trading', 'Anna', 'tradingGain'), ('dc_tl', 'Trading Verluste', 'Trading', 'Anna', 'tradingLoss')]
CT = {c[0]: c for c in CATS}
XFER = '_xfer'


def month_rows(m):
    """all bank rows of one month: (date, booking type, booking text, payee shown in the app, signed amount, category)"""
    r = random.Random(int(hashlib.sha256(m.encode()).hexdigest()[:8], 16)); y, mo = m[:4], int(m[5:7]); i = (int(y) - 2025) * 12 + mo - 1
    out = []
    def add(d, kind, text, payee, amt, cat):
        out.append((day(m, d), kind, text, payee, D(str(amt)).quantize(D('0.01')), cat))
    def rnd(a, b, k=1): return D(str(round(r.uniform(a, b) * k, 2)))
    inf = 1 + D(i) * D('0.004')
    add(28, 'Gutschrift', f'Muster Software GmbH End-to-End-Ref. LOHN GEHALT {mo:02d}/{y}', 'Muster Software GmbH', 3350 if m >= '2026-04' else 3250, 'dc_ga')
    add(31, 'Gutschrift', 'Stadtklinikum Beispielstadt Bezuege', 'Stadtklinikum Beispielstadt', 2180, 'dc_gb')
    add(10, 'Gutschrift', 'Familienkasse Kindergeld', 'Familienkasse', 510 if y == '2025' else 518, 'dc_kg')
    add(1, 'Lastschrift', 'Beispielbank Baufinanzierung Darlehen 4711 Rate', 'Beispielbank Baufinanzierung', -1450, 'dc_hy')
    add(15, 'Lastschrift', 'Stadtwerke Beispielstadt Abschlag Strom', 'Stadtwerke Beispielstadt', -(96 if y == '2025' else 104), 'dc_st')
    add(4, 'Lastschrift', 'Telekom Deutschland GmbH Festnetz Internet', 'Telekom Deutschland GmbH', -44.95, 'dc_in')
    add(6, 'Lastschrift', 'congstar Mobilfunk', 'congstar', -15.00, 'dc_te')
    add(12, 'Lastschrift', 'Netflix International', 'Netflix International', -(15.99 if m >= '2026-03' else 13.99), 'dc_tv')
    add(2, 'Lastschrift', 'Mobility Concept GmbH Leasing', 'Mobility Concept GmbH', -289, 'dc_la')
    add(3, 'Lastschrift', 'TSV Beispielstadt e.V. Mitgliedsbeitrag', 'TSV Beispielstadt e.V.', -18, 'dc_sl')
    add(5, 'Dauerauftrag', 'Musikschule Klangwerk Unterricht', 'Musikschule Klangwerk', -42, 'dc_ft')
    add(5, 'Lastschrift', 'Kita Sonnenschein Elternbeitrag', 'Kita Sonnenschein', -265, 'dc_ki')
    add(2, 'Dauerauftrag', 'Trade Republic Sparplan', 'Trade Republic', -(450 if m >= '2026-04' else 400), 'dc_et')
    add(2, 'Umbuchung', 'Übertrag auf Tagesgeld', 'Übertrag auf Tagesgeld', -300, XFER)
    if mo in (1, 4, 7, 10):
        add(15, 'Lastschrift', 'Rundfunk ARD ZDF DRadio Beitragsservice', 'Rundfunk ARD ZDF DRadio', -55.08, 'dc_tv')
        add(1, 'Lastschrift', 'HUK Kfz-Versicherung Beitrag', 'HUK Kfz-Versicherung', -172.40, 'dc_va')
    if mo == 1: add(12, 'Lastschrift', 'Wohngebäudeversicherung Beispiel AG', 'Wohngebäudeversicherung Beispiel AG', -598.70, 'dc_wg')
    for d, shop, a, b in [(3, 'REWE Markt', 70, 130), (10, 'ALDI SUED', 45, 95), (17, 'EDEKA Center', 60, 125), (24, 'REWE Markt', 55, 120)]:
        add(d, 'Kartenzahlung', f'{shop} Beispielstadt', shop, -rnd(a, b, float(inf)), 'dc_le')
    for d in (6, 20): add(d, 'Kartenzahlung', 'Bäckerei Schmidt', 'Bäckerei Schmidt', -rnd(8, 22), 'dc_le')
    add(9, 'Kartenzahlung', 'Rossmann Filiale', 'Rossmann', -rnd(18, 45), 'dc_dr')
    for d in (8, 22): add(d, 'Kartenzahlung', 'ARAL Station Beispielstadt', 'ARAL Station', -rnd(55, 80, float(inf)), 'dc_ta')
    add(14, 'Kartenzahlung', 'Pizzeria Roma', 'Pizzeria Roma', -rnd(38, 68), 'dc_re')
    add(19, 'Kartenzahlung', 'Amazon EU S.a.r.l.', 'Amazon EU', -rnd(15, 85), 'dc_on')
    add(11, 'Auszahlung', 'Geldautomat Sparkasse', 'Geldautomat', -200, 'dc_bg')
    if mo % 2 == 0: add(21, 'Lastschrift', 'Zalando SE', 'Zalando SE', -rnd(40, 120), 'dc_kl')
    if mo == 8: add(4, 'Kartenzahlung', 'Booking.com Hotel', 'Booking.com', -(1650 if y == '2025' else 1780), 'dc_ur')
    if m == '2026-02': add(13, 'Kartenzahlung', 'Lufthansa', 'Lufthansa', -420, 'dc_ur')
    if m == '2026-11': add(17, 'Lastschrift', 'Zahnarztpraxis Dr. Weber', 'Zahnarztpraxis Dr. Weber', -118.50, 'dc_ge')   # a new payee: a decision after the import
    return sorted(out, key=lambda x: x[0])


# ---------- the stored household ----------
entries = []
for m in mrange(*BASE):
    for k, (d, kind, text, payee, amt, cat) in enumerate(month_rows(m)):
        eid = f'de{m[2:4]}{m[5:7]}{k:02d}'
        if cat == XFER:
            entries.append({'id': eid, 'date': d, 'catId': XFER, 'amount': float(amt), 'note': payee, 'acct': GIRO})
            entries.append({'id': eid + 't', 'date': d, 'catId': XFER, 'amount': float(-amt), 'note': 'Übertrag vom Girokonto', 'acct': TAGES})
            continue
        sign = 1 if CT[cat][4] in ('income', 'tradingGain') else -1
        entries.append({'id': eid, 'date': d, 'catId': cat, 'amount': float(amt * sign), 'note': payee, 'acct': GIRO})
# securities sold on the depot (not on the current account)
entries += [{'id': 'detr1', 'date': '2025-06-17', 'catId': 'dc_tg', 'amount': 312.40, 'note': 'Verkauf Aktie'}, {'id': 'detr2', 'date': '2026-07-21', 'catId': 'dc_tl', 'amount': 185.00, 'note': 'Verkauf Aktie'}]
# three open decisions in the newest month: an unknown payee (twice) and one suggestion
entries += [{'id': 'deq1', 'date': '2026-10-08', 'catId': '_unk_o', 'amount': 64.00, 'note': 'Physiopraxis Meier', 'acct': GIRO, 'q': 'u', 'qk': 'physiopraxis meier', 'qp': 'Physiopraxis Meier'},
            {'id': 'deq2', 'date': '2026-10-22', 'catId': '_unk_o', 'amount': 64.00, 'note': 'Physiopraxis Meier', 'acct': GIRO, 'q': 'u', 'qk': 'physiopraxis meier', 'qp': 'Physiopraxis Meier'},
            {'id': 'deq3', 'date': '2026-10-26', 'catId': 'dc_kl', 'amount': 89.95, 'note': 'H&M Online', 'acct': GIRO, 'q': 's', 'qs': 'auto', 'qk': 'h m', 'qp': 'H&M Online'}]
doc = {
 'categories': [{'id': c[0], 'name': c[1], 'group': c[2], 'person': c[3], 'type': c[4]} for c in CATS],
 'entries': entries,
 'rules': [{'id': f'dr{i}', 'match': m, 'cat': c} for i, (m, c) in enumerate([('muster software', 'dc_ga'), ('stadtklinikum beispielstadt', 'dc_gb'), ('tsv beispielstadt', 'dc_sl'), ('musikschule klangwerk', 'dc_ft'), ('kita sonnenschein', 'dc_ki'), ('beispielbank baufinanzierung', 'dc_hy'), ('stadtwerke beispielstadt', 'dc_st'), ('telekom deutschland', 'dc_in'), ('congstar', 'dc_te'), ('netflix international', 'dc_tv'), ('mobility concept', 'dc_la'), ('trade republic', 'dc_et'), ('rundfunk ard', 'dc_tv'), ('huk kfz', 'dc_va'), ('rewe markt', 'dc_le'), ('aldi sued', 'dc_le'), ('edeka center', 'dc_le'), ('bäckerei schmidt', 'dc_le'), ('rossmann', 'dc_dr'), ('aral station', 'dc_ta'), ('amazon eu', 'dc_on'), ('geldautomat', 'dc_bg'), ('zalando', 'dc_kl'), ('familienkasse', 'dc_kg'), ('übertrag auf tagesgeld', '_skip')])],
 'accounts': [{'id': GIRO, 'name': 'Girokonto', 'kind': 'checking', 'person': 'Familie', 'iban': IBAN, 'bal': {'d': '2025-01-01', 'v': 2400}},
              {'id': TAGES, 'name': 'Tagesgeld', 'kind': 'savings', 'person': 'Familie', 'iban': '', 'bal': {'d': '2025-01-01', 'v': 6000}}],
 'assets': [{'id': 'dx_haus', 'name': 'Haus', 'kind': 'property', 'person': 'Familie', 'vals': [{'d': '2023-07-01', 'v': 450000}]},
            {'id': 'dx_depot', 'name': 'ETF-Depot', 'kind': 'depot', 'person': 'Anna', 'vals': [{'d': '2025-01-01', 'v': 18000}, {'d': '2025-12-31', 'v': 24300}, {'d': '2026-09-30', 'v': 27900}]}],
 'loans': [{'id': 'dl_haus', 'name': 'Baufinanzierung', 'lender': 'Beispielbank', 'person': 'Familie', 'principal': 320000, 'rate': 3.6, 'start': '2023-07', 'payment': 1450, 'repay': 0,
            'fixedUntil': '2033-06', 'followRate': 4.5, 'specialMax': 16000, 'specials': [{'d': '2025-12', 'a': 5000}], 'catId': 'dc_hy'}]}


def csvrows(ms): return [[d, kind, text, f'{amt:.2f}'] for m in ms for (d, kind, text, payee, amt, cat) in month_rows(m)]


R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
data = {'v': 1, 'cur': CUR, 'iban': IBAN, 'doc': doc, 'samples': {'last': csvrows([LAST]), 'year': csvrows(mrange(*YEAR))}}
js = '/* Nestfolio – made-up example household (generated by tests/demo/make_demo.py, do not edit) */\nwindow.__NF_DEMO=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(R, 'demo.js'), 'w', encoding='utf-8').write(js)


# ---------- expected figures (formatted like the app) ----------
def jsround(x): return math.floor(x + 0.5)
def money(v):
    n = jsround(float(v)) or 0
    return ('-' if n < 0 else '') + f'{abs(n):,}'.replace(',', '.') + ' €'
def nf1(v):
    q = D(repr(float(v))).quantize(D('0.1'), ROUND_HALF_UP)
    if q == 0: return '0'
    s = f'{abs(q):,.1f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return ('-' if q < 0 else '') + (s[:-2] if s.endswith(',0') else s)
def delta(cur, prev):
    cur, prev = float(cur), float(prev)
    if not prev: return 'neu'
    p = (cur - prev) / abs(prev) * 100
    return '±0%' if abs(p) < .5 else f"{'▲' if p > 0 else '▼'} {nf1(abs(p))}%"


def stored(m):
    t = {'income': D(0), 'expense': D(0), 'savings': D(0), 'trading': D(0)}
    for e in entries:
        if e['date'][:7] != m or e['catId'] == XFER: continue
        ty = 'expense' if e['catId'] == '_unk_o' else CT[e['catId']][4]; a = D(str(e['amount']))
        if ty == 'tradingGain': t['trading'] += a
        elif ty == 'tradingLoss': t['trading'] -= a
        else: t[ty] += a
    return t


def imported(m):   # an imported statement: what is not "between own accounts" and not the ETF savings plan counts by its sign
    t = {'income': D(0), 'expense': D(0), 'savings': D(0), 'trading': D(0)}
    for (d, kind, text, payee, amt, cat) in month_rows(m):
        if cat == XFER: continue
        if cat == 'dc_et': t['savings'] += -amt
        elif amt > 0: t['income'] += amt
        else: t['expense'] += -amt
    return t


def block(t, p):
    cash = lambda x: x['income'] - x['expense'] - x['savings']   # left over: without securities
    return {'income': [money(t['income']), delta(t['income'], p['income'])], 'expense': [money(t['expense']), delta(t['expense'], p['expense'])],
            'cash': [money(cash(t)), delta(cash(t), cash(p))], 'savings': money(t['savings'])}


exp = {'cur': CUR, 'base': block(stored(BASE[1]), stored(addm(BASE[1], -1))), 'afterLast': block(imported(LAST), stored(BASE[1])),
       'open': 3, 'lastRows': len(month_rows(LAST)), 'yearRows': len(csvrows(mrange(*YEAR))), 'entries': len(entries)}
json.dump(exp, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'expected.json'), 'w'), ensure_ascii=False, indent=1)
print('demo.js', len(js), 'bytes |', len(entries), 'entries | base month', exp['base'], '| after import', exp['afterLast'])
