// Reader behavior. Edit content.js to change chapters and default quiz questions.
// Regular scripts preserve double-click local use; hosted shared quizzes use Supabase.
'use strict';

const getElement = (id) => document.getElementById(id);
const mobileLayout = window.matchMedia('(max-width: 600px)');
const lastPage = BOOKLET_PAGES.length - 1;
const storageKey = 'booklet-page';
const imagePreloads = new Map();
const cloudSettingsPresent = Boolean(window.QUIZ_CLOUD_CONFIG?.projectUrl && window.QUIZ_CLOUD_CONFIG?.publishableKey);
const cloudRequired = document.querySelector?.('meta[name="quiz-cloud"]')?.content === 'required';
const cloudQuizExpected = cloudSettingsPresent || cloudRequired;
const cloudQuizEnabled = cloudSettingsPresent && typeof QuizCloud !== 'undefined' && QuizCloud.isConfigured();
let quizQuestions = cloudQuizExpected ? QuizStore.defaults() : QuizStore.load();
let quizLoading = cloudQuizEnabled;
let quizLoadWarning = cloudQuizExpected && !cloudQuizEnabled
  ? 'Kuis online belum tersambung. Muat ulang halaman atau hubungi pengelola.'
  : '';
const state = {
  page: restorePage(),
  zoom: 100,
  view: 'book',
  question: 0,
  score: 0,
  answered: false,
  selectedAnswers: [],
  turning: false,
};

if (quizLoading) {
  QuizCloud.loadQuestions()
    .then((questions) => { if (questions) quizQuestions = questions; })
    .catch(() => { quizLoadWarning = 'Kuis online belum dapat dimuat. Soal bawaan ditampilkan sementara.'; })
    .finally(() => {
      quizLoading = false;
      renderQuiz();
    });
}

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
  prefetchAdjacentSpreads();
}

// Cache decoded page images so a normal next/previous turn is ready on arrival.
function preloadPageImage(source) {
  if (imagePreloads.has(source)) return imagePreloads.get(source);

  const preload = new Promise((resolve) => {
    const image = new Image();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (typeof image.decode === 'function') {
        image.decode().catch(() => {}).then(resolve);
      } else {
        resolve();
      }
    };
    image.addEventListener('load', finish, { once: true });
    image.addEventListener('error', finish, { once: true });
    image.src = source;
    if (image.complete) finish();
  });
  imagePreloads.set(source, preload);
  return preload;
}

function prefetchAdjacentSpreads() {
  const step = pagesPerView();
  const adjacentPages = [state.page - step, state.page + step]
    .filter((page) => page >= 0 && page <= lastPage);

  adjacentPages.forEach((page) => {
    [BOOKLET_PAGES[page], BOOKLET_PAGES[page + 1]]
      .filter(Boolean)
      .forEach((bookletPage) => preloadPageImage(bookletPage.image));
  });
}

function goToPage(page, animate = true) {
  if (state.turning) return;
  const targetPage = Math.max(0, Math.min(lastPage, page));
  if (targetPage === state.page) return;

  const direction = targetPage > state.page ? 'next' : 'previous';
  const turningPage = getElement('pageTurn');
  const front = getElement('turnFront');
  const back = getElement('turnBack');
  // The CSS switches to one visible page at tablet widths, even though the
  // reading controls keep their two-page step until the phone breakpoint.
  const singlePageLayout = window.matchMedia('(max-width: 850px)').matches;

  if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const frontPage = singlePageLayout
      ? BOOKLET_PAGES[state.page]
      : BOOKLET_PAGES[direction === 'next' ? state.page + 1 : state.page];
    const backPage = singlePageLayout
      ? BOOKLET_PAGES[targetPage]
      : BOOKLET_PAGES[direction === 'next' ? targetPage : targetPage + 1];

    if (frontPage && backPage) {
      state.turning = true;
      const imagesNeededForTurn = [
        frontPage,
        backPage,
        BOOKLET_PAGES[targetPage],
        BOOKLET_PAGES[targetPage + 1],
      ]
        .filter(Boolean)
        .map((bookletPage) => preloadPageImage(bookletPage.image));

      // Keep the old spread in place while assets load. Starting only after
      // decoding prevents the last frame from showing one new page and one old.
      Promise.all(imagesNeededForTurn).then(() => {
        front.src = frontPage.image;
        back.src = backPage.image;

        // Put the page that will be revealed underneath the turning sheet.
        // Without this, the new back face appears beside the old opposite page
        // until renderReader() runs after animationend.
        if (singlePageLayout) {
          // Mobile shows one page, so put the destination underneath the
          // turning sheet. This keeps the new page visible even on browsers
          // that briefly fail to paint the sheet's back face during a 3D turn.
          getElement('left').src = BOOKLET_PAGES[targetPage].image;
        } else if (direction === 'next') {
          const revealedRightPage = BOOKLET_PAGES[targetPage + 1];
          if (revealedRightPage) getElement('right').src = revealedRightPage.image;
        } else if (direction === 'previous') {
          getElement('left').src = BOOKLET_PAGES[targetPage].image;
        }

        turningPage.classList.remove('hidden', 'next', 'previous', 'turning-next', 'turning-previous');
        turningPage.classList.add(direction, `turning-${direction}`);

        let turnFinished = false;
        const finishTurn = () => {
          if (turnFinished) return;
          turnFinished = true;
          turningPage.removeEventListener('animationend', finishTurn);
          turningPage.classList.add('hidden');
          turningPage.classList.remove('next', 'previous', 'turning-next', 'turning-previous');
          state.turning = false;
          state.page = targetPage;
          getElement('viewport').scrollTop = 0;
          getElement('viewport').scrollLeft = 0;
          renderReader();
        };
        turningPage.addEventListener('animationend', finishTurn, { once: true });
        window.setTimeout(finishTurn, 750);
      });
      return;
    }
  }

  state.page = targetPage;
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
// Quiz feedback is shown once per question to prevent duplicate scoring.
function submitAnswer(answerIndices) {
  if (state.answered) return;
  state.answered = true;
  const question = quizQuestions[state.question];
  const expectedAnswers = Array.isArray(question.correctAnswers)
    ? question.correctAnswers
    : [question.correctAnswer];
  const selectedAnswers = [...(Array.isArray(answerIndices) ? answerIndices : [answerIndices])]
    .sort((a, b) => a - b);
  const correctAnswers = [...expectedAnswers].sort((a, b) => a - b);
  const isCorrect = selectedAnswers.length === correctAnswers.length &&
    selectedAnswers.every((answer, index) => answer === correctAnswers[index]);
  if (isCorrect) state.score += 1;

  document.querySelectorAll('.choice').forEach((button, index) => {
    button.disabled = true;
    button.classList.toggle('correct', correctAnswers.includes(index));
    button.classList.toggle('wrong', selectedAnswers.includes(index) && !correctAnswers.includes(index));
  });
  getElement('feedback').textContent = `${isCorrect ? 'Betul!' : 'Belum tepat.'} ${question.explanation}`.trim();
  const continueButton = getElement('continue');
  continueButton.textContent = state.question === quizQuestions.length - 1
    ? 'Lihat hasil'
    : 'Soal berikutnya';
  continueButton.disabled = false;
  continueButton.classList.remove('hidden');
}

function chooseAnswer(answerIndex) {
  if (state.answered) return;
  const question = quizQuestions[state.question];
  if (!question.allowMultiple) {
    submitAnswer([answerIndex]);
    return;
  }

  state.selectedAnswers = state.selectedAnswers.includes(answerIndex)
    ? state.selectedAnswers.filter(index => index !== answerIndex)
    : [...state.selectedAnswers, answerIndex];
  document.querySelectorAll('.choice').forEach((button, index) => {
    const selected = state.selectedAnswers.includes(index);
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  getElement('continue').disabled = state.selectedAnswers.length === 0;
}

function renderQuiz() {
  const panel = getElement('quiz-view');
  state.answered = false;
  if (quizLoading) {
    panel.innerHTML = '<p role="status">Memuat kuis…</p>';
    return;
  }

  if (state.question === quizQuestions.length) {
    const questionCount = quizQuestions.length;
    const percentage = questionCount ? Math.round((state.score / questionCount) * 100) : 0;
    const result = percentage === 100
      ? { icon: '🏆', title: 'Sempurna! Kamu jago banget!', message: 'Semua jawabanmu benar. Pengetahuan sehatmu keren sekali!' }
      : percentage >= 70
        ? { icon: '🌟', title: 'Hebat! Kamu sudah paham!', message: 'Sebagian besar jawabanmu benar. Terus jaga kebiasaan sehatmu, ya!' }
        : percentage >= 40
          ? { icon: '🌱', title: 'Usahamu keren!', message: 'Kamu sudah punya bekal yang baik. Baca lagi materinya agar makin mantap!' }
          : { icon: '💪', title: 'Tetap semangat, Sobat Remaja!', message: 'Belajar itu proses. Yuk, baca lagi materinya lalu coba sekali lagi!' };
    panel.innerHTML = `
      <section class="quiz-celebration" aria-labelledby="quiz-result-title">
        <div class="celebration-sparkles" aria-hidden="true"><span>✦</span><span>✿</span><span>✦</span></div>
        <p class="eyebrow">🎉 KUIS SELESAI 🎉</p>
        <div class="quiz-score-badge" role="img" aria-label="Skor ${state.score} dari ${questionCount}">
          <span class="quiz-result-icon" aria-hidden="true">${result.icon}</span>
          <strong>${state.score}<small> / ${questionCount}</small></strong>
          <span class="quiz-score-caption">jawaban benar</span>
        </div>
        <h2 id="quiz-result-title">${result.title}</h2>
        <p class="quiz-result-message">${result.message}</p>
        <div class="quiz-result-actions">
          <button class="primary" id="retry">🔄 Coba lagi</button>
          <button class="quiz-review" id="review-material">📖 Baca materi lagi</button>
        </div>
      </section>
    `;
    getElement('retry').addEventListener('click', () => {
      state.question = 0;
      state.score = 0;
      renderQuiz();
    });
    getElement('review-material').addEventListener('click', () => showView('materi'));
    if (quizLoadWarning) {
      const warning = document.createElement('p');
      warning.className = 'editor-status error-message';
      warning.textContent = quizLoadWarning;
      panel.prepend(warning);
    }
    return;
  }

  const question = quizQuestions[state.question];
  state.selectedAnswers = [];
  // Only the fixed interface uses HTML templates; editable content uses textContent.
  panel.innerHTML = `
    <p class="eyebrow">KUIS PENGETAHUAN · ${state.question + 1} / ${quizQuestions.length}</p>
    <div class="quiz-progress" aria-hidden="true"><span style="width:${(state.question / quizQuestions.length) * 100}%"></span></div>
    <h2 id="questionTitle"></h2>
    ${question.allowMultiple ? '<p class="quiz-multi-instruction">☑ Pilih semua jawaban yang benar.</p>' : ''}
    <div id="answers"></div>
    <p id="feedback" aria-live="polite"></p>
    <button class="primary ${question.allowMultiple ? '' : 'hidden'}" id="continue" ${question.allowMultiple ? 'disabled' : ''}>Periksa jawaban</button>
  `;
  getElement('questionTitle').textContent = question.question;
  question.answers.forEach((answer, index) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.textContent = `${String.fromCharCode(65 + index)}. ${answer}`;
    if (question.allowMultiple) button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => chooseAnswer(index));
    getElement('answers').append(button);
  });
  getElement('continue').textContent = question.allowMultiple
    ? 'Periksa jawaban'
    : state.question === quizQuestions.length - 1 ? 'Lihat hasil' : 'Soal berikutnya';
  getElement('continue').addEventListener('click', () => {
    if (question.allowMultiple && !state.answered) {
      submitAnswer(state.selectedAnswers);
      return;
    }
    state.question += 1;
    renderQuiz();
  });
  if (quizLoadWarning) {
    const warning = document.createElement('p');
    warning.className = 'editor-status error-message';
    warning.textContent = quizLoadWarning;
    panel.prepend(warning);
  }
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
