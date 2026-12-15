// Reader behavior. Edit content.js to change chapters, page text, or quiz questions.
// No imports or fetch(): regular scripts let index.html work by double-clicking it.
'use strict';

const getElement = (id) => document.getElementById(id);
const mobileLayout = window.matchMedia('(max-width: 600px)');
const lastPage = BOOKLET_PAGES.length - 1;
const storageKey = 'booklet-page';
let quizQuestions = QuizStore.load();
const state = {
  page: restorePage(),
  zoom: 100,
  view: 'book',
  question: 0,
  score: 0,
  answered: false,
};

// Reading position is optional: some browsers block storage for local files.
function restorePage() {
  try {
    const savedPage = Number(localStorage.getItem(storageKey));
    return Number.isInteger(savedPage) ? Math.max(0, Math.min(lastPage, savedPage)) : 0;
  } catch {
    return 0;
  }
}

function savePage() {
  try {
    localStorage.setItem(storageKey, String(state.page));
  } catch {
    // Reading still works when the browser does not allow local storage.
  }
}

function pagesPerView() {
  return mobileLayout.matches ? 1 : 2;
}

function lastVisiblePage() {
  return Math.min(state.page + pagesPerView() - 1, lastPage);
}

// Build the sidebar and page selector from the editable content file.
function buildNavigation() {
  BOOKLET_CHAPTERS.forEach((chapter) => {
    const button = document.createElement('button');
    button.className = 'chapter';
    button.dataset.page = chapter.page;

    const icon = document.createElement('span');
    icon.className = 'ico';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = chapter.icon;

    const title = document.createElement('span');
    title.textContent = chapter.title;

    const number = document.createElement('small');
    number.textContent = chapter.page + 1;
    button.append(icon, title, number);
    button.addEventListener('click', () => {
      showView('book');
      goToPage(chapter.page);
    });
    getElement('contents').append(button);
  });

  BOOKLET_PAGES.forEach((page, index) => {
    getElement('pageSelect').add(new Option(`${index + 1} / ${BOOKLET_PAGES.length}`, index));
  });
  getElement('progress').setAttribute('aria-valuemax', BOOKLET_PAGES.length);
}

function renderReader() {
  const endPage = lastVisiblePage();
  const leftPage = BOOKLET_PAGES[state.page];
  const rightPage = BOOKLET_PAGES[state.page + 1];

  getElement('left').src = leftPage.image;
  getElement('left').alt = `Halaman ${state.page + 1} PDF — ${leftPage.text.replace(/\s+/g, ' ').slice(0, 100) || 'Halaman tanpa teks'}`;
  getElement('right').classList.toggle('hidden', !rightPage);
  if (rightPage) {
    getElement('right').src = rightPage.image;
    getElement('right').alt = `Halaman ${state.page + 2} PDF`;
  }

  getElement('pageSelect').value = state.page;
  getElement('transcript').textContent = BOOKLET_PAGES.slice(state.page, endPage + 1)
    .map((page, index) => {
      const text = page.text || 'Tidak ada teks yang dapat diekstrak pada halaman ini.';
      return `Halaman ${state.page + index + 1} PDF\n${text}`;
    })
    .join('\n\n');

  const progress = ((endPage + 1) / BOOKLET_PAGES.length) * 100;
  getElement('bar').style.width = `${progress}%`;
  getElement('progress').setAttribute('aria-valuenow', endPage + 1);
  const range = endPage > state.page ? `–${endPage + 1}` : '';
  getElement('status').textContent = `📖 Halaman ${state.page + 1}${range} dari ${BOOKLET_PAGES.length} · Selamat membaca, Sobat Remaja!`;

  ['first', 'prev', 'edgePrev'].forEach((id) => {
    getElement(id).disabled = state.page === 0;
  });
  ['last', 'next', 'edgeNext'].forEach((id) => {
    getElement(id).disabled = endPage === lastPage;
  });

  const activeChapter = BOOKLET_CHAPTERS.filter((chapter) => chapter.page <= state.page).at(-1);
  document.querySelectorAll('.chapter').forEach((button) => {
    const selected = Number(button.dataset.page) === activeChapter?.page;
    button.classList.toggle('selected', selected);
    if (selected) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });
  savePage();
}

function goToPage(page) {
  state.page = Math.max(0, Math.min(lastPage, page));
  getElement('viewport').scrollTop = 0;
  getElement('viewport').scrollLeft = 0;
  renderReader();
}

function nextPage() {
  if (lastVisiblePage() < lastPage) goToPage(state.page + pagesPerView());
}

function previousPage() {
  goToPage(state.page - pagesPerView());
}

// "Materi" opens the reader at the PDF's table of contents.
function showView(view) {
  if (!['book', 'materi', 'quiz', 'bmi', 'about', 'editor'].includes(view)) view = 'book';
  if (state.view === 'editor' && view !== 'editor' && !QuizEditor.canLeave()) {
    try { window.history.replaceState(null, '', '#editor'); } catch {}
    return;
  }
  const previousView = state.view;
  state.view = view === 'materi' ? 'book' : view;
  try { window.history.replaceState(null, '', `#${view}`); } catch {}
  ['book', 'quiz', 'bmi', 'about', 'editor'].forEach((name) => {
    getElement(`${name}-view`).classList.toggle('hidden', state.view !== name);
  });
  document.querySelectorAll('nav button').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === view);
  });

  const headings = {
    book: ['Yuk, mulai hidup sehat!', 'Kenali tubuhmu, bangun kebiasaan baikmu.'],
    quiz: ['Seberapa jauh kamu tahu?', 'Ulangi materi dengan kuis singkat.'],
    editor: ['Ruang untuk ide dan pengetahuan', 'Kelola bank soal tanpa perlu mengubah kode.'],
    bmi: ['Kenali IMT, pahami pertumbuhanmu', 'Hitung dan pelajari hasilmu dengan referensi sesuai umur.'],
    about: ['Kenalan dengan buku ini', 'Teman belajar untuk kebiasaan yang lebih baik.'],
  };
  const [heading, subtitle] = headings[state.view];
  getElement('heading').textContent = heading;
  getElement('subtitle').textContent = subtitle;
  if (view === 'materi') goToPage(2);
  if (state.view !== previousView) window.scrollTo?.({ top: 0 });
}

// Resize from the actual fitted book width, not the viewport width. This
// prevents a jump when the desktop book is narrower than its container.
function setZoom(zoom, anchor = null) {
  if (!Number.isFinite(zoom)) return;
  const spread = getElement('spread');
  const viewport = getElement('viewport');
  const before = spread.getBoundingClientRect?.();
  const viewportRect = viewport.getBoundingClientRect?.();
  const previousZoom = state.zoom;
  const nextZoom = Math.round(Math.max(100, Math.min(200, zoom)) * 100) / 100;
  state.zoom = nextZoom;

  if (nextZoom === 100) {
    spread.style.width = '100%';
    spread.style.maxWidth = '';
  } else {
    const fittedWidth = before?.width > 0 ? before.width / (previousZoom / 100) : 0;
    spread.style.width = fittedWidth > 0 ? `${fittedWidth * nextZoom / 100}px` : `${nextZoom}%`;
    spread.style.maxWidth = 'none';
  }

  // Keep the point under the cursor (or viewport centre for toolbar buttons)
  // at the same screen position while the image grows around it.
  const after = spread.getBoundingClientRect?.();
  if (before?.width > 0 && after?.width > 0 && viewportRect) {
    const clientX = Number.isFinite(anchor?.clientX) ? anchor.clientX : viewportRect.left + viewportRect.width / 2;
    const clientY = Number.isFinite(anchor?.clientY) ? anchor.clientY : viewportRect.top + viewportRect.height / 2;
    const ratio = after.width / before.width;
    viewport.scrollLeft += after.left + (clientX - before.left) * ratio - clientX;
    viewport.scrollTop += after.top + (clientY - before.top) * ratio - clientY;
  }
  if (nextZoom === 100) {
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
  }
  getElement('zoomLabel').textContent = `${Math.round(nextZoom)}%`;
  getElement('zoomOut').disabled = nextZoom === 100;
  getElement('zoomIn').disabled = nextZoom === 200;
}

function bindBookPinchZoom() {
  const viewport = getElement('viewport');
  let gestureStartZoom = null;

  // Chrome/Edge/Firefox generally report a trackpad pinch as Ctrl + wheel.
  // A real Ctrl + mouse wheel works as a fallback; plain scrolling is untouched.
  viewport.addEventListener('wheel', event => {
    if (state.view !== 'book' || !event.ctrlKey || !event.cancelable || !Number.isFinite(event.deltaY)) return;
    event.preventDefault();
    if (gestureStartZoom !== null) return; // Safari may emit both event types.
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? (viewport.clientHeight || 720) : 1;
    const delta = Math.max(-100, Math.min(100, event.deltaY * unit));
    setZoom(state.zoom * Math.exp(-delta * 0.004), event);
  }, { passive: false });

  // WebKit/Safari gesture events supply a scale relative to gesture start.
  viewport.addEventListener('gesturestart', event => {
    if (state.view !== 'book' || !event.cancelable) return;
    event.preventDefault();
    gestureStartZoom = state.zoom;
  }, { passive: false });
  viewport.addEventListener('gesturechange', event => {
    if (state.view !== 'book' || gestureStartZoom === null || !event.cancelable) return;
    event.preventDefault();
    if (Number.isFinite(event.scale) && event.scale > 0) setZoom(gestureStartZoom * event.scale, event);
  }, { passive: false });
  viewport.addEventListener('gestureend', event => {
    if (gestureStartZoom !== null && event.cancelable) event.preventDefault();
    gestureStartZoom = null;
  }, { passive: false });
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await getElement('reader').requestFullscreen();
    }
  } catch {
    getElement('status').textContent = 'Mode layar penuh tidak tersedia di peramban ini.';
  }
}

function bindReaderControls() {
  document.querySelectorAll('nav button').forEach((button) => {
    button.addEventListener('click', () => showView(button.dataset.view));
  });
  getElement('startReading').addEventListener('click', () => {
    showView('book');
    goToPage(0);
  });
  ['prev', 'edgePrev'].forEach((id) => getElement(id).addEventListener('click', previousPage));
  ['next', 'edgeNext'].forEach((id) => getElement(id).addEventListener('click', nextPage));
  getElement('first').addEventListener('click', () => goToPage(0));
  getElement('last').addEventListener('click', () => {
    goToPage(Math.max(0, lastPage - pagesPerView() + 1));
  });
  getElement('pageSelect').addEventListener('change', (event) => goToPage(Number(event.target.value)));
  getElement('zoomOut').addEventListener('click', () => setZoom(state.zoom - 25));
  getElement('zoomIn').addEventListener('click', () => setZoom(state.zoom + 25));
  getElement('resetZoom').addEventListener('click', () => setZoom(100));
  getElement('fullscreen').classList.toggle('hidden', !document.fullscreenEnabled);
  getElement('fullscreen').addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    getElement('fullscreen').textContent = document.fullscreenElement
      ? '⛶ Keluar layar penuh'
      : '⛶ Layar penuh';
  });
  mobileLayout.addEventListener('change', () => {
    setZoom(100);
    renderReader();
  });
}

function bindKeyboardAndSwipe() {
  document.addEventListener('keydown', (event) => {
    // Leave arrow keys alone when a form control or button has focus.
    const controlFocused = /INPUT|SELECT|TEXTAREA|BUTTON/.test(event.target.tagName);
    if (state.view !== 'book' || controlFocused || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      nextPage();
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      previousPage();
    }
  });

  let touchStart = null;
  const viewport = getElement('viewport');
  viewport.addEventListener('touchstart', (event) => {
    touchStart = event.touches.length === 1
      ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
      : null;
  }, { passive: true });
  viewport.addEventListener('touchcancel', () => { touchStart = null; });
  viewport.addEventListener('touchend', (event) => {
    if (!touchStart || state.zoom !== 100) return;
    const distanceX = event.changedTouches[0].clientX - touchStart.x;
    const distanceY = event.changedTouches[0].clientY - touchStart.y;
    // Ignore vertical scrolling and short movements. Zoomed pages scroll normally.
    if (Math.abs(distanceX) > 60 && Math.abs(distanceX) > Math.abs(distanceY) * 1.5) {
      if (distanceX < 0) nextPage();
      else previousPage();
    }
    touchStart = null;
  }, { passive: true });
}


// Keep quiz management separate from question and answer content.
function addQuizManagementButton(panel) {
  const toolbar = document.createElement('div');
  toolbar.className = 'quiz-management';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'quiz-management-button';
  button.textContent = '⚙  Kelola soal';
  button.addEventListener('click', () => showView('editor'));
  toolbar.append(button);
  panel.append(toolbar);
}

// Quiz feedback is shown once per question to prevent duplicate scoring.
function submitAnswer(answerIndex) {
  if (state.answered) return;
  state.answered = true;
  const question = quizQuestions[state.question];
  const isCorrect = answerIndex === question.correctAnswer;
  if (isCorrect) state.score += 1;

  document.querySelectorAll('.choice').forEach((button, index) => {
    button.disabled = true;
    button.classList.toggle('correct', index === question.correctAnswer);
    button.classList.toggle('wrong', index === answerIndex && !isCorrect);
  });
  getElement('feedback').textContent = `${isCorrect ? 'Betul!' : 'Belum tepat.'} ${question.explanation}`;
  getElement('continue').classList.remove('hidden');
}

function renderQuiz() {
  const panel = getElement('quiz-view');
  state.answered = false;
  if (state.question === quizQuestions.length) {
    panel.innerHTML = `
      <p class="eyebrow">KUIS SELESAI</p>
      <h2>Kerja bagus, Sobat Remaja! 🌱</h2>
      <p>Jawaban benar: <strong>${state.score} dari ${quizQuestions.length}</strong>.
        Kamu bisa kembali membaca materi atau mencoba lagi.</p>
      <button class="primary" id="retry">Coba lagi</button>
    `;
    getElement('retry').addEventListener('click', () => {
      state.question = 0;
      state.score = 0;
      renderQuiz();
    });
    addQuizManagementButton(panel);
    return;
  }

  const question = quizQuestions[state.question];
  // Only the fixed interface uses HTML templates; editable content uses textContent.
  panel.innerHTML = `
    <p class="eyebrow">KUIS PENGETAHUAN · ${state.question + 1} / ${quizQuestions.length}</p>
    <div class="quiz-progress" aria-hidden="true"><span style="width:${(state.question / quizQuestions.length) * 100}%"></span></div>
    <h2 id="questionTitle"></h2>
    <div id="answers"></div>
    <p id="feedback" aria-live="polite"></p>
    <button class="primary hidden" id="continue"></button>
  `;
  getElement('questionTitle').textContent = question.question;
  question.answers.forEach((answer, index) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.textContent = `${String.fromCharCode(65 + index)}. ${answer}`;
    button.addEventListener('click', () => submitAnswer(index));
    getElement('answers').append(button);
  });
  getElement('continue').textContent = state.question === quizQuestions.length - 1
    ? 'Lihat hasil'
    : 'Soal berikutnya';
  getElement('continue').addEventListener('click', () => {
    state.question += 1;
    renderQuiz();
  });
  addQuizManagementButton(panel);
}

// Startup: deferred scripts run after the HTML has been parsed.
buildNavigation();
bindReaderControls();
bindKeyboardAndSwipe();
bindBookPinchZoom();
renderReader();
setZoom(100);
renderQuiz();

// Keep the calculator UI separate from booklet and quiz behavior.
initializeBmiCalculator();


// Applying a new bank restarts the quiz, keeping question indexes and scores valid.
QuizEditor.initialize((questions) => {
  quizQuestions = questions;
  state.question = 0;
  state.score = 0;
  state.answered = false;
  renderQuiz();
});
window.addEventListener('hashchange', () => showView(window.location.hash.slice(1)));
if (window.location?.hash) showView(window.location.hash.slice(1));
