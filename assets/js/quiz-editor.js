// Editor screen in index.html#editor. Same-document navigation keeps local
// saves consistent when opening the app through file:// URLs.
'use strict';
const QuizEditor = (() => {
  let draft = [];
  let dirty = false;
  let cloudMode = false;
  let controlsInitialized = false;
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
      const multipleLabel = document.createElement('label');
      multipleLabel.className = 'editor-multiple-toggle';
      const multipleInput = document.createElement('input');
      multipleInput.type = 'checkbox';
      multipleInput.checked = question.allowMultiple === true;
      multipleInput.addEventListener('change', () => {
        question.allowMultiple = multipleInput.checked;
        if (!question.allowMultiple && question.correctAnswers.length > 1) {
          question.correctAnswers = question.correctAnswers.slice(0, 1);
          question.correctAnswer = question.correctAnswers[0];
        }
        markDirty(); render();
      });
      const multipleText = document.createElement('span');
      multipleText.textContent = 'Soal ini memiliki lebih dari satu jawaban benar';
      multipleLabel.append(multipleInput, multipleText);
      card.append(multipleLabel);
      const help = document.createElement('p');
      help.className = 'editor-help';
      help.textContent = question.allowMultiple
        ? 'Tandai semua pilihan yang benar. Siswa harus memilih seluruh jawaban benar.'
        : 'Isi pilihan, lalu tandai satu jawaban yang benar.';
      card.append(help);
      if (!Array.isArray(question.correctAnswers)) {
        question.correctAnswers = Number.isInteger(question.correctAnswer) ? [question.correctAnswer] : [];
      }
      question.answers.forEach((answer, answerIndex) => {
        const row = document.createElement('div');
        row.className = 'editor-answer';
        const correctLabel = document.createElement('label');
        correctLabel.className = 'correct-toggle';
        const radio = document.createElement('input');
        radio.type = question.allowMultiple ? 'checkbox' : 'radio';
        radio.name = `correct-${questionIndex}`;
        radio.checked = question.correctAnswers.includes(answerIndex);
        radio.setAttribute('aria-label', `Pilihan ${String.fromCharCode(65 + answerIndex)} adalah jawaban benar untuk soal ${questionIndex + 1}`);
        radio.addEventListener('change', () => {
          if (question.allowMultiple) {
            question.correctAnswers = radio.checked
              ? [...question.correctAnswers, answerIndex]
              : question.correctAnswers.filter(index => index !== answerIndex);
          } else {
            question.correctAnswers = [answerIndex];
          }
          question.correctAnswer = question.correctAnswers[0] ?? -1;
          markDirty();
        });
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
          question.correctAnswers = question.correctAnswers
            .filter(index => index !== answerIndex)
            .map(index => index > answerIndex ? index - 1 : index);
          question.correctAnswer = question.correctAnswers[0] ?? -1;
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

  async function apply() {
    try {
      const questions = QuizStore.validate(draft);
      const persisted = cloudMode
        ? (await QuizCloud.saveQuestions(questions), true)
        : QuizStore.save(questions);
      applyQuestions(questions);
      // Keep further draft edits separate from the active quiz bank.
      draft = JSON.parse(JSON.stringify(questions));
      dirty = false;
      element('save-state').textContent = cloudMode
        ? 'Tersimpan dan dibagikan secara online'
        : persisted ? 'Tersimpan di peramban ini' : 'Aktif untuk sesi ini';
      message(cloudMode
        ? 'Soal berhasil disimpan dan dibagikan kepada siswa.'
        : persisted ? 'Soal diterapkan dan tersimpan di peramban ini.' : QuizStore.getNotice(), !persisted);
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

  function bindEditorControls() {
    if (controlsInitialized) return;
    controlsInitialized = true;
    element('save').addEventListener('click', apply);
    element('add').addEventListener('click', () => {
      draft.push({ question: '', answers: ['', '', ''], allowMultiple: false, correctAnswers: [], correctAnswer: -1, explanation: '' });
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

  function showLogin(messageText = '') {
    element('tools').classList.add('hidden');
    element('login').classList.remove('hidden');
    const form = element('login-form');
    const canAuthenticate = typeof QuizCloud !== 'undefined' && QuizCloud.isOwnerConfigured();
    form.classList.toggle('hidden', !canAuthenticate);
    element('auth-status').textContent = messageText || (canAuthenticate
      ? ''
      : 'Pengaturan koneksi dan akun pemilik belum lengkap.');
  }

  async function openCloudEditor() {
    cloudMode = true;
    draft = await QuizCloud.loadQuestions() || QuizStore.defaults();
    dirty = false;
    element('login').classList.add('hidden');
    element('tools').classList.remove('hidden');
    element('save-state').textContent = 'Bank soal online siap dikelola';
    bindEditorControls();
    render();
  }

  async function initialize(onApply) {
    applyQuestions = onApply;
    bindEditorControls();

    const cloudAvailable = typeof QuizCloud !== 'undefined' && QuizCloud.isConfigured();
    if (!cloudAvailable) {
      if (window.location?.protocol === 'file:') {
        cloudMode = false;
        draft = QuizStore.load();
        element('logout').classList.add('hidden');
        element('login').classList.add('hidden');
        element('tools').classList.remove('hidden');
        render();
        if (QuizStore.getNotice()) message(QuizStore.getNotice(), true);
      } else {
        const messageText = typeof QuizCloud === 'undefined'
          ? 'Koneksi pengelola tidak termuat. Muat ulang halaman atau hubungi pengelola.'
          : 'Koneksi database kuis belum disiapkan. Pengelola perlu melengkapi pengaturan Supabase.';
        showLogin(messageText);
      }
      return;
    }

    showLogin();
    if (!QuizCloud.isOwnerConfigured()) return;

    element('login-form').addEventListener('submit', async event => {
      event.preventDefault();
      const button = element('login-submit');
      button.disabled = true;
      element('auth-status').textContent = 'Memeriksa akun…';
      try {
        await QuizCloud.signIn(element('email').value.trim(), element('password').value);
        element('password').value = '';
        await openCloudEditor();
      } catch (error) {
        element('auth-status').textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
    element('logout').addEventListener('click', async () => {
      if (!canLeave()) return;
      try {
        await QuizCloud.signOut();
        dirty = false;
        showLogin('Kamu sudah keluar dari pengelola kuis.');
      } catch (error) { message(error.message, true); }
    });

    try {
      if (await QuizCloud.getOwnerSession()) await openCloudEditor();
    } catch (error) {
      showLogin(error.message);
    }
  }

  return { initialize, canLeave };
})();
