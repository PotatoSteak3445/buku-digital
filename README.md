# Interactive nutrition booklet

An interactive booklet for Indonesian high-school students. The local copy remains usable offline; the GitHub Pages version uses an online Supabase database for shared quiz questions and needs internet for the online quiz/editor.

## Open the project

For the local copy, double-click **index.html** and open it in a modern browser. No PHP, local server, installation, or terminal is needed. The shared quiz features on GitHub Pages require internet and Supabase setup; see [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

Keep the folder together when sharing it. Sending only `index.html` will no longer include its images, styles, or scripts.

## Where to edit

| File | Purpose |
| --- | --- |
| `index.html` | Header, reader controls, about section, and other fixed interface text |
| `assets/css/styles.css` | Structural reader/calculator styling |
| `assets/css/theme.css` | Modern visual theme, typography, shared components, editor and responsive polish |
| `assets/js/content.js` | Page data, chapter links, and the original four default questions |
| `assets/js/quiz-custom.js` | Optional exported question bank distributed with the project |
| `assets/js/quiz-store.js` | Question-bank validation and local JSON backup helpers |
| `assets/js/cloud-config.js` | Public Supabase URL/key and owner account UUID placeholders |
| `assets/js/quiz-cloud.js` | Shared database reads, owner sign-in and quiz saving |
| `assets/js/quiz-editor.js` | Owner login and question editing interface |
| `supabase/setup.sql` | Database schema and read/write access policies |
| `SUPABASE_SETUP.md` | Database setup and publishing guide |
| `assets/js/bmi-reference.js` | Local WHO 2007 monthly reference data (generated from CSV) |
| `assets/js/bmi.js` | BMI validation, calculation, teen BMI-for-age interpretation, and form behavior |
| `assets/data/` | WHO reference CSV extracts and source/method documentation |
| `scripts/build-bmi-reference.py` | Optional developer-only regeneration of the reference JS |
| `tests/bmi.test.cjs` | Dependency-free numerical and simulated interface tests |
| `assets/js/app.js` | Navigation, zoom, fullscreen, swipe gestures, saved reading position, and quiz behavior |
| `assets/images/page-01.jpg` … `page-26.jpg` | Booklet page images extracted from the original PDF |
| `Buku Saku Digital (10 x 13.5 cm).pdf` | Original PDF used by the download button |
| `PETUNJUK.txt` | Usage instructions in Indonesian |

## Common changes

**Change the colors:** edit the variables in `:root` at the top of `styles.css`. For example, `--blue` controls the main accent color. The tablet and phone layout rules are near the bottom.

**Change a heading or button label:** find its Indonesian text in `index.html`. Some changing labels, such as the reading progress and quiz feedback, are in `app.js`.

**Change a chapter:** edit an object in `BOOKLET_CHAPTERS` in `content.js`. `page` is an array index: `0` means PDF page 1, `7` means PDF page 8. Keep chapters in ascending page order.

**Change a quiz question:** the owner opens `https://potatosteak3445.github.io/buku-digital/#editor`, signs in, and saves edits to the shared database. Students have no editor button. In the editor, turn on **Soal ini memiliki lebih dari satu jawaban benar** for check-all-that-apply questions, then mark every correct option. Students must select the full correct set and use **Periksa jawaban**. Existing single-answer banks continue to load. To edit the original fallback bank, edit `QUIZ_QUESTIONS` in `content.js`; older questions use zero-based `correctAnswer`, while multi-answer questions use `allowMultiple: true` and `correctAnswers: [index, ...]`.

**Replace a booklet page:** replace its JPG in `assets/images`, keeping the filename. Also update its `text` entry in `BOOKLET_PAGES`; this supplies a short accessible description for the page image. You can add or remove page entries, but update chapter targets and quiz page references accordingly.

Replacing the PDF alone does not update the reader: its pages are separate JPG images. The visible booklet text is part of those images; editing `text` changes only the image's accessible description.

## How the code runs

1. The browser reads `index.html` and loads `styles.css`.
2. Deferred scripts run in order: `content.js`, `quiz-custom.js`, `quiz-store.js`, `cloud-config.js`, Supabase JS, `quiz-cloud.js`, `quiz-editor.js`, `bmi-reference.js`, `bmi.js`, then `app.js`.
3. `buildNavigation()` creates chapter buttons and the page selector.
4. `renderReader()` displays the current pages; `goToPage()` changes the reading position.
5. `renderQuiz()` displays a question; `submitAnswer()` checks it and updates the score.

The Supabase client is loaded from jsDelivr for hosted online quiz access. The rest of the site uses local project assets. A local `file://` copy keeps its browser-local quiz behavior when cloud settings are not configured.

The desktop layout shows two pages; phones show one. Saved reading position depends on whether the browser permits local storage. Fullscreen is shown only when supported.

## Source notes

The original PDF has 26 pages, including alternative versions and unfinished pages. They remain in their original order. Navigation refers to PDF page order, which may differ from printed page numbers. The PDF's educational claims have not been independently reviewed.

## Hitung IMT

The Indonesian **Hitung IMT** tab supports completed ages 10–120 years. Users enter weight in kg, height in cm, and completed years; additional months are optional and blank means 0. Sex is required only for teen assessment. It accepts decimal commas or dots, validates inputs, shows field-specific errors, and offers example/reset controls.

The result includes BMI, WHO category, an accessible mode-specific visual scale, supportive interpretation, and calculation steps. Teen results include BMI-for-age z-scores; adult results do not. Editing inputs immediately hides stale results. Very extreme teen z-scores request measurement review rather than displaying a category. Data stays in memory; this calculator does not save measurements or send them to a server.

Teen classification uses sex- and age-specific WHO 2007 LMS data through 19 years 0 months (228 months), including WHO's extended-tail z-score method. Above that endpoint, the application switches explicitly to international adult BMI categories: <18.5 underweight, 18.5–<25 normal, 25–<30 overweight, ≥30 obesity. This transition is an application choice at the end of the bundled WHO age reference; it does not extend or extrapolate teen data. Sex becomes disabled and optional for adult mode. Entering 19 with blank months still uses the 228-month teen row; entering 19 years 1–11 months or 20+ years uses adult mode. The form and guide explain the active reference. Categories use unrounded values. The formula and reference guide are in Indonesian under the form, including a link to the booklet's balanced-nutrition page. Reference links need internet; the calculation itself is offline.

See `assets/data/README.md` for primary sources, input guardrails, method, and regeneration instructions. Change the calculator structure/copy in `index.html`, scoped styling at the end of `styles.css`, and behavior in `bmi.js`. Keep the deferred scripts in their current order.

Run checks during development (end users do not need these commands):

```bash
node --check assets/js/bmi.js
node --check assets/js/bmi-reference.js
node --check assets/js/app.js
node tests/bmi.test.cjs
```

The eleven tests cover BMI arithmetic, WHO worked examples, 218 monthly rows against published rounded SD tables, all category boundaries, input validation, sex-specific results, measurement review, adult cutoff boundaries, optional months, the teen/adult age transition, simulated form/view transitions, and asset paths. They do not verify actual browser layout or establish clinical validation.


## Quiz editor and sharing your own questions

The student pages do not show a quiz-management button. The owner opens `https://potatosteak3445.github.io/buku-digital/#editor` and signs in with the owner account. The direct URL is not the security control: Supabase Auth checks the owner, and database Row Level Security separately limits who can write.

1. Edit a question, its answer choices, the correct-answer radio button, and optional explanation.
2. Use **Tambah soal**, **Tambah pilihan**, or **Hapus** as needed (1–100 questions, 2–6 answers each). Empty questions/choices, duplicate answers, and missing correct answers cannot be applied.
3. Select **Simpan & terapkan**. The quiz restarts using the new bank, which students load from Supabase. Unsaved drafts do not affect the active quiz.
4. **Pulihkan soal bawaan** asks for confirmation, then saves the original four questions to the shared database. Download a backup first to preserve custom work.

**Database access:** students can read the shared question bank without accounts. Only the UUID added to `quiz_admins` can insert or update the bank. Policies are in `supabase/setup.sql`; configure the project as described in `SUPABASE_SETUP.md`.

**Personal backup:** **Unduh cadangan JSON** downloads the current valid draft; **Impor cadangan** loads it as a draft, which you must apply. Exporting is not the same as applying. Imports validate version, size (up to 1 MB), and every question before replacing the draft.

The owner authentication and database are online and need internet. The local `file://` copy can still use the browser-local editor, but those local edits do not sync to GitHub Pages. Questions and explanations are inserted with `textContent`, so HTML-looking content is treated as text.

## Visual styling

`theme.css` loads after `styles.css` and provides the shared blue/navy/teal visual refresh: a gradient title banner, clearer typography, more readable labels, softer cards, improved buttons, quiz progress, responsive editor fields, and a sticky apply toolbar. It uses system fonts and local CSS only. Edit structural behavior in `styles.css`, and visual presentation in `theme.css`; the later stylesheet intentionally overrides earlier visual properties. The underlying PDF page artwork is unchanged.


## Pinch zoom and offline sharing (5 December 2026)

With the pointer over the book, pinch the trackpad to zoom; **Ctrl + mouse wheel** is a fallback. The zoom remains between 100% and 200%, anchors to the pointer, and uses the actual fitted book width to avoid a first-step jump. Ordinary scrolling pans enlarged pages. The existing +/− and reset controls remain; reset returns to fitted size and clears pan offsets. Normal page zoom outside the reader is unchanged.

Chrome/Edge/Firefox-style Ctrl-wheel pinch events and Safari/WebKit gesture events are handled, with duplicate-event protection. Availability depends on the browser, hardware, and OS gesture settings. Native touchscreen/browser page zoom is not globally disabled. Actual hardware gestures have not been tested in this environment.

Implementation references: [MDN wheel events](https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event), [Apple GestureEvent scaling](https://developer.apple.com/documentation/webkitjs/gestureevent/1632653-scale). These links are documentation only, not runtime dependencies.

**Offline/local mode:** booklet pages, calculator, and fallback quiz remain in the project. The online quiz/editor uses Supabase and the Supabase client CDN. Changes made in local mode are browser-only and do not affect students.

Before the cloud integration, `node tests/reader-zoom.test.cjs` (5), `node tests/quiz-editor.test.cjs` (6), and `node tests/bmi.test.cjs` (11) passed: **22 tests**. Those simulated tests do not cover Supabase Auth, database policies, or real browser rendering. The cloud integration has not been tested yet.
