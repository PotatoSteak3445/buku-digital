// Shared question-bank rules. Defaults in content.js are never mutated.
// Browser saves apply to this copy of index.html; export for backups/sharing.
'use strict';
const QuizStore = (() => {
  const storageKey = 'booklet-quiz-v1';
  let sessionQuestions = null;
  let notice = '';
  const clone = (value) => JSON.parse(JSON.stringify(value));

  function validate(questions) {
    if (!Array.isArray(questions) || questions.length < 1 || questions.length > 100) {
      throw new Error('Bank kuis harus berisi 1–100 soal.');
    }
    return questions.map((item, index) => {
      const prefix = `Soal ${index + 1}: `;
      if (!item || typeof item.question !== 'string' || !item.question.trim() || item.question.length > 1000) {
        throw new Error(prefix + 'isi pertanyaan (maksimal 1.000 karakter).');
      }
      if (!Array.isArray(item.answers) || item.answers.length < 2 || item.answers.length > 6 ||
          item.answers.some(answer => typeof answer !== 'string' || !answer.trim() || answer.length > 500)) {
        throw new Error(prefix + 'isi 2–6 pilihan jawaban (maksimal 500 karakter per pilihan).');
      }
      if (new Set(item.answers.map(answer => answer.trim().toLowerCase())).size !== item.answers.length) {
        throw new Error(prefix + 'pilihan jawaban tidak boleh sama.');
      }
      const correctAnswers = Array.isArray(item.correctAnswers)
        ? item.correctAnswers
        : Number.isInteger(item.correctAnswer) ? [item.correctAnswer] : [];
      if (correctAnswers.length < 1 || correctAnswers.some(answerIndex =>
        !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= item.answers.length) ||
          new Set(correctAnswers).size !== correctAnswers.length) {
        throw new Error(prefix + 'tandai minimal satu jawaban benar.');
      }
      const allowMultiple = item.allowMultiple === true || correctAnswers.length > 1;
      if (item.explanation !== undefined && (typeof item.explanation !== 'string' || item.explanation.length > 2000)) {
        throw new Error(prefix + 'penjelasan maksimal 2.000 karakter.');
      }
      return {
        question: item.question.trim(),
        answers: item.answers.map(answer => answer.trim()),
        allowMultiple,
        correctAnswers,
        // Keep the original single-index field for older exported banks/tools.
        correctAnswer: correctAnswers[0],
        explanation: (item.explanation || '').trim(),
      };
    });
  }

  function defaults() { return validate(clone(QUIZ_QUESTIONS)); }

  function load() {
    if (sessionQuestions) return clone(sessionQuestions);
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved !== null) return validate(JSON.parse(saved));
    } catch {
      notice = 'Simpanan peramban tidak dapat dibaca. Gunakan impor cadangan jika diperlukan.';
    }
    if (window.QUIZ_CUSTOM_QUESTIONS) {
      try { return validate(window.QUIZ_CUSTOM_QUESTIONS); }
      catch { notice = 'Berkas kuis khusus tidak valid. Soal bawaan digunakan.'; }
    }
    return defaults();
  }

  function save(questions) {
    const validated = validate(questions);
    sessionQuestions = clone(validated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(validated));
      notice = '';
      return true;
    } catch {
      notice = 'Peramban tidak mengizinkan penyimpanan. Soal aktif hanya selama halaman ini terbuka. Unduh cadangan atau berkas proyek sebelum menutup.';
      return false;
    }
  }

  function parseBackup(text) {
    if (text.length > 1000000) throw new Error('Ukuran cadangan maksimal 1 MB.');
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error('Berkas bukan JSON yang valid. Pilih cadangan kuis dari aplikasi ini.'); }
    if (data?.version !== 1) throw new Error('Versi cadangan tidak didukung.');
    return validate(data.questions);
  }

  function backup(questions) {
    return JSON.stringify({ version: 1, questions: validate(questions) }, null, 2);
  }

  function projectScript(questions) {
    // Escape HTML delimiters so exported question text remains inert even if
    // someone later embeds this data in an HTML script element.
    const json = JSON.stringify(validate(questions), null, 2)
      .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return '// Bank soal yang diekspor dari Kelola Kuis.\nwindow.QUIZ_CUSTOM_QUESTIONS = ' + json + ';\n';
  }

  return { load, save, defaults, validate, parseBackup, backup, projectScript, getNotice: () => notice };
})();
