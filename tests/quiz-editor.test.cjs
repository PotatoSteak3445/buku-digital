// Run: node tests/quiz-editor.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadInterface } = require('./helpers/interface.cjs');
const copy = value => JSON.parse(JSON.stringify(value));
const firstCard = ui => ui.nodes.get('editor-list').children[0];
function field(card, label) {
  return card.children.find(child => child.className === 'editor-field' && child.children[0].textContent === label).children[1];
}
function edit(input, value) { input.value = value; input.listeners.input(); }
function click(ui, id) { ui.nodes.get(`editor-${id}`).listeners.click(); }

test('question edits apply to live quiz, persist across reload, and reset to immutable defaults', () => {
  const storage = new Map();
  const ui = loadInterface({ storage });
  const original = copy(ui.run('QUIZ_QUESTIONS'));
  edit(field(firstCard(ui), 'Pertanyaan'), 'Pertanyaan buatan penyusun?');
  ui.run('state.score = 3; state.question = 2');
  click(ui, 'save');
  assert.equal(ui.run('quizQuestions[0].question'), 'Pertanyaan buatan penyusun?');
  assert.equal(ui.run('state.score'), 0);
  assert.equal(ui.run('state.question'), 0);
  edit(field(firstCard(ui), 'Pertanyaan'), 'Draf baru belum disimpan');
  assert.equal(ui.run('quizQuestions[0].question'), 'Pertanyaan buatan penyusun?');
  assert.deepEqual(copy(ui.run('QUIZ_QUESTIONS')), original);
  const reloaded = loadInterface({ storage });
  assert.equal(reloaded.run('quizQuestions[0].question'), 'Pertanyaan buatan penyusun?');
  click(reloaded, 'reset');
  assert.deepEqual(copy(reloaded.run('quizQuestions')), original);
  assert.deepEqual(copy(loadInterface({ storage }).run('quizQuestions')), original);
});

test('add/remove questions and answer options, validate drafts, require a correct answer', () => {
  const ui = loadInterface();
  click(ui, 'add');
  assert.equal(ui.nodes.get('editor-list').children.length, 5);
  click(ui, 'save');
  assert.ok(ui.nodes.get('editor-status').textContent.includes('Soal 5'));
  assert.equal(ui.run('quizQuestions.length'), 4);
  const newCard = ui.nodes.get('editor-list').children.at(-1);
  edit(field(newCard, 'Pertanyaan'), 'Soal tambahan?');
  const answerRows = newCard.children.filter(child => child.className === 'editor-answer');
  answerRows.forEach((row, index) => edit(row.children[0].children[1], `Pilihan ${index + 1}`));
  answerRows[1].children[1].children[0].listeners.change();
  click(ui, 'save');
  assert.equal(ui.run('quizQuestions.length'), 5);
  assert.equal(ui.run('quizQuestions[4].correctAnswer'), 1);
  firstCard(ui).children.find(child => child.className === 'danger-link').listeners.click();
  click(ui, 'save');
  assert.equal(ui.run('quizQuestions.length'), 4);
  const card = firstCard(ui);
  card.children.find(child => child.textContent === 'Tambah pilihan').listeners.click();
  assert.equal(firstCard(ui).children.filter(child => child.className === 'editor-answer').length, 4);
  // Removing a correct answer deliberately clears selection instead of guessing.
  const correctIndex = ui.run('quizQuestions[0].correctAnswer');
  firstCard(ui).children.filter(child => child.className === 'editor-answer')[correctIndex].children[2].listeners.click();
  click(ui, 'save');
  assert.ok(ui.nodes.get('editor-status').textContent.length > 0);
});

test('JSON roundtrip, portable script, schema rejection, duplicate options and script-like text', () => {
  const ui = loadInterface();
  const serialized = ui.run('QuizStore.backup(quizQuestions)');
  assert.deepEqual(copy(ui.run(`QuizStore.parseBackup(${JSON.stringify(serialized)})`)), copy(ui.run('quizQuestions')));
  for (const invalid of ['not json', '{"version":2,"questions":[]}', '{"version":1,"questions":[]}']) {
    assert.throws(() => ui.run(`QuizStore.parseBackup(${JSON.stringify(invalid)})`));
  }
  const bad = { question: 'Test?', answers: ['Same', ' same '], correctAnswer: 0 };
  assert.throws(() => ui.run(`QuizStore.validate(${JSON.stringify([bad])})`));
  const scriptText = '</script><img src=x onerror=alert(1)>';
  const question = { question: scriptText, answers: ['A', 'B'], correctAnswer: 1, explanation: '' };
  const script = ui.run(`QuizStore.projectScript(${JSON.stringify([question])})`);
  assert.ok(!script.includes('</script>'));
  const context = { window: {} };
  vm.runInNewContext(script, context);
  assert.equal(context.window.QUIZ_CUSTOM_QUESTIONS[0].question, scriptText);
  edit(field(firstCard(ui), 'Pertanyaan'), scriptText);
  click(ui, 'save');
  assert.equal(ui.nodes.get('questionTitle').textContent, scriptText);
});

test('import stays a draft until applied; malformed import preserves active quiz', async () => {
  const ui = loadInterface();
  const questions = [{ question: 'Soal dari cadangan?', answers: ['Satu', 'Dua'], correctAnswer: 0, explanation: '' }];
  const input = ui.nodes.get('editor-import');
  await input.listeners.change({ target: { files: [{ size: 100, text: async () => JSON.stringify({ version: 1, questions }) }], value: 'file' } });
  assert.equal(ui.run('quizQuestions.length'), 4);
  assert.equal(ui.nodes.get('editor-list').children.length, 1);
  click(ui, 'save');
  assert.equal(ui.run('quizQuestions[0].question'), questions[0].question);
  await input.listeners.change({ target: { files: [{ size: 10, text: async () => 'bad' }], value: 'file' } });
  assert.equal(ui.run('quizQuestions[0].question'), questions[0].question);
  assert.ok(ui.nodes.get('editor-status').classList.contains('error-message'));
});

test('cancel reset/leave, storage denial, and corrupt stored data are handled', () => {
  const canceled = loadInterface({ confirm: false });
  canceled.run('showView("editor")');
  edit(field(firstCard(canceled), 'Pertanyaan'), 'Belum disimpan');
  canceled.run('showView("book")');
  assert.equal(canceled.run('state.view'), 'editor');
  click(canceled, 'reset');
  assert.equal(field(firstCard(canceled), 'Pertanyaan').value, 'Belum disimpan');
  const blocked = loadInterface({ blockStorage: true });
  edit(field(firstCard(blocked), 'Pertanyaan'), 'Hanya sesi');
  click(blocked, 'save');
  assert.equal(blocked.run('quizQuestions[0].question'), 'Hanya sesi');
  assert.ok(blocked.nodes.get('editor-status').textContent.includes('tidak mengizinkan'));
  const broken = loadInterface({ storage: new Map([['booklet-quiz-v1', 'bad json']]) });
  assert.equal(broken.run('quizQuestions.length'), 4);
  assert.ok(broken.nodes.get('editor-status').textContent.length > 0);
});

test('exported bank reaches a fresh recipient without relying on sender browser storage', () => {
  const sender = loadInterface();
  const questions = copy(sender.run('quizQuestions'));
  questions.push({ question: 'Soal yang ikut dibagikan?', answers: ['Ya', 'Tidak'], correctAnswer: 0, explanation: 'Berasal dari berkas proyek.' });
  sender.run(`QuizStore.save(${JSON.stringify(questions)})`);
  const exportedFile = sender.run('QuizStore.projectScript(QuizStore.load())');
  // Copying the unchanged project has no access to the sender's local storage.
  assert.equal(loadInterface().run('quizQuestions.length'), 4);
  // Replacing quiz-custom.js before copying carries the fifth question offline.
  const recipient = loadInterface({ customScript: exportedFile });
  assert.equal(recipient.run('quizQuestions.length'), 5);
  assert.equal(recipient.run('quizQuestions[4].question'), questions[4].question);
  const alreadySaved = new Map([['booklet-quiz-v1', JSON.stringify(questions.slice(0, 2))]]);
  assert.equal(loadInterface({ customScript: exportedFile, storage: alreadySaved }).run('quizQuestions.length'), 2);
});
