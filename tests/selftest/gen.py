#!/usr/bin/env python3
"""Self-test fixture + expected values.

The expected values here are computed by an independent implementation (Python, exact decimal maths for money and
the loan) of the rules the app is supposed to follow. The app never sees these numbers until the test compares them
with what it shows on screen. usage: python3 gen.py  -> writes data.json next to this file
"""
import json, math, os
from decimal import Decimal as D, ROUND_HALF_UP
from datetime import date, timedelta
from statistics import median

TODAY = '2026-11-15'
CUR = TODAY[:7]

def addm(k, n):
    y, m = int(k[:4]), int(k[5:7]) - 1 + n
    y += m // 12; m %= 12
    return f'{y}-{m+1:02d}'
def mrange(a, b):
    out = []; k = a
    while k <= b: out.append(k); k = addm(k, 1)
    return out
def days_in(k):
    y, m = int(k[:4]), int(k[5:7])
    return (date(y + (m == 12), m % 12 + 1, 1) - timedelta(days=1)).day
def eom(k): return f'{k}-{days_in(k):02d}'

MON_DE = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez']
MON_EN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
LANG = 'de'
def T(de, en): return en if LANG == 'en' else de
def mlabel(k, long=False): return (MON_EN if LANG == 'en' else MON_DE)[int(k[5:7]) - 1] + (' ' + k[:4] if long else ' ’' + k[2:4])

# ---------- formatting exactly like the app (de-DE) ----------
def jsround(x): return math.floor(x + 0.5)
def grp(n): return f'{n:,}'.replace(',', '.')
def money(v):
    n = jsround(float(v)) or 0
    return ('-' if n < 0 else '') + grp(abs(n)) + ' €'
def money2(v):
    q = D(str(v)).quantize(D('0.01'), ROUND_HALF_UP)
    s = f'{abs(q):,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return ('-' if q < 0 else '') + s + ' €'
def nf1(v):
    q = D(repr(float(v))).quantize(D('0.1'), ROUND_HALF_UP)
    if q == 0: return '0'
    s = f'{abs(q):,.1f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    if s.endswith(',0'): s = s[:-2]
    return ('-' if q < 0 else '') + s

# ---------- fixture ----------
CATS = [
 ('c_gi','Gehalt Ich','Einkommen','Ich','income'), ('c_gp','Gehalt Partner','Einkommen','Partner','income'), ('c_kg','Kindergeld','Einkommen','Kinder','income'), ('c_kk','Krankenkasse Erstattung','Erstattungen','Familie','income'),
 ('c_hy','Hypothek','Wohnen','Familie','expense'), ('c_st','Strom','Wohnen','Familie','expense'),
 ('c_le','Lebensmittel','Lebenshaltung','Familie','expense'), ('c_ur','Urlaub','Freizeit','Familie','expense'), ('c_tv','Fernsehen','Freizeit','Familie','expense'),
 ('c_sk','Sport Kind 1','Kinder','Kind 1','expense'), ('c_ta','Tanken','Auto','Familie','expense'),
 ('c_et','ETF','Sparen','Familie','savings'),
 ('c_tg','Trading Gewinne','Trading','Ich','tradingGain'), ('c_tl','Trading Verluste','Trading','Ich','tradingLoss')]
CT = {c[0]: c for c in CATS}
XFER = '_xfer'
ACC_G, ACC_T = 'a_giro', 'a_tages'
IBAN_G = 'DE02100100100006820101'  # well-known public test IBAN (no real account)

E = []  # [date, catId, amount, note, acct, pm]
def add(d, c, a, note='', acct=ACC_G, pm=''): E.append([d, c, f'{D(str(a)):.2f}', note, acct, pm])
FOOD = [D('142.37'), D('98.15'), D('121.80'), D('87.44')]
for i, m in enumerate(mrange('2025-01', '2026-11')):
    y = m[:4]; last = days_in(m); nov = m == CUR
    def ok(day): return not nov or day <= 14
    sal = D('4350.00') if m >= '2026-04' else D('4200.00')
    if m != CUR:
        if m == '2026-10': add('2026-11-02', 'c_gi', sal, 'Gehalt 10-2026', pm='2026-10')   # paid late: counts for October
        else: add(f'{m}-28', 'c_gi', sal, f'Gehalt {m[5:7]}-{y}')
        add(f'{m}-{last}', 'c_gp', '2100.00', 'Gehalt Partner')
    if m[5:7] == '06': add(f'{m}-28', 'c_gi', '1500.00', 'Bonus')
    add(f'{m}-10', 'c_kg', '255.00' if y == '2025' else '259.00', 'Familienkasse')
    add(f'{m}-01', 'c_hy', '1500.00', 'Darlehen Rate')
    if ok(15): add(f'{m}-15', 'c_st', '95.00' if y == '2025' else '102.00', 'Stadtwerke')
    f = D(1) + D(i) * D('0.045') + D(i % 3) / 100   # groceries get more expensive over time
    for k, day in enumerate([3, 10, 17, 24]):
        if ok(day): add(f'{m}-{day:02d}', 'c_le', (FOOD[k] * f).quantize(D('0.01'), ROUND_HALF_UP), 'Einkauf', acct=ACC_G if day != 24 else '')
    if ok(12): add(f'{m}-12', 'c_tv', '19.99' if m >= '2026-03' else '17.99', 'Streaming')
    if ok(20): add(f'{m}-20', 'c_ta', max(60, 230 - 7 * i), 'Tankstelle')   # fuel gets cheaper (falling trend)
    add(f'{m}-05', 'c_sk', '55.00' if m >= '2026-01' else '45.00', 'Tennisverein')
    add(f'{m}-02', 'c_et', '600.00' if m >= '2026-04' else '500.00', 'Sparplan')
add('2025-08-04', 'c_ur', '2400.00', 'Sommerurlaub'); add('2026-08-03', 'c_ur', '2650.00', 'Sommerurlaub'); add('2026-02-14', 'c_ur', '380.00', 'Skiwochenende')
add('2025-09-08', 'c_sk', '120.00', 'Jahresbeitrag')
for d, a in [('2025-06-16', '40.00'), ('2025-12-09', '40.00'), ('2026-01-20', '100.00'), ('2026-04-08', '13.30'), ('2026-05-12', '40.00')]: add(d, 'c_kk', a, 'Erstattung Krankenkasse')   # only now and then
add('2025-05-20', 'c_tg', '340.50', 'Verkauf Aktie'); add('2025-11-18', 'c_tl', '120.25', 'Verkauf Aktie')
add('2026-03-09', 'c_tg', '89.90', 'Verkauf Aktie'); add('2026-07-21', 'c_tl', '410.00', 'Verkauf Aktie')
for d, a in [('2025-03-15', '1000.00'), ('2026-06-20', '2000.00')]:
    add(d, XFER, '-' + a, 'Umbuchung Tagesgeld', acct=ACC_G); add(d, XFER, a, 'Umbuchung vom Girokonto', acct=ACC_T)
E.sort(key=lambda e: (e[0], e[1]))

ACCOUNTS = [
 {'id': ACC_G, 'name': 'Girokonto', 'kind': 'checking', 'person': 'Familie', 'iban': IBAN_G, 'bal': {'d': '2026-06-30', 'v': 8421.37}},
 {'id': ACC_T, 'name': 'Tagesgeld', 'kind': 'savings', 'person': 'Familie', 'iban': '', 'bal': {'d': '2025-01-01', 'v': 10000.00}}]
ASSETS = [
 {'id': 'x_depot', 'name': 'ETF-Depot', 'kind': 'depot', 'person': 'Ich', 'vals': [{'d': '2025-01-01', 'v': 20000}, {'d': '2025-12-31', 'v': 27500}, {'d': '2026-06-30', 'v': 31200}, {'d': '2026-10-31', 'v': 33850.40}]},
 {'id': 'x_haus', 'name': 'Haus', 'kind': 'property', 'person': 'Familie', 'vals': [{'d': '2024-01-01', 'v': 520000}]},
 {'id': 'x_auto', 'name': 'Auto', 'kind': 'vehicle', 'person': 'Familie', 'vals': [{'d': '2025-01-01', 'v': 28000}, {'d': '2026-01-01', 'v': 24500}]},
 {'id': 'x_eltern', 'name': 'Privatkredit Eltern', 'kind': 'debt', 'person': 'Familie', 'vals': [{'d': '2025-06-01', 'v': 6000}, {'d': '2026-06-01', 'v': 4000}]}]
LOAN = {'id': 'l_haus', 'name': 'Baufinanzierung', 'lender': 'Testbank', 'person': 'Familie', 'principal': 300000, 'rate': 3.5, 'start': '2024-01', 'payment': 1500,
        'repay': 0, 'fixedUntil': '2033-12', 'followRate': 4.5, 'specialMax': 15000, 'specials': [{'d': '2025-12', 'a': 10000}], 'catId': 'c_hy'}

# ---------- independent calculations ----------
def em(e): return e[5] or e[0][:7]
def typ(e): return 'transfer' if e[1] == XFER else CT[e[1]][4]
def agg(months, groups=None, cut=None, ents=None):
    """ents = other entries than the test household; cut = (month, date): leave out what counts for a later month, or for that month but was booked after that date"""
    ms = set(months); per = {m: {t: D(0) for t in ['income','expense','savings','tradingGain','tradingLoss']} for m in months}
    grpv = {}; cat = {}; person = {}
    for e in (E if ents is None else ents):
        m = em(e)
        if m not in ms or e[1] == XFER: continue
        if cut and (m > cut[0] or (m == cut[0] and e[0] > cut[1])): continue
        c = CT[e[1]]
        if groups and c[2] not in groups: continue
        a = D(e[2]); per[m][c[4]] += a
        g = grpv.setdefault(c[2], {'kind': 'trading' if c[4] in ('tradingGain','tradingLoss') else c[4], 'v': {k: D(0) for k in months}})
        g['v'][m] += -a if c[4] == 'tradingLoss' else a
        cat.setdefault(c[0], {k: D(0) for k in months})[m] += a
        if c[4] == 'expense': person.setdefault(c[3], {k: D(0) for k in months})[m] += a
    ser = {t: [per[m][t] for m in months] for t in per[months[0]]}
    ser['trading'] = [per[m]['tradingGain'] - per[m]['tradingLoss'] for m in months]
    ser['cash'] = [per[m]['income'] - per[m]['expense'] - per[m]['savings'] for m in months]   # left over: without securities
    tot = {k: sum(ser[k], D(0)) for k in ['income','expense','savings','trading','cash']}
    tot['rate'] = (tot['savings'] / tot['income'] * 100) if tot['income'] > 0 else None
    return {'months': months, 'ser': ser, 'tot': tot, 'group': grpv, 'cat': cat, 'person': person}

# a month counts as complete when it lies before the current month
def done(vals, months): return [v for v, m in zip(vals, months) if m < CUR]
def avgm(vals, months):
    """average per month over the complete months (all months if none is complete yet)"""
    d = done(vals, months)
    return sum(d, D(0)) / len(d) if d else sum(vals, D(0)) / len(vals)
def prevcut(months, L):
    """the period before, compared up to the same day when the current period isn't over yet"""
    pm = [addm(m, -L) for m in months]
    if not any(m >= CUR for m in months): return pm, None
    cm = addm(CUR, -L); cd = f'{cm}-{min(int(TODAY[8:]), days_in(cm)):02d}'
    return pm, (cm, cd)
def covered(pm):
    """the app compares only when the period before is fully covered by data (data that starts inside it makes % meaningless)"""
    first = min(em(e) for e in E); have = len([m for m in pm if m >= first])
    return have == len(pm), have, first
def nocmp(pm):
    ok, have, first = covered(pm)
    return T(f'Kein Vergleich: Ihre Daten beginnen erst {mlabel(first, True)} – der Zeitraum davor hat nur für {have} von {len(pm)} Monaten Daten.', f'No comparison: your data starts in {mlabel(first, True)}, so the period before has data for only {have} of {len(pm)} months.') if have else T('Kein Vergleich: Für die Vorperiode gibt es noch keine Daten.', 'No comparison: there is no data yet for the period before.')
def trend(vals, months):
    v = [float(x) for x in done(vals, months)]; partial = len(v) < len(vals); n = len(v)
    if n < 3: return None
    nz = len([x for x in v if abs(x) > 0.004])
    if not nz: return None
    if nz < 2 or nz * 2 < n: return {'irr': True, 'partial': partial}
    s = median([(v[j] - v[i]) / (j - i) for i in range(n) for j in range(i + 1, n)])
    mean = sum(v) / n; b0 = mean - s * (n - 1) / 2; ma = sum(abs(x) for x in v) / n
    pct = s / ma * 100
    assert abs(abs(pct) - 2) > 0.05, ('trend too close to the threshold', pct)
    return {'pct': pct, 'dir': 'up' if pct > 2 else 'down' if pct < -2 else 'flat', 'partial': partial, 'slope': s, 'b0': b0}
def badge(t, good_up):
    if not t: return {'text': T('zu wenig Daten', 'not enough data'), 'cls': 'neu'}
    if t.get('irr'): return {'text': T('Kommt nicht jeden Monat', 'Not every month') + ('*' if t['partial'] else ''), 'cls': 'neu'}
    lbl = {'up': T('Steigend', 'Rising'), 'down': T('Fallend', 'Falling'), 'flat': T('Stabil', 'Stable')}[t['dir']]; ar = {'up': '↗', 'down': '↘', 'flat': '→'}[t['dir']]
    return {'text': f"{ar} {lbl} {'+' if t['pct'] > 0 else ''}{nf1(t['pct'])}%/{T('Mon.', 'mo')}{'*' if t['partial'] else ''}", 'cls': 'neu'}
def delta(cur, prev, good_up, pp=False):
    if prev is None: return '–'
    cur, prev = float(cur), float(prev)
    if pp:
        d = cur - prev
        if abs(d) < .05: return T('±0 Pp.', '±0 pp')
        return f"{'▲' if d > 0 else '▼'} {nf1(abs(d))} {T('Pp.', 'pp')}"
    if not prev: return T('neu', 'new')
    p = (cur - prev) / abs(prev) * 100
    if abs(p) < .5: return '±0%'
    return f"{'▲' if p > 0 else '▼'} {nf1(abs(p))}%"
def dmy(d): return f'{d[8:10]}.{d[5:7]}.{d[:4]}'

def build():
    """all expected values for the current language (LANG); numbers are the same in both languages, only words and month names differ"""
    X = {'today': TODAY}
    # overview, 12 months
    M12 = mrange(addm(CUR, -11), CUR); P12, CUT12 = prevcut(M12, 12)
    A, P = agg(M12), agg(P12, cut=CUT12)
    C12 = covered(P12)[0]
    def kpiset(A, P, cov):
        dl = (lambda *a, **k: delta(*a, **k)) if cov else (lambda *a, **k: '–')
        return {
      T('Einnahmen', 'Income'): [money(A['tot']['income']), dl(A['tot']['income'], P['tot']['income'], True)],
      T('Ausgaben', 'Expenses'): [money(A['tot']['expense']), dl(A['tot']['expense'], P['tot']['expense'], False)],
      T('Sparen', 'Savings'): [money(A['tot']['savings']), dl(A['tot']['savings'], P['tot']['savings'], True)],
      T('Wertpapiere (netto)', 'Securities (net)'): [money(A['tot']['trading']), dl(A['tot']['trading'], P['tot']['trading'], True)],
      T('Übrig', 'Left over'): [money(A['tot']['cash']), dl(A['tot']['cash'], P['tot']['cash'], True)],
      T('Sparquote', 'Savings rate'): [nf1(A['tot']['rate']) + ' %', dl(A['tot']['rate'] or 0, P['tot']['rate'], True, True)]}
    X['p12'] = {'months': M12, 'label': f'{mlabel(M12[0], True)} – {mlabel(M12[-1], True)} · ' + T('12 Monate', '12 months'),
     'kpi': kpiset(A, P, C12), 'cmp': C12, 'noCmp': '' if C12 else nocmp(P12),
     'series': {k: [float(x) for x in A['ser'][k]] for k in ['income','expense','savings','cash']},
     'tip': [{'label': mlabel(m, True) + (T(' · läuft noch', ' · in progress') if m == CUR else ''), T('Einnahmen', 'Income'): money(A['ser']['income'][i]), T('Ausgaben', 'Expenses'): money(A['ser']['expense'][i]), T('Sparen', 'Savings'): money(A['ser']['savings'][i]), T('Übrig', 'Left over'): money(A['ser']['cash'][i])} for i, m in enumerate(M12)]}
    order = []
    for c in CATS:
        if c[2] not in order: order.append(c[2])
    exp_groups = [g for g in order if g in A['group'] and A['group'][g]['kind'] == 'expense']
    gtot = {g: sum(A['group'][g]['v'].values(), D(0)) for g in exp_groups}
    X['p12']['donut'] = {'total': money(A['tot']['expense']), 'items': sorted([{'name': g, 'share': float(gtot[g] / A['tot']['expense'])} for g in exp_groups if gtot[g] > 0], key=lambda x: -x['share'])}
    X['p12']['groupAvg'] = {g: money(avgm([A['group'][g]['v'][m] for m in M12], M12)) for g in exp_groups}
    X['p12']['stack'] = [float(x) for x in A['ser']['expense']]
    korder = {'income': 0, 'expense': 1, 'savings': 2, 'trading': 3}
    rows = []; lastI = len(done(M12, M12)) - 1
    for g in sorted([g for g in order if g in A['group']], key=lambda g: korder[A['group'][g]['kind']]):
        G = A['group'][g]; v = [G['v'][m] for m in M12]; tot = sum(v, D(0))
        rows.append({'name': g, 'total': money(tot), 'avg': money(avgm(v, M12)), 'last': money(v[lastI]), 'badge': badge(trend(v, M12), G['kind'] != 'expense')})
    X['p12']['trends'] = rows
    top = sorted([(c, sum(A['cat'][c].values(), D(0))) for c in A['cat'] if CT[c][4] == 'expense'], key=lambda x: -x[1])[:8]
    X['p12']['top'] = [{'name': CT[c][1], 'total': money(v), 'avg': money(avgm([A['cat'][c][m] for m in M12], M12))} for c, v in top if v > 0]

    # home screen: the newest month with data (income, expenses, left over, saved, securities) compared with the month before
    MN = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']
    ME = ['January','February','March','April','May','June','July','August','September','October','November','December']
    mname = lambda k: (ME if LANG == 'en' else MN)[int(k[5:7]) - 1]
    def home(m):
        pm, cut = prevcut([m], 1); Am, Pm = agg([m]), agg(pm, cut=cut)
        f = lambda k, up: [money(Am['tot'][k]), delta(Am['tot'][k], Pm['tot'][k], up)]
        cmp = T(f'im Vergleich zum {mname(pm[0])}', f'compared with {mname(pm[0])}') + (T(f' (bis {dmy(cut[1])})', f' (up to {dmy(cut[1])})') if cut else '')
        return {'m': m, 'title': f'{mname(m)} {m[:4]}' + (T(' · läuft noch', ' · in progress') if m == CUR else ''), 'income': f('income', True), 'expense': f('expense', False), 'cash': f('cash', True),
                'savings': money(Am['tot']['savings']), 'trading': money(Am['tot']['trading']) if Am['tot']['trading'] else '', 'cmp': cmp}
    X['home'] = {'now': home(CUR), 'oct': home('2026-10'), 'jul': home('2026-07')}
    assert X['home']['jul']['trading'] and not X['home']['now']['trading']

    # "left over" is income - expenses - savings, without securities: the worked examples of docs/specs/001 (months A to D),
    # plus month E, where a gain and a loss cancel out
    LM = {'A': ('2026-06', 4000, 3000, 500, [('c_tg', 300)], 500), 'B': ('2026-07', 4000, 3000, 500, [('c_tl', 200)], 500), 'C': ('2026-08', 4000, 3000, 500, [], 500),
          'D': ('2026-09', 4000, 3400, 900, [('c_tg', 300)], -300), 'E': ('2026-10', 4000, 3000, 500, [('c_tg', 50), ('c_tl', 50)], 500)}
    LE = []
    for m, inc_, exp_, sav_, sec_, _ in LM.values():
        for day, c, a in [('01', 'c_gi', inc_), ('03', 'c_hy', exp_), ('05', 'c_et', sav_)] + [('20', c, a) for c, a in sec_]: LE.append([f'{m}-{day}', c, f'{a}.00', 'Beispiel', '', ''])
    sg = lambda v: ('+ ' if v >= 0 else '− ') + money(abs(v))
    def left(ms):
        A = agg(ms, ents=LE); t = A['tot']
        return {'months': ms, 'cash': money(t['cash']), 'trading': money(t['trading']), 'box': [sg(t['income']), sg(-t['expense']), sg(-t['savings']), money(t['cash'])],
                'note': T('Nicht enthalten: Wertpapiere ', 'Not included: securities ') + sg(t['trading']) if t['trading'] else '',
                'series': [float(v) for v in A['ser']['cash']], 'avg': money(sum(A['ser']['cash'], D(0)) / len(ms)), 'minus': [[mlabel(m, True), money(v)] for m, v in zip(ms, A['ser']['cash']) if v < 0],
                'cats': sorted({CT[e[1]][1] for e in LE if e[0][:7] in ms and CT[e[1]][4] in ('income', 'expense', 'savings')}), 'n': len([e for e in LE if e[0][:7] in ms and CT[e[1]][4] in ('income', 'expense', 'savings')])}
    X['left'] = {'entries': [dict(id=f'lo{i:02d}', date=e[0], catId=e[1], amount=float(e[2]), note=e[3]) for i, e in enumerate(LE)], 'month': {}, 'period': {}}
    for i, (k, v) in enumerate(LM.items()):
        o = left([v[0]]); assert o['cash'] == money(v[5]), (k, o)
        cv = [agg([x[0]], ents=LE)['tot']['cash'] for x in LM.values()]; o['delta'] = delta(cv[i], cv[i - 1], True) if i else ''
        X['left']['month'][k] = o
    for k in ('AB', 'ABCDE'): X['left']['period'][k] = left([LM[c][0] for c in k])
    assert X['left']['period']['AB']['cash'] == '1.000 €' and X['left']['period']['AB']['trading'] == '100 €'
    X['left']['help'] = T('Übrig = Einnahmen − Ausgaben − Gespart. „Gespart“ ist, was in Spar-Kategorien floss: eingezahlt minus entnommen. Gewinne und Verluste aus Wertpapieren zählen nicht mit. Wenn Sie einen Gewinn sparen, kann „Übrig“ deshalb ins Minus gehen, obwohl nichts fehlt.',
                          'Left over = income − expenses − saved. “Saved” is what went into savings categories, paid in minus taken out. Securities gains and losses are not counted. So if you save a gain, “Left over” can go below zero although nothing is missing.')
    X['left']['formula'] = T('Einnahmen − Ausgaben − Sparen = Übrig', 'Income − expenses − savings = left over')

    # analytics: drill-downs
    def drill(months, pick, good_up, L=None, sub=None):
        A = agg(months); v = pick(A); tot = sum(v, D(0)); vf = [float(x) for x in v]
        live = [i for i, m in enumerate(months) if m <= CUR]; dn = [i for i, m in enumerate(months) if m < CUR] or live
        t = trend(v, months)
        mx = max(live, key=lambda i: (v[i], -i)); mn = min(dn, key=lambda i: (v[i], i))
        tl = lambda i: mlabel(months[i], True) + (T(' · läuft noch', ' · in progress') if months[i] == CUR else '')
        avg = sum((vf[i] for i in dn), 0.0) / len(dn)
        st = {T('Summe', 'Total'): [money(tot), sub or f'{len(months)} ' + T('Monate', 'months')], T('Ø pro Monat', 'Ø per month'): [money(avgm(v, months)), T('ohne laufenden Monat', 'without the current month') if len(dn) < len(months) else ''],
              T('Höchster Wert', 'Highest'): [money(v[mx]), tl(mx)], T('Niedrigster Wert', 'Lowest'): [money(v[mn]), tl(mn)], 'Trend': badge(t, good_up)['text']}
        if L:
            pm, cut = prevcut(months, L); key = 'income' if good_up else 'expense'; pv = agg(pm, cut=cut)['tot'][key]
            st[T('Zeitraum davor', 'Period before')] = [money(pv), delta(tot, pv, good_up) + (T(' · bis ', ' · up to ') + dmy(cut[1]) if cut else '')]
        out = {'values': vf, 'avg': avg, 'nd': len(dn), 'stats': st, 'trendLine': bool(t and not t.get('irr'))}
        if out['trendLine']: out['trendStart'] = t['b0']; out['trendEnd'] = t['b0'] + t['slope'] * (len(months) - 1)
        return out
    X['drillExp12'] = drill(M12, lambda A: A['ser']['expense'], False, 12 if C12 else None)
    M6 = mrange(addm(CUR, -5), CUR)
    P6, CUT6 = prevcut(M6, 6); A6, PA6 = agg(M6), agg(P6, cut=CUT6)
    X['p6'] = {'kpi': kpiset(A6, PA6, covered(P6)[0]), 'cmp': covered(P6)[0], 'cut': dmy(CUT6[1]) if CUT6 else ''}
    # detail page "Ausgaben", 6 months: biggest changes per category compared with the period before (up to the same day)
    dv = []
    for c in set(list(A6['cat'].keys()) + list(PA6['cat'].keys())):
        if CT[c][4] != 'expense': continue
        cv = sum(A6['cat'].get(c, {}).values(), D(0)); pv = sum(PA6['cat'].get(c, {}).values(), D(0)); d = cv - pv
        if abs(d) >= 1: dv.append((abs(d), CT[c][1], pv, cv, d))
    dv.sort(key=lambda x: -x[0])
    X['p6']['drv'] = [{'name': n, 'from': money(pv), 'to': money(cv), 'd': ('▲ ' if d > 0 else '▼ ') + money(abs(d))} for _, n, pv, cv, d in dv[:7]]
    X['p6']['expRaw'] = float(A6['tot']['expense'])
    X['drillInc6'] = drill(M6, lambda A: A['ser']['income'], True, 6)
    X['drillInc6']['label'] = f'{mlabel(M6[0], True)} – {mlabel(M6[-1], True)} · ' + T('6 Monate', '6 months')
    M24 = mrange(addm(CUR, -23), CUR)
    X['drillSparse'] = drill(M24, lambda A: [A['cat'].get('c_kk', {}).get(m, D(0)) for m in M24], True, sub='Erstattungen · Familie')
    X['drillSparse']['label'] = f'{mlabel(M24[0], True)} – {mlabel(M24[-1], True)} · ' + T('24 Monate', '24 months')
    MY = mrange('2026-01', '2026-12')
    X['drillYear'] = drill(MY, lambda A: A['ser']['expense'], False, 12)
    X['drillYear']['label'] = T('Jahre 2026 · 12 Monate', 'Years 2026 · 12 months')
    pp = A['person']; pt = {p: sum(pp[p].values(), D(0)) for p in pp}
    X['p12']['persons'] = {p: [money(pt[p]), nf1(pt[p] / A['tot']['expense'] * 100) + '% · Ø ' + money(avgm([pp[p][m] for m in M12], M12))] for p in pt}
    X['p12']['heat'] = {'cat': 'Lebensmittel', 'month': mlabel('2026-10', True), 'value': money(A['cat']['c_le']['2026-10'])}
    # group filter: only "Wohnen"
    AW = agg(M12, groups={'Wohnen'}); X['wohnenExpense'] = money(AW['tot']['expense'])
    # year over year table: average monthly expenses over the complete months
    yoy = []
    for y in ['2025', '2026']:
        My = mrange(f'{y}-01', f'{y}-12'); Ay = agg(My); acts = {em(e) for e in E if em(e).startswith(y + '-')}; dact = [m for m in acts if m < CUR]
        av = (sum((Ay['ser']['expense'][My.index(m)] for m in dact), D(0)) / len(dact)) if dact else Ay['tot']['expense'] / (len(acts) or 1)
        yoy.append({'y': y, 'cells': [money(Ay['tot']['income']), money(Ay['tot']['expense']), money(Ay['tot']['savings']), money(Ay['tot']['trading']), money(Ay['tot']['cash']), nf1(Ay['tot']['rate']) + ' %', money(av)], 'avg': av})
    for i, r in enumerate(yoy):
        r['cells'].append(delta(r['avg'], yoy[i - 1]['avg'], False) if i else '–')
    for r in yoy: del r['avg']
    X['yoy'] = yoy
    # entries list for October 2026
    octe = [e for e in E if em(e) == '2026-10']
    TT = {t: sum((D(e[2]) for e in octe if e[1] != XFER and CT[e[1]][4] == t), D(0)) for t in ['income', 'expense', 'savings']}
    X['octList'] = {'count': len(octe), 'income': money2(TT['income']), 'expense': money2(TT['expense']), 'savings': money2(TT['savings']),
      'expensePlus1234': money2(TT['expense'] + D('12.34')), 'expensePlus20': money2(TT['expense'] + D('20'))}

    # ---------- wealth ----------
    def mov(e):
        t = typ(e); a = D(e[2])
        return a if t in ('transfer', 'income', 'tradingGain') else -a
    MOVES = {}
    for e in E:
        if e[4]: MOVES.setdefault(e[4], []).append((e[0], mov(e)))
    def acct_start(a):
        ds = [a['bal']['d']] + [d for d, _ in MOVES.get(a['id'], [])]
        return min(ds)
    def acct_bal(a, d):
        v = D(str(a['bal']['v']))
        for x, m in MOVES.get(a['id'], []):
            if a['bal']['d'] < x <= d: v += m
            elif d < x <= a['bal']['d']: v -= m
        return v
    def asset_val(x, d):
        v = None
        for s in x['vals']:
            if s['d'] <= d: v = D(str(s['v']))
        return v
    def schedule(l, annual=None, month=12, frm='0000-00', follow=None):
        r0 = D(str(l['rate'])); fr = D(str(follow if follow is not None else l.get('followRate', l['rate'])))  # % per year
        pay = D(str(l['payment'])); sp = {}
        for s in l['specials']: sp[s['d']] = sp.get(s['d'], D(0)) + D(str(s['a']))
        bal = D(str(l['principal'])); k = l['start']; rows = []; ti = D(0)
        while bal > 0 and len(rows) < 720:
            r = fr if l['fixedUntil'] and k > l['fixedUntil'] else r0
            it = (bal * r / 1200).quantize(D('0.01'), ROUND_HALF_UP)  # exact: balance × rate / 12 months / 100
            pr = min(max(pay - it, D(0)), bal); bal -= pr
            s = sp.get(k, D(0))
            if annual and k >= frm and int(k[5:]) == month: s += D(str(annual))
            s = min(s, bal); bal -= s
            rows.append({'m': k, 'int': it, 'pr': pr, 'sp': s, 'bal': bal}); ti += it; k = addm(k, 1)
        return {'rows': rows, 'totI': ti, 'end': rows[-1]['m']}
    def loan_bal(l, sc, m):
        if m < l['start']: return D(0)
        if m > sc['rows'][-1]['m']: return D(0)
        b = D(str(l['principal']))
        for r in sc['rows']:
            if r['m'] > m: break
            b = r['bal']
        return b
    SC = schedule(LOAN)
    def loan_bal_day(l, sc, d):
        """remaining debt after the last payment due by day d (without a bank plan a payment is due on the last day of its month)"""
        if d < l['start'] + '-01': return D(0)
        b = D(str(l['principal']))
        for r in sc['rows']:
            if (r.get('d') or eom(r['m'])) > d: break
            b = r['bal']
        return b
    def networth(d):
        assets = D(0); debts = D(0)
        for a in ACCOUNTS:
            if d < acct_start(a): continue
            b = acct_bal(a, d)
            if b >= 0: assets += b
            else: debts += -b
        for x in ASSETS:
            v = asset_val(x, d)
            if v is None: continue
            if x['kind'] == 'debt': debts += v
            else: assets += v
        b = loan_bal_day(LOAN, SC, d)
        if b > 0: debts += b
        return {'assets': assets, 'debts': debts, 'net': assets - debts}
    now = networth(TODAY); ago = networth('2025-11-15'); ch = now['net'] - ago['net']
    X['wealth'] = {'kpi': {T('Nettovermögen', 'Net worth'): [money(now['net']), ('▲ ' if ch >= 0 else '▼ ') + money(abs(ch))], T('Vermögen', 'Assets'): money(now['assets']), T('Schulden', 'Debts'): money(now['debts']),
                   T('Schulden-Anteil', 'Share of debt'): nf1(now['debts'] / now['assets'] * 100) + ' %'},
                   'accounts': {a['name']: money2(acct_bal(a, TODAY)) for a in ACCOUNTS},
                   'moves': {a['name']: len(MOVES.get(a['id'], [])) for a in ACCOUNTS}}
    nwm = mrange('2024-01', CUR)
    X['wealth']['nw'] = [float(networth(TODAY if m == CUR else eom(m))['net']) for m in nwm]
    X['wealth']['nwTip'] = {'i': nwm.index('2025-12'), 'label': mlabel('2025-12', True), 'net': money(networth(eom('2025-12'))['net'])}
    X['wealth']['assets'] = {x['name']: ('-' if x['kind'] == 'debt' else '') + money2(asset_val(x, TODAY)) for x in ASSETS}
    b_now = loan_bal_day(LOAN, SC, TODAY); b_fix = loan_bal(LOAN, SC, LOAN['fixedUntil'])
    paidI = sum((r['int'] for r in SC['rows'] if eom(r['m']) <= TODAY), D(0))
    alt = schedule(LOAN, annual=LOAN['specialMax'], month=12, frm=CUR, follow=LOAN['followRate'])
    saved = SC['totI'] - alt['totI']; mo = len(SC['rows']) - len(alt['rows'])
    y25 = [r for r in SC['rows'] if r['m'].startswith('2025')]
    X['loan'] = {'remaining': money(b_now), 'fixedBal': money(b_fix), 'end': mlabel(SC['end'], True), 'pay': money2(LOAN['payment']),
      'stats': {T('Restschuld heute', 'Remaining today'): money(b_now), T('Monatliche Rate', 'Monthly payment'): money2(LOAN['payment']), T('Bisher getilgt', 'Repaid so far'): money(D(LOAN['principal']) - b_now), T('Bisher gezahlte Zinsen', 'Interest paid so far'): money(paidI),
                T('Ende Zinsbindung', 'End of fixed rate'): mlabel(LOAN['fixedUntil'], True), T('Abbezahlt', 'Paid off'): mlabel(SC['end'], True)},
      'y2025': [money(sum((r['int'] for r in y25), D(0))), money(sum((r['pr'] for r in y25), D(0))), money(sum((r['sp'] for r in y25), D(0))), money(y25[-1]['bal'])],
      'first': [str(SC['rows'][0]['int']), str(SC['rows'][0]['pr']), str(SC['rows'][0]['bal'])],
      'scenario': {'end': mlabel(alt['end'], True), 'earlier': T(f'{mo // 12} Jahre {mo % 12} Monate früher', f'{mo // 12} years {mo % 12} months earlier'), 'totI': money(alt['totI']), 'saves': money(saved), 'fixed': money(loan_bal(LOAN, alt, LOAN['fixedUntil']))},
      'rows': [[r['m'], str(r['int']), str(r['pr']), str(r['sp']), str(r['bal'])] for r in SC['rows']]}
    X['checkBal'] = money2(acct_bal(ACCOUNTS[0], TODAY))
    X['afterImport'] = money2(acct_bal(ACCOUNTS[0], TODAY) + D('-54.32') + D('-61.20') + D('-300.00') + D('-39.95'))
    X['checkBalRaw'] = f"{acct_bal(ACCOUNTS[0], TODAY):.2f}".replace('.', ',')
    X['checkBalPlus10'] = f"{acct_bal(ACCOUNTS[0], TODAY) + 10:.2f}".replace('.', ',')

    # ---------- "Was wir sehen" (observations), computed independently from the fixture ----------
    import re as _re
    STOPW = {'gmbh','ag','kg','co','und','ev','mbh','se','sa','sarl','gbr','ohg','inc','ltd','the','der','die','das','et','cie','sca','ug'}
    def normkey(v): return _re.sub(r'\s+', ' ', _re.sub(r'[^a-z0-9äöüß&+]+', ' ', str(v).lower())).strip()
    def keyof(p):
        t = [w for w in normkey(p).split(' ') if w]; ix = [i for i, w in enumerate(t) if len(w) > 1 and not _re.search(r'\d', w) and w not in STOPW]
        return ' '.join(t[ix[0]:ix[min(1, len(ix) - 1)] + 1])[:60] if ix else ''
    def payee(e): return _re.sub(r'\s{2,}', ' ', _re.sub(r'\b\d{1,2}\s*[/.\-]\s*\d{2,4}\b', '', e[3])).strip()
    def pkey(e): return keyof(payee(e)) or normkey(payee(e))[:40]
    def dayn(d): return date.fromisoformat(d).toordinal()
    def addmd(d, n): m = addm(d[:7], n); return f'{m}-{min(int(d[8:]), days_in(m)):02d}'
    def mv(e):
        t = CT[e[1]][4]; a = D(e[2]); return a if t in ('income', 'tradingGain') else -a
    FIRST = min(em(e) for e in E); LASTD = max(e[0] for e in E)
    def recurring():
        g = {}
        for e in E:
            if e[1] == XFER: continue
            k = pkey(e)
            if not k: continue
            m = mv(e); g.setdefault(k + '|' + ('in' if m > 0 else 'out') + '|' + CT[e[1]][4], []).append((e, m))
        out = []
        for key, L in g.items():
            if len(L) < 3: continue
            L = sorted(L, key=lambda x: x[0][0]); ds = []
            for x in L:
                if x[0][0] not in ds: ds.append(x[0][0])
            if len(ds) < 3: continue
            iv = [dayn(ds[i]) - dayn(ds[i - 1]) for i in range(1, len(ds))]; l6 = iv[-6:]; mi = median(l6)
            R = (1, 8, 12, 'm') if 25 <= mi <= 36 else (3, 15, 4, 'q') if 80 <= mi <= 100 else (12, 25, 1, 'y') if 340 <= mi <= 390 else None
            if not R: continue
            nom = 30.4 if R[0] == 1 else 91.3 if R[0] == 3 else 365.2
            if len([d for d in l6 if abs(d - nom) <= R[1]]) < math.ceil(len(l6) * 0.7): continue
            am = [abs(x[1]) for x in L[-6:]]; md = median(am)
            if len([a for a in am if abs(a - md) <= max(D('0.5'), md * D('0.1'))]) < math.ceil(len(am) * 2 / 3): continue
            lx = L[-1]; chg = None
            for i in range(len(L) - 1, 0, -1):
                a = abs(L[i][1]); b = abs(L[i - 1][1])
                if abs(a - b) >= D('0.5') and abs(a - b) / b >= D('0.01'): chg = (b, a, L[i][0][0]); break
            out.append({'payee': payee(lx[0]), 'cat': lx[0][1], 'type': CT[lx[0][1]][4], 'dir': 'in' if lx[1] > 0 else 'out', 'r': R[3], 'step': R[0], 'f': R[2], 'last': lx[0][0], 'amt': abs(lx[1]), 'next': addmd(lx[0][0], R[0]), 'chg': chg, 'yearly': abs(lx[1]) * R[2]})
        return out
    REC = recurring(); INS = {}
    outs = [r for r in REC if r['dir'] == 'out' and r['type'] == 'expense']; mon = sum((r['yearly'] for r in outs), D(0)) / 12
    INS['rec'] = [T(f'{len(outs)} regelmäßige Zahlungen: {money(mon)} pro Monat', f'{len(outs)} regular payments: {money(mon)} per month'), T(f'Zusammen {money(mon * 12)} im Jahr', f'Together {money(mon * 12)} a year')]
    lim = (date.fromisoformat(TODAY) - timedelta(days=366)).isoformat()
    CH = sorted([r for r in REC if r['chg'] and r['chg'][2] >= lim], key=lambda r: r['chg'][2], reverse=True)
    INS['chg'] = [T(f'{len(CH)} regelmäßige Beträge haben sich in den letzten 12 Monaten geändert', f'{len(CH)} regular amounts changed in the last 12 months'), ' · '.join(f"{r['payee']} {money2(r['chg'][0])} → {money2(r['chg'][1])} ({T('seit', 'since')} {dmy(r['chg'][2])})" for r in CH[:6])]
    def msum(ms):
        by = {m: {'income': D(0), 'expense': D(0), 'savings': D(0), 'trading': D(0), 'n': 0} for m in ms}; cat = {m: {} for m in ms}
        for e in E:
            m = em(e)
            if m not in by or e[1] == XFER: continue
            t = CT[e[1]][4]; v = D(e[2]); o = by[m]; o['n'] += 1
            if t == 'tradingGain': o['trading'] += v
            elif t == 'tradingLoss': o['trading'] -= v
            else: o[t] += v
            if t == 'expense': cat[m][e[1]] = cat[m].get(e[1], D(0)) + v
        return by, cat
    LM = addm(CUR, -1); hist = [m for m in mrange(addm(LM, -12), addm(LM, -1)) if m >= FIRST]; by, cat = msum([LM] + hist); hm = [m for m in hist if by[m]['n']]
    ae = sum((by[m]['expense'] for m in hm), D(0)) / len(hm); ai = sum((by[m]['income'] for m in hm), D(0)) / len(hm); ex = by[LM]['expense']; inc = by[LM]['income']; pe = float((ex - ae) / ae * 100)
    ids = set(cat[LM]); [ids.update(cat[m]) for m in hm]
    dv = sorted([(cid, cat[LM].get(cid, D(0)) - sum((cat[m].get(cid, D(0)) for m in hm), D(0)) / len(hm)) for cid in ids], key=lambda x: -abs(x[1]))
    dv = [x for x in dv if abs(x[1]) >= 50][:3]
    rng = T('im üblichen Rahmen', 'within your usual range') if abs(pe) < 5 else nf1(abs(pe)) + ' % ' + (T('über', 'above') if pe > 0 else T('unter', 'below')) + T(' Ihrem Durchschnitt', ' your average')
    INS['review'] = [f"{mlabel(LM, True)}: {T('Ausgaben', 'expenses')} {money(ex)} – {rng} ({money(ae)})", T(f'Durchschnitt der {len(hm)} Monate davor. Einnahmen {money(inc)} (Durchschnitt {money(ai)}).', f'Average of the {len(hm)} months before. Income {money(inc)} (average {money(ai)}).') + ((T(' Größte Abweichungen: ', ' Biggest differences: ') + ', '.join(f"{CT[c][1]} {'+' if d > 0 else '−'}{money(abs(d))}" for c, d in dv) + '.') if dv else '')]
    y = CUR[:4]; ytd = mrange(f'{y}-01', CUR); ly = [addm(m, -12) for m in ytd]; covy = ly[0] >= FIRST
    sa = sum((D(e[2]) for e in E if CT.get(e[1], ('', '', '', '', ''))[4] == 'savings' and em(e) in ytd), D(0)); sb = sum((D(e[2]) for e in E if CT.get(e[1], ('', '', '', '', ''))[4] == 'savings' and em(e) in ly), D(0))
    INS['save'] = [T(f'Gespart seit Januar: {money(sa)}', f'Saved since January: {money(sa)}') + (T(f' (gleicher Zeitraum im Vorjahr {money(sb)})', f' (same period last year {money(sb)})') if covy else '')]
    h12 = [m for m in mrange(addm(CUR, -12), addm(CUR, -1)) if m >= FIRST]; b12, _ = msum(h12); hm12 = [m for m in h12 if b12[m]['n']]; ae12 = sum((b12[m]['expense'] for m in hm12), D(0)) / len(hm12)
    sacc = [a for a in ACCOUNTS if a['kind'] == 'savings' and a.get('bal')]; sbal = sum((acct_bal(a, TODAY) for a in sacc), D(0))
    INS['buffer'] = [T(f'Tagesgeld & Sparkonten: {money(sbal)} = {nf1(sbal / ae12)} Monate Ihrer Ausgaben', f'Savings accounts: {money(sbal)} = {nf1(sbal / ae12)} months of your spending'), T(f'Durchschnittliche Ausgaben der letzten {len(hm12)} Monate: {money(ae12)} pro Monat', f'Average spending of the last {len(hm12)} months: {money(ae12)} per month')]
    fx = LOAN['fixedUntil']; ml = (int(fx[:4]) * 12 + int(fx[5:])) - (int(CUR[:4]) * 12 + int(CUR[5:])); yy, mm = divmod(ml, 12)
    ymt = T(f"{str(yy) + (' Jahren' if yy > 1 else ' Jahr') if yy else ''}{' ' if yy and mm else ''}{str(mm) + (' Monat' if mm == 1 else ' Monaten') if mm or not yy else ''}", f"{str(yy) + ' year' + ('s' if yy > 1 else '') if yy else ''}{' ' if yy and mm else ''}{str(mm) + ' month' + ('' if mm == 1 else 's') if mm or not yy else ''}")
    INS['fixed'] = [T(f'Zinsbindung endet {mlabel(fx, True)} – in {ymt}', f'Fixed rate ends {mlabel(fx, True)} – in {ymt}'), T(f"{LOAN['name']}: Restschuld dann {money(loan_bal(LOAN, SC, fx))}.", f"{LOAN['name']}: remaining debt then {money(loan_bal(LOAN, SC, fx))}.")]
    used = sum((D(str(x['a'])) for x in LOAN['specials'] if x['d'].startswith(y)), D(0))
    INS['sp:' + LOAN['id']] = [T(f"Sondertilgung {y}: {money(used)} von {money(LOAN['specialMax'])} genutzt", f"Special repayment {y}: {money(used)} of {money(LOAN['specialMax'])} used")]
    rc = next(r for r in SC['rows'] if r['m'] == CUR); ti, tp = rc['int'], rc['pr']; cr = next((r['m'] for r in SC['rows'] if r['m'] >= CUR and r['pr'] > r['int']), None)
    INS['split'] = [T(f'Von den Kreditraten diesen Monat sind {nf1(ti / (ti + tp) * 100)} % Zinsen und {nf1(tp / (ti + tp) * 100)} % Tilgung', f"Of this month's loan payments {nf1(ti / (ti + tp) * 100)} % is interest, {nf1(tp / (ti + tp) * 100)} % repayment"), T(f'Zinsen {money2(ti)}, Tilgung {money2(tp)}.', f'Interest {money2(ti)}, repayment {money2(tp)}.') + ((' ' + T(f"{LOAN['name']}: Ab {mlabel(cr, True)} ist die Tilgung größer als der Zinsanteil.", f"{LOAN['name']}: repayment overtakes interest from {mlabel(cr, True)}.")) if cr and cr > CUR else '')]
    pv = sum((asset_val(x, TODAY) or 0 for x in ASSETS if x['kind'] == 'property'), 0); debt = loan_bal_day(LOAN, SC, TODAY); dF = loan_bal(LOAN, SC, fx)
    INS['ltv'] = [T(f'Kredite = {nf1(debt / D(pv) * 100)} % des geschätzten Immobilienwerts', f'Loans are {nf1(debt / D(pv) * 100)} % of the estimated property value'), T(f'{money(debt)} Schulden, Immobilie {money(pv)}', f'{money(debt)} debt, property {money(pv)}'), T(f'bei gleichem Wert: {nf1(dF / D(pv) * 100)} %', f'at the same value: {nf1(dF / D(pv) * 100)} %')]
    pms = mrange(addm(CUR, -12), addm(CUR, -1)); tt = {}; lbl = {}
    for e in E:
        if e[1] == XFER or CT[e[1]][4] != 'expense': continue
        k = pkey(e)
        if not k or em(e) not in pms: continue
        tt[k] = tt.get(k, D(0)) + D(e[2]); lbl[k] = payee(e)
    cnt = {}
    for e in E: k = pkey(e); cnt[k] = cnt.get(k, 0) + 1
    TP = sorted([(k, v) for k, v in tt.items() if cnt.get(k, 0) >= 2], key=lambda x: -x[1])[:5]
    INS['payees'] = [T(f'Top-Empfänger der letzten 12 Monate: {lbl[TP[0][0]]} {money(TP[0][1])}', f'Top payees, last 12 months: {lbl[TP[0][0]]} {money(TP[0][1])}'), ' · '.join(f'{lbl[k]} {money(v)}' for k, v in TP)]
    Y = str(int(CUR[:4]) - 1); yb, yc = msum(mrange(f'{Y}-01', f'{Y}-12')); ym = [m for m in yb if yb[m]['n']]; S_ = lambda k: sum((yb[m][k] for m in ym), D(0)); ct = {}
    for m in ym:
        for c2, v in yc[m].items(): ct[c2] = ct.get(c2, D(0)) + v
    top3 = sorted(ct.items(), key=lambda x: -x[1])[:3]
    INS['year'] = [T(f"Rückblick {Y}: Einnahmen {money(S_('income'))}, Ausgaben {money(S_('expense'))}, gespart {money(S_('savings'))}", f"{Y} in review: income {money(S_('income'))}, expenses {money(S_('expense'))}, saved {money(S_('savings'))}"), T(f"Übrig {money(S_('income') - S_('expense') - S_('savings'))}. Größte Ausgaben: ", f"Left over {money(S_('income') - S_('expense') - S_('savings'))}. Biggest expenses: ") + ', '.join(f'{CT[c2][1]} {money(v)}' for c2, v in top3) + '.']
    gacc = [a for a in ACCOUNTS if a['kind'] == 'checking' and a.get('bal')]; gb = sum((acct_bal(a, TODAY) for a in gacc), D(0)); end = (date.fromisoformat(TODAY) + timedelta(days=30)).isoformat(); ev = []
    for r in REC:
        d = r['next']
        while d <= TODAY: d = addmd(d, r['step'])
        while d <= end: ev.append(r['amt'] if r['dir'] == 'in' else -r['amt']); d = addmd(d, r['step'])
    eis = sum((v for v in ev if v > 0), D(0)); eos = -sum((v for v in ev if v < 0), D(0))
    INS['next30'] = [T(f'Nächste 30 Tage: etwa {money(eos)} regelmäßige Zahlungen, {money(eis)} regelmäßige Eingänge', f'Next 30 days: about {money(eos)} regular payments, {money(eis)} regular income'), T(f'Heute {money(gb)} auf ', f'Today {money(gb)} on ') + ', '.join(a['name'] for a in gacc)]
    INS['nw'] = [T(f"Nettovermögen {'+' if ch >= 0 else '−'}{money(abs(ch))} in 12 Monaten", f"Net worth {'+' if ch >= 0 else '−'}{money(abs(ch))} in 12 months")]
    X['ins'] = INS
    loss = sum((D(e[2]) for e in E if e[0][:4] == CUR[:4] and e[1] != XFER and CT[e[1]][4] == 'tradingLoss'), D(0))
    impact = {'chg': sum((abs(r['chg'][1] - r['chg'][0]) * r['f'] for r in CH), D(0)), 'review': abs(ex - ae), 'verlust': loss}
    assert len(set(impact.values())) == 3 and min(impact.values()) > 0, impact
    X['homeTop'] = sorted(impact, key=lambda k: -impact[k])
    X['insKids'] = {p: money(sum((D(e[2]) for e in E if CT.get(e[1], ('',) * 5)[4] == 'expense' and CT[e[1]][3] == p and em(e) in ytd), D(0))) for p in ['Kind 1']}

    # ---------- repayment plan import (made-up plans; the real ones never leave the user's device) ----------
    def hu(x): return x.quantize(D('0.01'), ROUND_HALF_UP)
    def de(x, grp_=False):
        q = D(x).quantize(D('0.01')); t = f'{q:,.2f}' if grp_ else f'{q:.2f}'
        return t.replace(',', 'X').replace('.', ',').replace('X', '.')
    def due(m):
        d = date(int(m[:4]), int(m[5:7]), days_in(m))
        while d.weekday() >= 5 or (d.month == 1 and d.day == 1): d += timedelta(days=1)   # weekend → next working day
        return d.isoformat()
    # plan A: Commerzbank layout, partly paid out in January (interest only + commitment interest), then 850 € a month at 3,20 %
    RA = D('3.2'); PA = D('850.00'); A_rows = []; csvA = ['Fälligkeit;Sollzinsberechnungskapital;Sollzinsen;Sonstige Beträge;Tilgung;Gesamtleistung;Kapitalstand;Hinweis', '20.01.2025;;;;;;;Restauszahlung 30.000,00 EUR']
    d0 = due('2025-01'); A_rows.append({'m': '2025-01', 'd': d0, 'int': D('400.00'), 'pr': D(0), 'sp': D(0), 'oth': D('25.50'), 'bal': D('180000.00')})
    csvA.append(f'{dmy(d0)};150000,00;400,00;25,50;;425,50;180000,00;Sonstige Beträge = Bereitstellungszinsen')
    bal = D('180000.00')
    for m in mrange('2025-02', '2030-03'):
        i = hu(bal * RA / 1200); pr = PA - i; cap = bal; bal -= pr; d = due(m)
        A_rows.append({'m': m, 'd': d, 'int': i, 'pr': pr, 'sp': D(0), 'oth': D(0), 'bal': bal})
        csvA.append(f'{dmy(d)};{de(cap)};{de(i)};;{de(pr)};{de(PA)};{de(bal)};')
    def model_from(rows_before, start_bal, k, until, rate, pay, specials):
        b = start_bal
        while k <= until:
            i = hu(b * rate / 1200); pr = min(max(pay - i, D(0)), b); b -= pr; b -= min(specials.get(k, D(0)), b); k = addm(k, 1)
        return b
    pre = [r for r in A_rows if r['m'] < '2026-12']
    fixedSp = model_from(pre, pre[-1]['bal'], '2026-12', '2030-03', RA, PA, {'2026-12': D('5000')})
    now_bal = [r for r in A_rows if r['d'] <= TODAY][-1]['bal']; paidI = sum((r['int'] for r in A_rows if r['d'] <= TODAY), D(0))
    years = {}
    for r in A_rows:
        y = r['d'][:4]; o = years.setdefault(y, {'i': D(0), 'p': D(0), 's': D(0), 'o': D(0), 'b': D(0)}); o['i'] += r['int']; o['p'] += r['pr']; o['s'] += r['sp']; o['o'] += r['oth']; o['b'] = r['bal']
    moved = next(r for r in A_rows if r['d'][:4] != r['m'][:4])
    X['planA'] = {'file': 'Baukredit-A_180000EUR_Monatsraten.csv', 'csv': '\ufeff' + '\r\n'.join(csvA),
      'sum': T(f'Als Tilgungsplan erkannt · {len(A_rows)} Raten · ', f'Recognised as repayment plan · {len(A_rows)} payments · ') + f'{dmy(A_rows[0]["d"])} – {dmy(A_rows[-1]["d"])}',
      'stats': {T('Sollzins (aus dem Plan)', 'Interest rate (from the plan)'): '3,2 %', T('Monatliche Rate', 'Monthly payment'): money2(PA), T('Restschuld heute', 'Remaining today'): money2(now_bal), T('Zinsen laut Plan 2025–2030', 'Interest according to plan 2025–2030'): money2(sum((r['int'] for r in A_rows), D(0))),
                T('Restschuld am Planende ', 'Remaining at end of plan ') + dmy(A_rows[-1]['d']): money2(A_rows[-1]['bal']), T('Sonstige Beträge (z. B. Bereitstellungszinsen)', 'Other amounts (e.g. commitment interest)'): money2(D('25.50'))},
      'regular': len(A_rows) - 1, 'odd': dmy(A_rows[0]['d']) + T(': Zinsen 400,00 € (ohne Tilgung), Sonstige Beträge 25,50 €', ': interest 400,00 € (no repayment), other amounts 25,50 €'), 'note': '20.01.2025: Restauszahlung 30.000,00 EUR',
      'name': 'Baukredit A', 'orig': 180000, 'end': '2030-03', 'count': len(A_rows),
      'rows': [[r['m'], str(r['int']), str(r['pr']), str(r['sp']), str(r['oth']), str(r['bal'])] for r in A_rows],
      'card': [money(now_bal), T('dann ', 'then ') + money(A_rows[-1]['bal'])],
      'detail': {T('Restschuld heute', 'Remaining today'): money(now_bal), T('Monatliche Rate', 'Monthly payment'): money2(PA), T('Bisher getilgt', 'Repaid so far'): money(D(180000) - now_bal), T('Bisher gezahlte Zinsen', 'Interest paid so far'): money(paidI) + T('seit ', 'since ') + mlabel('2025-01', True)},
      'years': {y: [money(o['i']), money(o['p']), '–', money2(o['o']) if o['o'] else '–', money(o['b'])] for y, o in years.items() if y <= '2029'},
      'moved': T(f'z. B. wird die Rate für {mlabel(moved["m"], True)} erst am {dmy(moved["d"])} abgebucht', f'e.g. the {mlabel(moved["m"], True)} payment is collected on {dmy(moved["d"])}'), 'fixedWithSpecial': money(fixedSp)}
    # plan B: another bank's layout (amounts with thousands separator, a special repayment column) that cuts interest off instead of rounding
    RB = D('2.95'); PB = D('400.00'); B_rows = []; csvB = ['Datum;Zinsen;Tilgung;Sondertilgung;Rate;Restschuld']; bal = D('60000.00')
    for m in mrange('2025-03', '2030-02'):
        i = (bal * RB / 1200).quantize(D('0.01'), rounding='ROUND_DOWN'); pr = PB - i; sp = D('2000') if m == '2026-03' else D(0); bal = bal - pr - sp
        B_rows.append({'m': m, 'int': i, 'pr': pr, 'sp': sp, 'bal': bal}); csvB.append(f'15.{m[5:7]}.{m[:4]};{de(i, True)};{de(pr, True)};{de(sp, True) if sp else ""};{de(PB, True)};{de(bal, True)}')
    # the app's own check, done independently: rate from the plan, then interest = previous balance × rate / 12 rounded to the cent
    ests = sorted(float(r['int']) * 1200 / float(B_rows[k - 1]['bal'] if k else D('60000')) for k, r in enumerate(B_rows))
    est = median(ests); best = None
    for dec in (2, 3):
        rt = round(est, dec); f = sum(1 for k, r in enumerate(B_rows) if hu((B_rows[k - 1]['bal'] if k else D('60000')) * D(repr(rt)) / 1200) == r['int'])
        if best is None or f > best[1]: best = (rt, f)
    rtB = D(repr(best[0])); diffB = 0; maxB = D(0)
    for k, r in enumerate(B_rows):
        prev = B_rows[k - 1]['bal'] if k else D('60000'); i = hu(prev * rtB / 1200); b = prev - (PB - i) - r['sp']; dd = max(abs(i - r['int']), abs(b - r['bal']))
        if dd >= D('0.005'): diffB += 1; maxB = max(maxB, dd)
    X['planB'] = {'file': 'Kredit-Auto_Tilgungsplan.csv', 'csv': '\r\n'.join(csvB), 'sum': T(f'Als Tilgungsplan erkannt · {len(B_rows)} Raten · ', f'Recognised as repayment plan · {len(B_rows)} payments · ') + '15.03.2025 – 15.02.2030',
      'rate': nf1(rtB) if False else f'{rtB}'.replace('.', ',') + ' %', 'check': T(f'Die Bank rechnet {diffB} von {len(B_rows)} Raten etwas anders', f'The bank calculates {diffB} of {len(B_rows)} payments slightly differently'), 'maxD': money2(maxB), 'name': 'Kredit Auto',
      'rows': [[r['m'], str(r['int']), str(r['pr']), str(r['sp']), '0', str(r['bal'])] for r in B_rows]}
    assert diffB > 0
    X['planYearly'] = {'file': 'Baukredit-A_Jahresuebersicht.csv', 'csv': 'Jahr;Sollzinsen;Tilgung;Kapitalstand Jahresende\r\n2025;5000,00;4000,00;176000,00'}
    # ---------- first import: a made-up statement over 3 months -> regular payments, guesses, the newest month ----------
    FI = []   # (date, booking type, text, signed amount)
    for m, rewe, apo in [('2026-08', '61.20', '12.50'), ('2026-09', '88.75', '33.10'), ('2026-10', '47.10', '8.00')]:
        FI += [(f'{m}-04', 'Lastschrift', 'Telekom Deutschland GmbH Festnetz', '-44.95'), (f'{m}-15', 'Lastschrift', 'Stadtwerke Teststadt Abschlag', '-98.00'),
               (f'{m}-05', 'Dauerauftrag', 'Musikschule Klang Unterricht', '-42.00'), (f'{m}-28', 'Gutschrift', 'Testfirma GmbH Gehalt', '3000.00'),
               (f'{m}-02', 'Umbuchung', 'Übertrag auf Tagesgeld', '-200.00'), (f'{m}-10', 'Kartenzahlung', 'REWE Markt Teststadt', '-' + rewe),
               (f'{m}-21', 'Lastschrift', 'Stadtapotheke Teststadt', '-' + apo)]
    FI += [('2026-09-12', 'Lastschrift', 'Fitnessstudio Aktiv Beitrag', '-29.90'), ('2026-10-12', 'Lastschrift', 'Fitnessstudio Aktiv Beitrag', '-29.90'),
           ('2026-10-20', 'Lastschrift', 'Netflix International', '-13.99'), ('2026-10-01', 'Lastschrift', 'HUK Kfz-Versicherung', '-172.40')]
    csv = ['Buchungstag;Wertstellung;Umsatzart;Buchungstext;Betrag;Währung;IBAN Kontoinhaber;Kategorie'] + [f'{dmy(d)};{dmy(d)};{k};{t};{a.replace(".", ",")};EUR;{IBAN_G};' for d, k, t, a in FI]
    reg = [('Telekom Deutschland GmbH', D('44.95')), ('Stadtwerke Teststadt', D('98.00')), ('Musikschule Klang', D('42.00'))]   # 3 times, same amount, monthly
    lik = [('Fitnessstudio Aktiv', D('29.90'), 2)]   # twice, a month apart: probably monthly
    octo = [(D(a)) for d, k, t, a in FI if d[:7] == '2026-10' and k != 'Umbuchung']
    inc = sum((a for a in octo if a > 0), D(0)); out = -sum((a for a in octo if a < 0), D(0))
    # ---------- living costs and car: whole months and years against the family's own usual spread (robust sigma) ----------
    FK, FMIN, FHIST, FNEED = 3, D(5000), 36, 12            # 3 sigma, at least 50 € (in cents), up to 36 months back, at least 12
    MNF = (['January','February','March','April','May','June','July','August','September','October','November','December'] if LANG == 'en' else
           ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'])
    def area_of(c):
        if c[4] != 'expense': return None
        if c[2] == 'Auto': return 'car'
        if c[1] == 'Lebensmittel' or (c[2] == 'Lebenshaltung' and c[1] != 'Drogerie'): return 'food'
        return None
    def flags(EE):
        LM = addm(CUR, -1); first = min(em(e) for e in EE); out = {}
        for ar in ('food', 'car'):
            tot = {}; per = {}
            for e in EE:
                if e[1] == XFER or area_of(CT[e[1]]) != ar: continue
                m = em(e); c = D(e[2]) * 100
                tot[m] = tot.get(m, D(0)) + c; per.setdefault(e[1], {}); per[e[1]][m] = per[e[1]].get(m, D(0)) + c
            if not any(em(e) == LM for e in EE): continue
            hist = [m for m in mrange(addm(LM, -FHIST), addm(LM, -1)) if m >= first]
            if len(hist) < FNEED: continue
            hv = [tot.get(m, D(0)) for m in hist]; typ = median(hv); sig = 1.4826 * float(median([abs(v - typ) for v in hv])); v = tot.get(LM, D(0))
            name = T('Lebenshaltung', 'Living costs') if ar == 'food' else 'Auto' if LANG == 'de' else 'Car'
            if float(v) > float(typ) + FK * sig and v - typ >= FMIN:
                best = max(((cid, s.get(LM, D(0)) - median([s.get(m, D(0)) for m in hist])) for cid, s in per.items()), key=lambda x: x[1])
                mon = MNF[int(LM[5:]) - 1]; ys = [addm(LM, -12 * k) for k in range(1, 10) if addm(LM, -12 * k) >= first]; ev = [tot.get(m, D(0)) for m in ys]
                thr = lambda x: float(x) > float(typ) + FK * sig and x - typ >= FMIN
                if len(ev) >= 3:
                    sm = median(ev); calm = float(v - sm) < max(FK * sig, float(FMIN))
                    ss = T(f'Im {mon} ist das meist so – in den Vorjahren typisch {money(sm / 100)}.', f'In {mon} this is usually so – typically {money(sm / 100)} in earlier years.') if calm else T(f'Höher als im {mon} der Vorjahre (typisch {money(sm / 100)}).', f'Higher than in {mon} of earlier years (typically {money(sm / 100)}).')
                elif ev:
                    hi = [x for x in ev if thr(x)]; calm = len(hi) == len(ev)
                    if calm: ss = T(f'Auch letztes Jahr im {mon} so hoch ({money(ev[0] / 100)}).', f'Just as high last year in {mon} ({money(ev[0] / 100)}).') if len(ev) == 1 else T(f'Auch in den Vorjahren im {mon} so hoch.', f'Just as high in {mon} of earlier years.')
                    elif not hi: ss = T(f'Nur dieses Jahr: im {mon} {int(LM[:4]) - 1} waren es {money(ev[0] / 100)}.', f'Only this year: in {mon} {int(LM[:4]) - 1} it was {money(ev[0] / 100)}.')
                    else: ss = T(f'Im {mon} nicht jedes Jahr so hoch.', f'Not this high in {mon} every year.')
                else:
                    calm = False; ss = T(f'Noch kein Vergleich mit dem {mon} früherer Jahre.', f'No comparison with {mon} of earlier years yet.')
                out['mflag:' + ar] = {'kind': 'info' if calm else 'warn', 'impact': float(v - typ) / 100,
                    'title': T(f'{name} im {mon} {LM[:4]}: {money(v / 100)} – {money((v - typ) / 100)} mehr als üblich ({money(typ / 100)})', f'{name} in {mon} {LM[:4]}: {money(v / 100)} – {money((v - typ) / 100)} more than usual ({money(typ / 100)})'),
                    'text': T(f'Die Monate schwanken sonst um etwa {money(sig / 100)}.', f'Months usually vary by about {money(sig / 100)}.') + ((T(' Größter Anteil: ', ' Biggest part: ') + f'{CT[best[0]][1]} +{money(best[1] / 100)}.') if best[1] > 0 else '') + ' ' + ss}
            Y = LM[:4]; ms = mrange(f'{Y}-01', LM); pms = [addm(m, -12) for m in ms]
            if pms[0] >= first:
                s = sum((tot.get(m, D(0)) for m in ms), D(0)); p = sum((tot.get(m, D(0)) for m in pms), D(0)); n = len(ms); band = FK * sig * math.sqrt(2 * n)
                if float(s - p) > band and s - p >= FMIN:
                    yrs = [str(int(Y) - k) for k in range(0, 10) if f'{int(Y) - k}-01' >= first]; sums = [sum((tot.get(f'{y}{m[4:]}', D(0)) for m in ms), D(0)) for y in yrs]
                    rise = len(yrs) >= 3 and all(sums[i] > sums[i + 1] for i in range(len(sums) - 1))
                    span = MNF[0] if n == 1 else f'{MNF[0]}–{MNF[int(LM[5:]) - 1]}'
                    out['yflag:' + ar] = {'kind': 'warn', 'impact': float(s - p) / 100,
                        'title': T(f'{name} {span} {Y}: {money(s / 100)} – {money((s - p) / 100)} mehr als im Vorjahr ({money(p / 100)})', f'{name} {span} {Y}: {money(s / 100)} – {money((s - p) / 100)} more than the year before ({money(p / 100)})'),
                        'text': T(f'Über {n} Monate schwankt die Summe sonst um etwa {money(sig * math.sqrt(2 * n) / 100)}.', f'Over {n} months the total usually varies by about {money(sig * math.sqrt(2 * n) / 100)}.') + ((' ' + T(f'Steigt jedes Jahr seit {yrs[-1]}.', f'Rising every year since {yrs[-1]}.')) if rise else '')}
        return out
    W1 = ['2026-10-15', 'c_ta', '650.00', 'Werkstatt', ACC_G, '']; W0 = ['2025-10-15', 'c_ta', '650.00', 'Werkstatt', ACC_G, '']
    X['flags'] = {'base': flags(E), 'once': flags(E + [W1]), 'twice': flags(E + [W1, W0])}
    # a month between 2 and 3 spreads above the usual one: not marked at the chosen level of 3
    LMc = addm(CUR, -1); hc = [m for m in mrange(addm(LMc, -FHIST), addm(LMc, -1)) if m >= min(em(e) for e in E)]
    ct = lambda m: sum((D(e[2]) * 100 for e in E if e[1] != XFER and area_of(CT[e[1]]) == 'car' and em(e) == m), D(0))
    hv = [ct(m) for m in hc]; ty = median(hv); sg = 1.4826 * float(median([abs(v - ty) for v in hv])); add_c = (ty + D(repr(round(2.5 * sg))) - ct(LMc)).quantize(D('1'))
    WM = ['2026-10-16', 'c_ta', f'{add_c / 100:.2f}', 'Waschanlage', ACC_G, '']; vm = ct(LMc) + add_c
    assert 2 * sg < float(vm - ty) < 3 * sg and vm - ty >= FMIN, (vm, ty, sg)
    X['flags']['midAmount'] = float(add_c / 100); X['flags']['mid'] = flags(E + [WM])
    # home cards: warnings first (largest amount first), then the amounts above, then the next card in the usual order
    B = X['flags']['base']; rank = [k.split(':')[0] for k in sorted((k for k in B if B[k]['kind'] == 'warn'), key=lambda k: -B[k]['impact'])] + X['homeTop'] + ['next30']
    X['homeTop'] = rank[:3]; X['homeNoChg'] = [t for t in rank if t != 'chg'][:3]
    X['first'] = {'csv': '\r\n'.join(csv), 'rows': len(FI), 'reg': [n for n, _ in reg], 'regY': money(sum((a * 12 for _, a in reg), D(0))),
                  'lik': [[n, money2(a), T(f'{n_}×', f'{n_}×')] for n, a, n_ in lik], 'likY': money(sum((a * 12 for _, a, _n in lik), D(0))),
                  'notLik': ['Netflix', 'HUK', 'Stadtapotheke', 'REWE', 'Tagesgeld'],
                  'month': f"{T('Oktober', 'October')} 2026", 'inc': money(inc), 'exp': money(out), 'sav': money(0), 'cash': money(inc - out),
                  'recIns': T(f'2 regelmäßige Zahlungen: {money(D("44.95") + D("98.00"))} pro Monat', f'2 regular payments: {money(D("44.95") + D("98.00"))} per month')}
    X['counts'] = {'entries': len(E), 'categories': len(CATS), 'sumAmount': str(sum((D(e[2]) for e in E), D(0)))}
    return X

FIX = {'today': TODAY, 'categories': [{'id': c[0], 'name': c[1], 'group': c[2], 'person': c[3], 'type': c[4]} for c in CATS],
       'entries': [dict(id=f'e{i:04d}', date=e[0], catId=e[1], amount=float(e[2]), note=e[3], **({'acct': e[4]} if e[4] else {}), **({'pm': e[5]} if e[5] else {})) for i, e in enumerate(E)],
       'rules': [], 'accounts': ACCOUNTS, 'assets': ASSETS, 'loans': [LOAN], 'iban': IBAN_G}
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data.json')
XS = {}
for LANG in ('de', 'en'): XS[LANG] = build()
json.dump({'fixture': FIX, 'expected': XS}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
X = XS['de']
print('entries', len(E), '| 12m KPIs', X['p12']['kpi'], '| net worth', X['wealth']['kpi'])
print('trends:', [(r['name'], r['badge']['text']) for r in X['p12']['trends']])
print('EN drill exp:', XS['en']['drillExp12']['stats']); print('EN period', XS['en']['p12']['label'], '|', XS['en']['planA']['sum'])