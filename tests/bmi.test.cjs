// Run with: node --test tests/bmi.test.cjs (no package installation needed).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function loadCalculator() {
  const context = vm.createContext({});
  vm.runInContext(read('assets/js/bmi-reference.js'), context);
  vm.runInContext(read('assets/js/bmi.js'), context);
  return (code) => vm.runInContext(code, context);
}

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} should be near ${expected}`);
}

test('BMI formula converts centimetres to metres and preserves precision', () => {
  const run = loadCalculator();
  near(run('calculateBmi(50, 160)'), 19.53125);
  near(run('calculateBmi(70, 175)'), 22.857142857142858);
  assert.equal(run('formatBmiNumber(calculateBmi(50, 160))'), '19,53');
});

test('WHO published worked examples, including both extended tails', () => {
  const run = loadCalculator();
  near(run('calculateBmiZScore(30, BMI_REFERENCE.boys[132])'), 3.35, 0.01);
  near(run('calculateBmiZScore(14, BMI_REFERENCE.boys[192])'), -3.80, 0.01);
  near(run('calculateBmiZScore(20.4951, BMI_REFERENCE.boys[192])'), 0);
  near(run('calculateBmiZScore(20.7008, BMI_REFERENCE.girls[192])'), 0);
});

test('all 218 LMS rows reproduce the independent rounded WHO SD tables', () => {
  const run = loadCalculator();
  const columns = { SD3neg: -3, SD2neg: -2, SD1neg: -1, median: 0, SD1: 1, SD2: 2, SD3: 3 };
  for (const sex of ['girls', 'boys']) {
    const [header, ...lines] = read(`assets/data/who-bmi-${sex}.csv`).trim().split('\n');
    const names = header.split(',');
    assert.equal(lines.length, 109);
    lines.forEach((line, index) => {
      const row = Object.fromEntries(line.split(',').map((value, i) => [names[i], Number(value)]));
      assert.equal(row.month, 120 + index);
      for (const [column, z] of Object.entries(columns)) {
        near(run(`bmiAtZScore(${z}, BMI_REFERENCE.${sex}[${row.month}])`), row[column], 0.051);
      }
    });
  }
});

test('every monthly classification cutoff is correct at and around the boundary', () => {
  const run = loadCalculator();
  const boundaries = [
    [-3, 'Sangat kurus', 'Kurus', 'Kurus'],
    [-2, 'Kurus', 'Normal', 'Normal'],
    [1, 'Normal', 'Normal', 'Gizi lebih'],
    [2, 'Gizi lebih', 'Gizi lebih', 'Obesitas'],
  ];
  for (const sex of ['girls', 'boys']) {
    for (let month = 120; month <= 228; month++) {
      for (const [z, below, at, above] of boundaries) {
        const bmi = run(`bmiAtZScore(${z}, BMI_REFERENCE.${sex}[${month}])`);
        for (const [offset, category] of [[-1e-5, below], [0, at], [1e-5, above]]) {
          assert.equal(run(`classifyBmiForAge(${bmi + offset}, BMI_REFERENCE.${sex}[${month}])`), category);
        }
      }
    }
  }
});

test('localized decimals, invalid inputs, optional months, and supported ages', () => {
  const run = loadCalculator();
  assert.equal(run('parseBmiNumber(" 50,5 ")'), 50.5);
  assert.equal(run('parseBmiNumber("50.5")'), 50.5);
  for (const value of ['', '1e2', '-50', '50kg', '1,000.5', 'Infinity', 'NaN']) {
    assert.ok(Number.isNaN(run(`parseBmiNumber(${JSON.stringify(value)})`)));
  }
  const valid = { weight: '50', height: '160', years: '16', months: '0', sex: 'girls' };
  const errorsFor = (change) => run(`Object.keys(validateBmiInput(${JSON.stringify({ ...valid, ...change })}).errors)`);
  assert.equal(errorsFor({}).length, 0);
  for (const [field, invalid] of [['weight', '0'], ['weight', '301'], ['height', '1.6'], ['height', '251'], ['years', '9'], ['years', '16.5'], ['months', '12'], ['months', '1.5'], ['sex', 'other']]) {
    assert.ok(errorsFor({ [field]: invalid }).includes(field));
  }
  assert.equal(errorsFor({ years: '19', months: '0' }).length, 0);
  assert.equal(errorsFor({ years: '19', months: '1', sex: '' }).length, 0);
  assert.equal(errorsFor({ months: '' }).length, 0);
  assert.equal(errorsFor({ months: '  ' }).length, 0);
  assert.equal(errorsFor({ years: '120', sex: '' }).length, 0);
  assert.ok(errorsFor({ years: '121' }).includes('years'));
  assert.equal(run('validateBmiInput({weight:50,height:160,years:16,sex:"girls"}).data.months'), 0);
  assert.equal(errorsFor(Object.fromEntries(Object.keys(valid).map(key => [key, '']))).length, 4);
});

test('sex-specific assessment, extreme measurements, and out-of-range ages', () => {
  const run = loadCalculator();
  const data = '{weight:50,height:160,years:16,months:0,sex:"girls"}';
  assert.equal(run(`assessBmi(${data}).category`), 'Normal');
  assert.notEqual(run(`assessBmi(${data}).zScore`), run(`assessBmi({...${data},sex:"boys"}).zScore`));
  assert.equal(run(`assessBmi({...${data},weight:300,height:80}).needsReview`), true);
  assert.equal(run(`assessBmi({...${data},weight:10,height:250}).needsReview`), true);
  assert.throws(() => run(`assessBmi({...${data},years:9})`));
});

const { loadInterface } = require('./helpers/interface.cjs');

test('tab, invalid submit, example, result, stale-input clearing, reset and reading link', () => {
  const { nodes, run } = loadInterface();
  run('showView("bmi")');
  assert.equal(run('state.view'), 'bmi');
  assert.ok(!nodes.get('bmi-view').classList.contains('hidden'));
  assert.ok(nodes.get('book-view').classList.contains('hidden'));
  const form = nodes.get('bmi-form');
  form.listeners.submit({ preventDefault() {} });
  assert.ok(nodes.get('bmi-weight').focused);
  assert.equal(nodes.get('bmi-weight').attributes['aria-invalid'], 'true');
  nodes.get('bmi-example').listeners.click();
  assert.equal(nodes.get('bmi-years').value, '16');
  form.listeners.submit({ preventDefault() {} });
  assert.equal(nodes.get('bmi-value').textContent, '19,53');
  assert.equal(nodes.get('bmi-category').textContent, 'Normal');
  assert.ok(!nodes.get('bmi-result').classList.contains('hidden'));
  nodes.get('bmi-weight').value = '70';
  form.listeners.input();
  assert.ok(nodes.get('bmi-result').classList.contains('hidden'));
  form.listeners.submit({ preventDefault() {} });
  assert.equal(nodes.get('bmi-value').textContent, '27,34');
  form.listeners.reset();
  assert.ok(nodes.get('bmi-result').classList.contains('hidden'));
  nodes.get('bmi-read').listeners.click();
  assert.equal(run('state.view'), 'book');
  assert.equal(run('state.page'), 6);
  run('showView("quiz"); submitAnswer(QUIZ_QUESTIONS[0].correctAnswer)');
  assert.equal(run('state.score'), 1);
});

test('all local dependencies, page images and script order exist', () => {
  const html = read('index.html');
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const localPath = match[1].split(/[?#]/, 1)[0];
    if (!/^(https?:|#)/.test(localPath)) assert.ok(fs.existsSync(path.join(root, localPath)), match[1]);
  }
  const order = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(order, [
    'assets/js/content.js',
    'assets/js/quiz-custom.js',
    'assets/js/quiz-store.js',
    'assets/js/cloud-config.js?v=20261218-3',
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
    'assets/js/quiz-cloud.js?v=20261218-3',
    'assets/js/quiz-editor.js?v=20261218-3',
    'assets/js/bmi-reference.js',
    'assets/js/bmi.js',
    'assets/js/app.js?v=20261218-3',
  ]);
  for (let page = 1; page <= 26; page++) assert.ok(fs.existsSync(path.join(root, `assets/images/page-${String(page).padStart(2, '0')}.jpg`)));
});

test('adult cutoffs use unrounded BMI and do not depend on sex', () => {
  const run = loadCalculator();
  for (const [bmi, expected] of [[18.4999, 'Kurus'], [18.5, 'Normal'], [24.9999, 'Normal'], [25, 'Gizi lebih'], [29.9999, 'Gizi lebih'], [30, 'Obesitas'], [40, 'Obesitas']]) {
    assert.equal(run(`classifyAdultBmi(${bmi})`), expected);
  }
  const input = '{weight:70,height:175,years:35,months:0,sex:""}';
  assert.equal(run(`assessBmi(${input}).mode`), 'adult');
  assert.equal(run(`assessBmi(${input}).zScore`), null);
  assert.equal(run(`assessBmi(${input}).category`), 'Normal');
  assert.equal(run(`assessBmi({...${input},sex:"boys"}).bmi`), run(`assessBmi({...${input},sex:"girls"}).bmi`));
});

test('transition above WHO endpoint is explicit, including age 19 with extra months', () => {
  const run = loadCalculator();
  const input = '{weight:60,height:170,years:19,months:0,sex:"girls"}';
  assert.equal(run(`assessBmi(${input}).mode`), 'teen');
  for (const months of [1, 6, 11]) {
    assert.equal(run(`assessBmi({...${input},months:${months},sex:""}).mode`), 'adult');
  }
  assert.equal(run(`assessBmi({...${input},years:20,sex:""}).mode`), 'adult');
});

test('adult interface accepts blank months/sex and restores teen requirement on age change', () => {
  const { nodes } = loadInterface();
  const form = nodes.get('bmi-form');
  const values = { weight: '100', height: '200', years: '35', months: '', sex: '' };
  for (const [field, value] of Object.entries(values)) nodes.get(`bmi-${field}`).value = value;
  form.listeners.input();
  assert.equal(nodes.get('bmi-sex').disabled, true);
  assert.equal(nodes.get('bmi-sex').required, false);
  form.listeners.submit({ preventDefault() {} });
  assert.equal(nodes.get('bmi-value').textContent, '25,00');
  assert.equal(nodes.get('bmi-category').textContent, 'Gizi lebih');
  assert.ok(nodes.get('bmi-zscore').textContent.includes('dewasa'));
  assert.ok(nodes.get('bmi-scale').classList.contains('adult-scale'));
  assert.ok(nodes.get('bmi-scale').attributes['aria-label'].includes('kg/m²'));
  nodes.get('bmi-years').value = '16';
  form.listeners.change();
  assert.equal(nodes.get('bmi-sex').disabled, false);
  assert.equal(nodes.get('bmi-sex').required, true);
  assert.ok(nodes.get('bmi-result').classList.contains('hidden'));
  form.listeners.submit({ preventDefault() {} });
  assert.equal(nodes.get('bmi-sex').attributes['aria-invalid'], 'true');
  nodes.get('bmi-sex').value = 'girls';
  form.listeners.submit({ preventDefault() {} });
  assert.ok(!nodes.get('bmi-result').classList.contains('hidden'));
  assert.ok(!nodes.get('bmi-scale').classList.contains('adult-scale'));
});
