#!/usr/bin/env python3
"""Write selftest.js in the repo root = runner + fixture/expected values (from gen.py)."""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(D, 'selftest.src.js'), encoding='utf-8').read()
data = open(os.path.join(D, 'data.json'), encoding='utf-8').read()
json.loads(data)
assert src.count('/*DATA*/null') == 1
out = os.path.join(D, '..', '..', 'selftest.js')  # repo root, two levels above this script
open(out, 'w', encoding='utf-8').write(src.replace('/*DATA*/null', data))
