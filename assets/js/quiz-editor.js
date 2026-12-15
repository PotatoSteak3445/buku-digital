// Editor screen in index.html#editor. Same-document navigation keeps local
// saves consistent when opening the app through file:// URLs.
'use strict';
const QuizEditor = (() => {
  let draft = [];
  let dirty = false;
  let applyQuestions;
  const element = id => document.getElementById(`editor-${id}`);

  function message(text, error = false) {
    element('status').textContent = text;
    element('status').classList.toggle('error-message', error);
    if (error) element('status').scrollIntoView?.({ block: 'center' });
  }

  function markDirty() {
    dirty = true;
    element('save-state').textContent = 'Perubahan belum diterapkan';
  }

  function canLeave() {
    return !dirty || window.confirm('Ada perubahan yang belum diterapkan. Tinggalkan editor? Perubahan draf masih tersedia selama halaman ini terbuka.');
  }

  function makeField(labelText, value, onChange, multiline = false, maxLength = 1000) {
    const label = document.createElement('label');
    label.className = 'editor-field';
    const title = document.createElement('span');
    title.textContent = labelText;
    const input = document.createElement(multiline ? 'textarea' : 'input');
    input.value = value;
    input.maxLength = maxLength;
    if (multiline) input.rows = 3;
    else input.type = 'text';
    input.addEventListener('input', () => { onChange(input.value); markDirty(); });
    label.append(title, input);
    return label;
  }

  function render() {
    element('list').replaceChildren();
    element('count').textContent = `${draft.length} soal dalam draf`;
    draft.forEach((question, questionIndex) => {
      const card = document.createElement('fieldset');
      card.className = 'editor-card';
      const legend = document.createElement('legend');
      legend.textContent = `Soal ${questionIndex + 1}`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'danger-link';
      remove.textContent = 'Hapus soal';
      remove.setAttribute('aria-label', `Hapus soal ${questionIndex + 1}`);
      remove.addEventListener('click', () => {
        if (!window.confirm(`Hapus soal ${questionIndex + 1} dari draf?`)) return;
        draft.splice(questionIndex, 1);
        markDirty(); render();
      });
      card.append(legend, remove);
      card.append(makeField('Pertanyaan', question.question, value => { question.question = value; }, true));
      const help = document.createElement('p');
      help.className = 'editor-help';
      help.textContent = 'Isi pilihan, lalu tandai satu jawaban yang benar.';
      card.append(help);
      question.answers.forEach((answer, answerIndex) => {
        const row = document.createElement('div');
        row.className = 'editor-answer';
        const correctLabel = document.createElement('label');
        correctLabel.className = 'correct-toggle';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `correct-${questionIndex}`;
        radio.checked = question.correctAnswer === answerIndex;
        radio.setAttribute('aria-label', `Pilihan ${String.fromCharCode(65 + answerIndex)} adalah jawaban benar untuk soal ${questionIndex + 1}`);
        radio.addEventListener('change', () => { question.correctAnswer = answerIndex; markDirty(); });
        const label = document.createElement('span');
        label.textContent = 'Benar';
        correctLabel.append(radio, label);
        const answerField = makeField(`Pilihan ${String.fromCharCode(65 + answerIndex)}`, answer,
          value => { question.answers[answerIndex] = value; }, false, 500);
        const removeAnswer = document.createElement('button');
        removeAnswer.type = 'button';
        removeAnswer.className = 'editor-remove-answer';
        removeAnswer.textContent = 'Hapus';
        removeAnswer.disabled = question.answers.length <= 2;
        removeAnswer.setAttribute('aria-label', `Hapus pilihan ${String.fromCharCode(65 + answerIndex)} pada soal ${questionIndex + 1}`);
        removeAnswer.addEventListener('click', () => {
          question.answers.splice(answerIndex, 1);
          if (question.correctAnswer === answerIndex) question.correctAnswer = -1;
          else if (question.correctAnswer > answerIndex) question.correctAnswer -= 1;
          markDirty(); render();
        });
        row.append(answerField, correctLabel, removeAnswer);
        card.append(row);
      });
      const addAnswer = document.createElement('button');
      addAnswer.type = 'button';
      addAnswer.className = 'bmi-secondary';
      addAnswer.textContent = 'Tambah pilihan';
      addAnswer.disabled = question.answers.length >= 6;
      addAnswer.addEventListener('click', () => { question.answers.push(''); markDirty(); render(); });
      card.append(addAnswer, makeField('Penjelasan jawaban (opsional)', question.explanation,
        value => { question.explanation = value; }, true, 2000));
      element('list').append(card);
    });
    if (!draft.length) {
      const empty = document.createElement('p');
      empty.textContent = 'Draf masih kosong. Tambahkan soal atau pulihkan soal bawaan.';
      element('list').append(empty);
    }
    element('add').disabled = draft.length >= 100;
  }

  function apply() {
    try {
      const questions = QuizStore.validate(draft);
      const persisted = QuizStore.save(questions);
      applyQuestions(questions);
      // Keep further draft edits separate from the active quiz bank.
      draft = JSON.parse(JSON.stringify(questions));
      dirty = false;
      element('save-state').textContent = persisted ? 'Tersimpan di peramban ini' : 'Aktif untuk sesi ini';
      message(persisted ? 'Soal diterapkan dan tersimpan di peramban ini.' : QuizStore.getNotice(), !persisted);
      render();
      return true;
    } catch (error) { message(error.message, true); return false; }
  }

  function download(filename, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function initialize(onApply) {
    applyQuestions = onApply;
    draft = QuizStore.load();
    render();
    if (QuizStore.getNotice()) message(QuizStore.getNotice(), true);
    element('save').addEventListener('click', apply);
    element('add').addEventListener('click', () => {
      draft.push({ question: '', answers: ['', '', ''], correctAnswer: -1, explanation: '' });
      markDirty(); render();
      element('list').lastElementChild.querySelector('textarea').focus();
    });
    element('reset').addEventListener('click', () => {
      if (!window.confirm('Pulihkan empat soal bawaan? Seluruh soal dan draf buatanmu akan diganti. Unduh cadangan terlebih dahulu jika ingin menyimpannya.')) return;
      draft = QuizStore.defaults();
      apply();
    });
    element('backup').addEventListener('click', () => {
      try {
        download('cadangan-kuis.json', QuizStore.backup(draft), 'application/json');
        message('Cadangan draf diunduh. Gunakan Impor cadangan untuk membukanya kembali. Cadangan tidak otomatis menerapkan soal.');
      } catch (error) { message(error.message, true); }
    });
    element('publish').addEventListener('click', () => {
      try {
        download('quiz-custom.js', QuizStore.projectScript(draft), 'text/javascript');
        message('Berkas kuis diunduh. Ganti assets/js/quiz-custom.js dengan berkas ini sebelum membagikan folder proyek. Ekspor tidak otomatis menerapkan draf di peramban ini.');
      } catch (error) { message(error.message, true); }
    });
    element('import').addEventListener('change', async event => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        if (file.size > 1000000) throw new Error('Ukuran cadangan maksimal 1 MB.');
        const questions = QuizStore.parseBackup(await file.text());
        if (dirty && !window.confirm('Ganti draf yang belum diterapkan dengan isi cadangan?')) return;
        draft = questions;
        markDirty(); render();
        message('Cadangan dimuat sebagai draf. Pilih Simpan & terapkan untuk mengaktifkannya.');
      } catch (error) { message(error.message, true); }
      finally { event.target.value = ''; }
    });
    window.addEventListener('beforeunload', event => {
      if (dirty) { event.preventDefault(); event.returnValue = ''; }
    });
  }

  return { initialize, canLeave };
})();
