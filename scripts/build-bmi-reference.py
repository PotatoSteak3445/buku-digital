"""Regenerate the offline JS reference from the checked-in WHO CSV extracts.

Development only: python3 scripts/build-bmi-reference.py
No dependencies beyond the Python standard library. End users never run this.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
reference = {}
for sex in ('girls', 'boys'):
    with (ROOT / 'assets' / 'data' / f'who-bmi-{sex}.csv').open() as source:
        rows = list(csv.DictReader(source))
    assert [int(row['month']) for row in rows] == list(range(120, 229))
    reference[sex] = {
        row['month']: {key: float(row[key]) for key in ('L', 'M', 'S')}
        for row in rows
    }
header = '''// WHO 2007 BMI-for-age monthly LMS parameters (120–228 months).
// Source tables and regeneration notes: assets/data/README.md.
// Keys are completed months of age; L = Box-Cox power, M = median, S = variation.
// Generated with scripts/build-bmi-reference.py; edit the source CSV, not this file.
'''
(ROOT / 'assets/js/bmi-reference.js').write_text(
    header + 'const BMI_REFERENCE = ' + json.dumps(reference, indent=2) + ';\n'
)
print('Generated BMI reference: 109 monthly rows per sex.')
