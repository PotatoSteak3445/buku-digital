# Project handoff — Interactive nutrition booklet

Last updated: 18 December 2026 (Asia/Jakarta).

This is the continuity document for a future assistant or developer. Read this before changing the project, then inspect the current source files. It records the conversation, decisions, implementation, and verification limits; it is not a claim that every feature has been tested in a real browser.

## 1. User context and communication preferences

- **Preserve the control panel below the book alongside pinch zoom.** The user explicitly likes and wants to keep its zoom buttons/reset, page navigation/selector, and fullscreen control; gesture support supplements this panel.
- **Keep `PROJECT_HANDOFF.md` updated whenever making project changes.** This is an explicit standing user instruction. Update affected descriptions, decisions, verification results, limitations, and remaining work in the same work session so the handoff reflects the current project.
- The user is making a website for a friend studying nutrition (“jurusan gizi”). The friend created the educational booklet as a PDF and is not very comfortable with technical setup.
- The user may give instructions in English, Indonesian, or both.
- **Always reply to the user in English.** The assistant initially replied in Indonesian, and the user explicitly corrected this.
- **The project interface and educational content must be in Indonesian.** English developer comments and documentation are already used so the user can understand and modify the code.
- The user wants understandable, readable source code, not compressed/minified code or huge embedded image strings.
- The user liked the first version's appearance and requested a readability refactor rather than a redesign.
- Development is incremental: build a base first, then make changes as the user supplies feedback.

## 2. Objective and hard requirements

Create an interactive digital booklet about preventing obesity for class 10 SMA/MA students, using the supplied PDF and the user's example screenshot as the visual direction.

The key usability requirement is that the friend can **double-click `index.html` to open the project**. There must be no need to open a terminal, run a development server, install dependencies, or configure PHP.

Originally, the user suggested PHP/HTML and a single file. The assistant explained that PHP requires a server and chose static HTML/CSS/JavaScript. The user later clarified that multiple files are completely fine: only the opening workflow needs to remain simple. **Do not treat single-file packaging as a current requirement.**

Initial scope was a local, offline project. The user has since approved GitHub Pages hosting with an online Supabase database and owner authentication for shared quiz edits; the scaffold and setup guide are recorded in section 23. The real Supabase project still needs to be created/configured by the user, so cloud sync is not live yet.

## 3. Workspace and source material

Project directory:

`/home/potato/Documents/JOKI WEB SKRIPSI`

Original PDF, kept unchanged:

`Buku Saku Digital (10 x 13.5 cm).pdf`

PDF inspection during initial work found:

- 26 pages, PDF 1.4, about 20.5 MB.
- Portrait pages, 283.5 × 382.5 points (approximately 10 × 13.5 cm).
- Canva-created document, author metadata `yuraaz`.
- Content includes duplicated/alternative designs and apparently unfinished or blank pages.
- All 26 pages were preserved in source order. The assistant did not choose a final editorial version or remove unfinished pages.
- PDF navigation numbers refer to the actual PDF page order, not the page numbers printed inside its artwork.

The user's screenshot showed a pale-blue educational interface with a white top navigation bar, left chapter sidebar, central open-book spread, circular page arrows, a zoom toolbar, page counter, fullscreen control, and reading tips. It also showed an IMT feature and a back-to-home action. Hitung IMT was implemented on 5 December 2026; a separate back-to-home action has not been added. Treat the screenshot as visual inspiration, not evidence that every pictured feature exists.

The screenshot was originally attached at `/tmp/codex-clipboard-FUqZbG.png`. That is a temporary path and may no longer exist; the project does not depend on it.

## 4. Work completed and important changes in direction

### First implementation

- Inspected PDF metadata and extracted its text using `pdfinfo` and `pdftotext -layout`.
- Rendered all PDF pages into JPGs with `pdftoppm`.
- Initially generated a self-contained `index.html`, approximately 6.6 MB, with inline CSS, JavaScript, and 26 base64-encoded page images.
- Added the reader, responsive layout, chapter navigation, quiz, fullscreen, zoom, and reading-position persistence. (The expandable page transcript was later removed; see section 22.)
- Added Indonesian usage instructions in `PETUNJUK.txt`.
- A generated JavaScript string initially had a newline escaping syntax error; it was corrected and syntax checks passed before handoff.

### Readability refactor requested by the user

The user said they loved the result but wanted readable and modifiable code, clarified English replies, and relaxed the single-file requirement.

Completed refactor:

- Extracted embedded JPGs into `assets/images/`.
- Moved CSS into a formatted stylesheet with section comments.
- Separated content data from application behavior.
- Rewrote compressed reader/quiz JavaScript as named functions with comments and clear state.
- Formatted the HTML and added structural comments.
- Preserved direct local opening with regular deferred script tags and relative asset paths.
- Added a guard against duplicate quiz scoring, handled canceled touch gestures, and reset horizontal scroll when changing pages.
- Added `README.md` with an English developer editing guide.
- Updated `PETUNJUK.txt`: sharing now requires the entire folder, not only the HTML file.
- The resulting `index.html` is about 5 KB; images and scripts are separate.

### Latest implementation: Hitung IMT (5 December 2026)

The user requested the missing Hitung IMT tab and its features. Added the fully local calculator described in section 13. The base, readable-code refactor, handoff document, standing handoff-update instruction, and current IMT implementation are complete. The user then requested adult support above age 19 and optional additional months; that extension is complete (section 14). No deployment was requested.

## 5. Current project files

```text
JOKI WEB SKRIPSI/
├── index.html
├── README.md
├── PETUNJUK.txt
├── PROJECT_HANDOFF.md
├── Buku Saku Digital (10 x 13.5 cm).pdf
└── assets/
    ├── css/
    │   └── styles.css
    ├── js/
    │   ├── content.js
    │   └── app.js
    └── images/
        ├── page-01.jpg
        ├── ...
        └── page-26.jpg
```

| File | Responsibility |
| --- | --- |
| `index.html` | Fixed interface, navigation, reader controls, about section, stylesheet/script references |
| `assets/css/styles.css` | Theme variables, layout, sidebar, reader, toolbar, quiz styling, fullscreen and responsive rules |
| `assets/js/content.js` | `BOOKLET_PAGES`, `BOOKLET_CHAPTERS`, `QUIZ_QUESTIONS` |
| `assets/js/app.js` | State, rendering, navigation, events, storage, zoom, fullscreen, swipe, quiz scoring |
| `assets/images/` | 26 rendered JPG page images; these supply the visible book artwork |
| Original PDF | Downloadable source document; not rendered dynamically at runtime |
| `README.md` | Developer guide and common editing instructions, in English |
| `PETUNJUK.txt` | End-user opening and sharing instructions, in Indonesian |
| `PROJECT_HANDOFF.md` | This conversation/project continuity record |

There is no package manager setup, required build step, framework, PDF rendering library, external CDN, or third-party runtime dependency. An optional Python maintenance script regenerates BMI reference data from checked-in CSV extracts.

## 6. Implemented experience

- Indonesian branding: “Buku Saku Digital”, “Pencegahan Obesitas · Untuk Remaja”.
- White header and pale-blue background, blue accents, rounded white panels, emoji icons, book spine shadow, and page navigation arrows.
- Main navigation: **Beranda**, **Materi**, **Kuis**, **Hitung IMT**, **Tentang**.
- Beranda shows the reader; it does not reset the reading position automatically.
- Materi uses the same reader and jumps to PDF page 3, the original table of contents.
- Tentang explains the book and the fact that all source pages are retained. Its “Mulai membaca” button returns to the cover.
- Sidebar has 14 chapter entries, with an active chapter highlight and displayed PDF page number.
- Two page images are shown on larger screens. At widths of 600px or less, the reader shows one page and the sidebar becomes a horizontally scrollable chapter strip.
- Reader controls: first, previous, page selector, next, last, and circular previous/next arrows.
- Next/previous moves by the number of visible pages. A chapter or selector can open any exact page, so desktop spreads are not locked to fixed odd/even pairs.
- Keyboard left/right navigation avoids interfering with focused buttons/form controls or modifier-key shortcuts.
- Horizontal touch swipes change pages at 100% zoom; vertical movements are ignored as page-turn gestures.
- Zoom runs from 100% to 200%, in 25-point steps, with a reset button. Zoomed content can scroll.
- Fullscreen is offered only when `document.fullscreenEnabled` is available; failures produce Indonesian feedback.
- Reading progress bar and Indonesian live status message.
- Local storage key `booklet-page` saves/restores the zero-based reading position. Storage failures do not block use.
- Unduh PDF links to the original PDF beside `index.html`.
- Quiz defaults to the original four questions, with answer highlighting, explanatory feedback, score and retry. A local authoring screen now supports custom banks (section 15). Each question can score only once.
- Accessibility basics include `lang="id"`, labeled controls, focus outlines, live feedback, a progressbar role, image alt text, and reduced-motion CSS. This is not a full accessibility audit.

## 7. Content structure and PDF page map

Indexes in JavaScript are **zero-based**. Displayed PDF page numbers are one-based.

| PDF page | Contents / status |
| --- | --- |
| 1 | Main cover: prevention of obesity; educational guide for class 10 SMA/MA |
| 2 | Kata pengantar |
| 3 | Main daftar isi |
| 4 | Pengertian obesitas; IMT/U illustration |
| 5 | Faktor penyebab obesitas |
| 6 | Dampak obesitas |
| 7 | Konsep gizi seimbang / Isi Piringku |
| 8 | Pentingnya kebiasaan sarapan |
| 9 | Aktivitas fisik: recommendation and benefits |
| 10 | Examples of physical activities |
| 11 | Sayur dan buah |
| 12 | Air putih |
| 13 | Makanan yang dibatasi |
| 14 | Contoh menu gizi seimbang sehari |
| 15 | Mostly unfinished; extracted text only says Halaman 12 |
| 16 | Mostly unfinished; extracted text only says Halaman 13 |
| 17 | Alternative “Apa itu obesitas?” page |
| 18 | Alternative faktor penyebab page |
| 19 | No extractable text; apparently blank/unfinished |
| 20 | Alternative table of contents |
| 21 | Alternative cover mentioning breakfast and physical activity |
| 22 | Alternative cover |
| 23 | Repeated/alternative pengertian page resembling PDF page 4 |
| 24 | Alternative pengertian page with prevalence figures |
| 25 | Alternative, partly unfinished dampak page |
| 26 | No extractable text; apparently blank/unfinished |

No extractable text does not definitively prove a PDF page has no visual content. The map is based primarily on the extraction performed during initial development.

Sidebar targets (zero-based): Sampul 0; Kata pengantar 1; Daftar isi 2; Pengertian obesitas 3; Faktor penyebab 4; Dampak obesitas 5; Gizi seimbang 6; Kebiasaan sarapan 7; Aktivitas fisik 8; Sayur dan buah 10; Air putih 11; Makanan yang dibatasi 12; Contoh menu sehari 13; Halaman lanjutan 14.

Quiz content:

1. Benefit of breakfast: helping concentration; explanation refers to PDF page 8.
2. Physical activity duration stated in the book: 60 minutes daily; refers to PDF page 9.
3. Healthy snack example: banana; refers to PDF page 14.
4. Balanced-nutrition habit: eating varied foods; refers to PDF page 7.

These answers repeat the supplied booklet; the work did not independently validate its nutrition claims.

## 8. Code organization and editing guidance

### Content data

`BOOKLET_PAGES` is an array of `{ image, text }` objects. `image` is relative to `index.html`, for example `assets/images/page-01.jpg`. `text` is a short accessible description used in the page image's alt text; it is not shown as a transcript in the interface.

`BOOKLET_CHAPTERS` contains `{ icon, title, page }` objects. Keep entries in ascending page order. `page: 0` points to PDF page 1.

`QUIZ_QUESTIONS` contains `{ question, answers, correctAnswer, explanation }`. `correctAnswer` indexes the `answers` array, starting at 0. Question counts and score totals are calculated from the array length.

### Application behavior

`app.js` maintains `state` with `page`, `zoom`, `view`, `question`, `score`, and `answered`.

Key functions:

- `restorePage()` / `savePage()`: optional local storage persistence.
- `pagesPerView()` / `lastVisiblePage()`: desktop versus phone calculations.
- `buildNavigation()`: generates chapter buttons and page selector options.
- `renderReader()`: page images, progress, button states, active chapter, saved position.
- `goToPage()`, `nextPage()`, `previousPage()`: bounded navigation.
- `showView()`: switches reader, quiz, and about panels; handles Materi's jump.
- `setZoom()` / `toggleFullscreen()`: reader display controls.
- `bindReaderControls()` / `bindKeyboardAndSwipe()`: event setup.
- `submitAnswer()` / `renderQuiz()`: feedback, scoring, results, retry.

Startup calls at the bottom build the navigation, bind controls, render the reader, initialize zoom, and render the quiz.

HTML loads `content.js` before `app.js`, both using ordinary deferred scripts. **Do not casually switch to ES modules, fetched JSON, or server-dependent libraries**: direct `file://` opening is a requirement, and browser restrictions can break those approaches.

### Styling

Theme variables live in `:root`, including `--blue`, `--ink`, `--muted`, `--line`, and `--bg`. Responsive rules are near the end: desktop sizing at 1100px and above, tablet adjustments at 850px and below, phone layout at 600px and below. JavaScript's phone breakpoint matches the CSS at 600px.

### Replacing content

The reader displays raster page images, not editable HTML versions of the PDF layouts. Changing a page's accessible description does not change text printed inside its JPG. Replacing the PDF alone does not regenerate anything.

To update a page, replace its JPG and update its accessible description in `BOOKLET_PAGES`. If page order/count changes, update chapter indexes, quiz page references, and any fixed page-count or explanatory text in `index.html` as needed. Some reader counts are dynamic, but the about section still explicitly says 26 pages.

## 9. Opening and sharing

- Double-click `index.html` in a modern browser.
- Keep `assets/` next to it, with its internal folder structure intact.
- Keep the original PDF alongside the HTML for the download link.
- Share the entire project folder, optionally as a ZIP. Extract the ZIP before opening the HTML.
- Do not tell the user to share only `index.html`; that advice applied solely to the superseded embedded version.
- The implementation has no network dependencies or application telemetry.
- Browser security policies may vary for fullscreen, downloads, and local storage; the code handles unavailable storage/fullscreen where described above.

## 10. Validation completed and limits

Completed before this recap:

- `node --check assets/js/app.js` passed.
- `node --check assets/js/content.js` passed.
- Static HTML stylesheet/script links and PDF link were checked to exist.
- All 26 referenced JPG images were checked to exist.
- Duplicate HTML IDs and static element references were checked during the first version.
- The refactored HTML was checked to no longer contain base64 image blobs.
- A temporary Node VM test with a simulated DOM passed startup, 14 chapter creation, desktop/mobile navigation, page bounds, Materi jump, zoom limits, quiz scoring, prevention of duplicate scoring, and quiz retry.

**No real browser visual or end-to-end interaction test was completed.** A Playwright dependency was not available during the earlier work. Simulated DOM tests do not verify CSS layout, image rendering, touch behavior, actual fullscreen, downloads, or real browser storage behavior. Do not report those as browser-tested.

The earlier booklet test scripts were temporary `/tmp` files and may no longer exist. As of 5 December 2026, the repository includes `tests/bmi.test.cjs`, using the built-in Node test API; run `node tests/bmi.test.cjs`. See section 13 for current results. No Git commit or deployment was made as part of the recorded work.

## 11. Known limitations and sensible future work

These are observations or possible follow-ups, not additional user requests:

- Real desktop and phone browser checks remain the main verification gap.
- The current booklet preserves draft/duplicate pages; a final editorial selection needs user/friend guidance.
- Extracted PDF text includes source typos, formatting artifacts, and potentially inaccurate claims. It was not scientifically reviewed or silently corrected.
- The source includes a suspicious IMT/U statement extracted as “> 22 SD”; do not treat that as validated medical information. If scientific editing or an IMT tool is requested, verify authoritative sources and account for age/sex-specific adolescent assessment.
- **Hitung IMT now exists** with teen BMI-for-age assessment; see section 13. Adult assessment was subsequently added; see section 14 for the current rules.
- Page changes replace images with a book-like presentation; there is no realistic animated page-curl/drag engine.
- A direct jump to the final PDF page on desktop hides the right image but retains the general two-page styling; visual treatment should be assessed in browser QA.
- The PDF's internal table-of-contents artwork is an image, not individually clickable chapter links. The external sidebar provides chapter navigation.
- No browser-native in-book full-text search, annotation, PDF upload/replacement interface, user accounts, analytics, or backend exists.
- Quiz state is in memory and resets on reload; only the reading page is persisted.
- There is no persistent PDF page-regeneration script in the project (the new BMI reference regeneration script is unrelated). Initial rendering used Poppler tools; page images and accessible page descriptions are already saved in the project.

For a future PDF refresh, the original rendering approach was:

```bash
# Development maintenance only; end users do not need these commands.
pdftotext -layout 'Buku Saku Digital (10 x 13.5 cm).pdf' /tmp/booklet-text.txt
pdftoppm -scale-to 1400 -jpeg -jpegopt quality=85 \
  'Buku Saku Digital (10 x 13.5 cm).pdf' /tmp/booklet-page
```

Text was split by form-feed page delimiters and saved into `BOOKLET_PAGES`. Preserve intentional page ordering when rebuilding those entries.

## 12. Instructions for the next session

1. Reply in English; keep all user-facing project copy in Indonesian.
2. Read this file and `README.md`, then inspect current source before changing it.
3. Preserve readable, separated files and the double-click/offline workflow.
4. Preserve the visual direction the user already liked unless they request a change.
5. Do not restart from scratch, re-embed image blobs, or introduce a framework/server just to run this booklet.
6. Clearly distinguish completed static/simulated checks from pending real browser QA.
7. At this handoff, the requested base, readability refactor, and teen/adult IMT calculator with optional months are complete. Await the user's next feature/fix direction; there is no unfinished authorized deployment or feature task.


## 13. Hitung IMT — initial implementation record (5 December 2026)

Historical baseline: age limits, required months, adult exclusion, and test count in this section are superseded by section 14. Teen LMS math and data remain unchanged.

### Decisions and user-facing behavior

- The user explicitly requested the missing **Hitung IMT** tab and its features. The nutrition booklet targets teenagers, so the implementation uses **BMI-for-age**, not adult BMI cutoffs.
- Supported ages: **10 years 0 months through 19 years 0 months**, inclusive (120–228 months). The form rejects other ages rather than guessing a category or switching to adult rules.
- Inputs: weight (kg), height (cm), completed years, additional completed months (0–11), sex used for the growth reference. No birth date or identifying information is required.
- Decimal comma and dot inputs are supported. Partial numeric strings, scientific notation, negative or missing inputs are rejected. Years/months must be integers. Broad app guardrails: weight 10–300 kg; height 80–250 cm. These are NOT healthy ranges.
- Buttons: **Hitung IMT**, **Atur ulang**, **Isi contoh**. The example fills 50 kg, 160 cm, 16 years 0 months, female; it does not auto-submit. Result: BMI 19.53, normal by the reference.
- Outputs: localized two-decimal BMI, input summary, age- and sex-specific z-score, WHO category, supportive interpretation, visual z-score scale, personalized formula substitution.
- The scale spans −3 to +3 SD and pins values outside it to the appropriate endpoint; accessible text reports the actual z-score. Values beyond |z| > 5 suppress category/scale and ask for measurement review. This is an app review guardrail, not a new diagnosis.
- Editing any field immediately hides stale results; reset clears feedback and restores the empty result view. Validation errors are linked to fields, mark `aria-invalid`, and focus the first invalid input.
- No measurement history, local storage, server calls, adult mode, ideal-weight target, or calorie/diet prescription was added. Existing booklet reading-position storage remains unchanged.
- Includes a category table, measurement instructions, formula explanation, methodology/source links, and a **Baca materi gizi seimbang** button opening PDF page 7 (index 6).
- All new interface content is Indonesian. The application still opens offline by double-clicking `index.html`; only visiting external source links needs internet.

### Added/changed source files

- `index.html`: fifth navigation button and `bmi-view` panel, form, empty/results states, explanatory guide. Deferred scripts now load `content.js`, `bmi-reference.js`, `bmi.js`, `app.js` in that order.
- `assets/js/bmi.js`: readable pure numeric/validation functions plus form rendering and event binding. Key functions: `parseBmiNumber`, `validateBmiInput`, `calculateBmi`, `bmiAtZScore`, `calculateBmiZScore`, `classifyBmiForAge`, `assessBmi`, `initializeBmiCalculator`.
- `assets/js/bmi-reference.js`: generated, readable WHO monthly LMS parameters for boys and girls, 109 rows each. Loaded as a classic local script, not fetched JSON.
- `assets/data/who-bmi-boys.csv` and `who-bmi-girls.csv`: source-table extracts, including LMS and published one-decimal SD cutoffs for testing.
- `assets/data/README.md`: WHO source URLs, extraction details, algorithm, age range, guardrails, regeneration/testing instructions.
- `scripts/build-bmi-reference.py`: optional Python-standard-library-only generator. Run `python3 scripts/build-bmi-reference.py` after intentional CSV changes; users never need to run this.
- `assets/js/app.js`: `showView()` now handles `bmi`, has Indonesian tab heading/subtitle, and calls `initializeBmiCalculator()` after startup.
- `assets/css/styles.css`: scoped BMI form, result card, scale, table, error, focus, and responsive styles; navigation wraps to accommodate the extra tab.
- `tests/bmi.test.cjs`: persistent dependency-free numerical and simulated DOM tests using Node's built-in test API.
- `README.md`, `PETUNJUK.txt`, and this handoff updated.

### Reference and calculation details

Primary sources checked online during implementation:

- WHO overview/category thresholds: https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/bmi-for-age
- Girls LMS/SD table: https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/bmi-for-age-%285-19-years%29/bmifa-girls-5-19years-z.pdf
- Boys LMS/SD table: https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/bmi-for-age-%285-19-years%29/bmifa-boys-5-19years-z.pdf
- WHO computation instructions: https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/computation.pdf
- Formula context: https://www.cdc.gov/bmi/faq/index.html

BMI = kg / (cm / 100)². At the entered completed month, look up sex-specific L, M, S. Initial z = ((BMI / M)^L − 1) / (L × S), with a log branch for L = 0. Beyond ±3 SD use WHO's linear extension based on the gap between 2 and 3 SD (or −2 and −3 SD). Classification uses unrounded LMS-derived BMI cutoffs with a tiny floating-point tolerance: below −3 = Sangat kurus; −3 to below −2 = Kurus; −2 to +1 inclusive = Normal; above +1 to +2 inclusive = Gizi lebih; above +2 = Obesitas. Display rounding never determines category.

The CSVs were extracted programmatically from the WHO PDF text accessed through the browsing tool; XLSX download attempts through the shell failed because network DNS was unavailable. No workbook is bundled. The parameters cover exactly months 120–228 without gaps or daily interpolation. This is an educational screening tool, not independently clinically validated software. Original PDF pages have not been edited or scientifically reviewed as part of adding this calculator.

### Verification and remaining limits

- JavaScript syntax checks passed for `bmi.js`, `bmi-reference.js`, and updated `app.js`.
- `node tests/bmi.test.cjs`: **8 tests passed**. Covers formula and localization; WHO published worked examples (boys, BMI 30 at age 11 → z about +3.35; BMI 14 at age 16 → z about −3.80); all 218 monthly rows against seven published rounded SD points each; all category boundaries below/at/above each cutoff for each row; age/sex and invalid-number handling; extreme-result review; simulated tab/form/example/reset/stale-result/reading-link behavior; quiz smoke check; local dependency paths and script order.
- `node --test tests/bmi.test.cjs` also passed, but the local runner reported one file-level suite; direct execution shows the eight individual test results.
- A real Firefox headless screenshot was attempted using a temporary `/tmp/booklet-bmi-preview.html` file, but Firefox exited before rendering because snap confinement was unavailable (`snap-confine`/AppArmor error). No screenshot was produced. No system settings were changed to bypass it.
- Therefore **real desktop/mobile visual browser QA, actual touch interactions, fullscreen, native reset, browser downloads, and storage remain unverified**. Simulated DOM checks do not cover CSS layout or all browser behavior.
- No deployment, commit, backend, or new dependency installation was performed.


## 14. Adult IMT support and optional months — current state (5 December 2026)

### User request and completed behavior

The user liked the calculator and asked to make it work beyond age 19 and to make “Tambahan bulan” optional. Both changes are implemented. This section supersedes earlier statements that there is no adult mode, age must be at most 19 years 0 months, or months must be supplied.

- Accepted completed years: **10–120**. The upper bound is an app input guardrail, not a WHO reference limit. Weight/height guardrails remain unchanged.
- **Additional months are optional.** Empty, whitespace-only, or omitted input becomes 0. Explicit values must still be integers 0–11; invalid text is not silently converted to 0.
- Up to **19 years 0 months (228 months)**: existing sex-specific WHO 2007 teen BMI-for-age assessment.
- Above 228 months: **international adult BMI categories**, with no teen z-score or LMS extrapolation. Thus 19 + blank months uses the last teen row, 19 years 1–11 months uses adult categories, and all valid ages 20+ use adult categories.
- The transition at the end of the bundled WHO data is an explicit **application convention**, described in the interface and documentation. Do not confuse it with CDC's different teen/adult age convention or silently mix reference systems.
- Adult cutoffs on unrounded BMI: <18.5 = Kurus; 18.5 to <25 = Normal; 25 to <30 = Gizi lebih; ≥30 = Obesitas. These international cutoffs are labeled in the result and explanatory table; national/population-specific thresholds can differ.
- Adult calculation does not depend on sex. The sex field becomes disabled and optional in adult mode and returns to enabled/required for teen mode. The active mode is explained before submission.
- Adult results show BMI/category, adult-specific advice, and a BMI-unit visual scale from 10 to 40 kg/m², with out-of-scale results pinned to endpoints and described accessibly. They never display a teen z-score. Teen results retain their own scale.
- Native reset schedules the field-mode refresh after reset values are restored. Example filling, invalid-input feedback, stale-result hiding, reader link, and privacy/offline behavior remain in place.
- Added both references' category tables and a WHO adult source link. Calculator remains educational, not diagnostic; adult pregnancy interpretation is excluded.

### Files changed

`assets/js/bmi.js`: optional-month normalization; expanded year validation; `isAdultBmiAge`, `classifyAdultBmi`, `updateBmiAgeHint`; mode-aware assessment/results/scale/advice; reset synchronization.

`index.html`: optional month label and no required attribute; adult/teen explanation, live mode hint, dynamic sex label, scale-label ID, adult table/source.

`assets/css/styles.css`: adult scale colors and correctly positioned BMI tick labels, disabled sex field style.

`tests/bmi.test.cjs`: revised input/range expectations and added adult boundary, optional-month, age-transition, and mode-switching tests. The simulated browser context now exposes `queueMicrotask` for reset synchronization.

`README.md`, `PETUNJUK.txt`, `assets/data/README.md`, and this handoff updated. WHO CSVs/reference parameters were not changed.

### Sources and verification

Adult limits checked against WHO NLIS: https://www.who.int/data/nutrition/nlis/info/malnutrition-in-women . Existing WHO teen sources remain as documented in section 13.

`node tests/bmi.test.cjs`: **11 tests passed**. Includes the previous math/data checks, all adult cutoff edges, accepting blank/omitted months, rejecting invalid months and ages, exact 228-month teen endpoint, 19 years 1/6/11 months and 20+ adult branch, sex independence for adult calculations, adult result scale/labels, restoring teen sex requirements, and existing quiz/reader smoke checks. JavaScript syntax check passed for `bmi.js`.

Real-browser visual QA remains unverified due to the previously recorded Firefox snap confinement failure. No deployment or dependency installation was performed. That request was completed; a later visual refresh and quiz-editor request is recorded in section 15.


## 15. Modern visual refresh and editable quiz — current state (5 December 2026)

### Latest user request

The user asked for a more modern, prettier overall page and an editing page for the friend to create the final quiz herself: edit/change/add/delete questions, keep the assistant's original questions initially, and offer a reset back to those original questions. This work is complete. The user did not request online hosting, authentication, or a framework.

### Visual changes

- Added `assets/css/theme.css`, loaded after structural `styles.css`. It intentionally overrides visual properties, keeping reader/IMT layout logic separate.
- Preserved the blue educational identity and original PDF art; added navy/teal accents, a gradient title banner, improved whitespace, card depth, rounded controls, clearer navigation, more readable type/labels, and stronger keyboard focus styling.
- Quiz has an inline progress strip and an editor link. Quiz/IMT/cards share the refreshed theme.
- Responsive phone/tablet/desktop rules, horizontal phone navigation, more spacious choice buttons, accessible error styling, and reduced-motion support remain.
- No generated images, external fonts, CDN, or runtime network dependency was added.

### Editor access and workflow

- **Kelola soal** link appears in quiz questions/results; **Kelola Kuis** appears in the footer. Both open `index.html#editor`.
- The edit “page” is a distinct same-document view, intentionally sharing `index.html` so `file://` browser storage is consistent. Direct `#editor` entry and hash navigation are supported; ordinary nav updates the URL fragment.
- Editor supports 1–100 questions and 2–6 answer choices each. Fields: question, answer text, exactly one correct-answer radio, optional explanation.
- Add/delete questions, add/delete answers. Deleting the correct answer clears its selection and requires choosing a replacement; no answer is guessed. Duplicate/empty choices are rejected.
- Limits: question 1,000 characters, answer 500 characters, explanation 2,000 characters. Data is trimmed and validated before applying/exporting/importing.
- **Simpan & terapkan** activates the bank, restarts quiz state/score, and tries to persist it. Further unsaved edits use a separate cloned draft, so they cannot mutate active questions.
- Switching screens scrolls to the top, so footer access opens the editor at its instructions. Validation errors scroll into view. Sticky apply toolbar remains reachable for long question banks. Dirty-state text and action feedback explain whether changes are a draft, saved, or session-only.
- **Pulihkan soal bawaan** confirms before replacing all questions/drafts with the original four, applying and saving that reset. Immutable defaults remain `QUIZ_QUESTIONS` in `content.js`; they are never mutated.
- Leaving the editor with unsaved edits asks for confirmation. Draft remains in memory on in-document navigation; a browser close/reload warning is requested while dirty. The browser controls whether that warning is shown.
- This is a local authoring tool, not a secured admin panel; no authentication or password was added.

### Persistence, backups and distributing the quiz

- New local storage key: `booklet-quiz-v1`. Reading-position storage remains unchanged.
- On opening, priority is browser-saved questions → valid bundled `quiz-custom.js` questions → original defaults.
- Saves are local to the browser/file context, not embedded in the folder or shared automatically. If storage is denied, active questions remain usable in memory and the editor explicitly asks the author to download a backup/project file before closing.
- **Unduh cadangan JSON** downloads a versioned valid draft (`{ version: 1, questions: [...] }`). **Impor cadangan** validates and loads JSON as a draft; applying is a separate explicit action. Invalid imports preserve the active bank. Maximum import size: 1 MB.
- **Unduh kuis untuk proyek** generates `quiz-custom.js`. Author manually replaces `assets/js/quiz-custom.js` with that download, then shares the entire project folder. This avoids requiring code edits or pretending a browser can silently overwrite local project files.
- The bundled `quiz-custom.js` initially sets `window.QUIZ_CUSTOM_QUESTIONS = null`, so original questions remain the default.
- Export reflects the current draft and does not automatically apply it. Existing browser-local banks override a new bundled file; import/apply JSON to explicitly update such a browser. Fresh recipients load the bundled bank.
- User-provided strings render with `textContent`; exports escape HTML delimiters. Imported data is validated, not executed. JS export is a distribution file, not accepted by the JSON import field.

### Files and implementation

Added:

- `assets/css/theme.css`: visual theme and all editor-specific styling.
- `assets/js/quiz-custom.js`: replaceable portable question-bank file.
- `assets/js/quiz-store.js`: validation, default clones, persistence, fallback/load notices, JSON backup parsing, safe project-script export.
- `assets/js/quiz-editor.js`: draft state, dynamic form cards, add/remove actions, save/reset, export/import, dirty navigation guard.
- `tests/quiz-editor.test.cjs`: five persistent tests for the new feature.
- `tests/helpers/interface.cjs`: shared simulated DOM fixture extracted from the BMI tests and extended for editor interactions.

Changed:

- `index.html`: extra local scripts/theme stylesheet, heading kicker, editor view, footer editor link.
- `assets/js/app.js`: active mutable `quizQuestions` bank loaded through `QuizStore`; quiz uses that bank instead of defaults, save callback restarts state, editor view/hash routing, quiz links/progress.
- `tests/bmi.test.cjs`: imports shared fixture, checks updated script order, skips hash routes when validating local file dependencies.
- `README.md`, `PETUNJUK.txt`, this handoff: editor instructions, local/portable save distinctions, file roles, and tests.

Deferred script order is now: **content.js → quiz-custom.js → quiz-store.js → quiz-editor.js → bmi-reference.js → bmi.js → app.js**. Preserve this order; no ES modules or fetch-based loading was introduced.

### Verification and limits

- JavaScript syntax checks passed for new quiz scripts and updated app.
- Existing BMI suite: **11 passed** after integration.
- New editor suite: **5 passed**. Covers applying edits/persistence/reload/reset, preserving immutable defaults, separating further drafts from live questions, adding/removing questions/options, choosing answers, validation, backup roundtrip, portable JS export, script-like text remaining inert, draft-only imports, malformed-import preservation, canceled reset/navigation, denied storage, and corrupt saved data.
- Static checks passed for unique HTML IDs, local assets/script order, and balanced CSS blocks.
- Real visual/browser QA remains unavailable due to the previously recorded Firefox snap confinement failure. No screenshot or browser end-to-end verification is claimed. Actual downloads/file picker behavior, native confirmation prompts, URL-fragment navigation and local storage across real file locations should be checked manually.
- No deployment, Git commit, dependency installation, PDF content changes, or new medical interpretation was made in this feature.

### Current next-session guidance

Keep English replies, Indonesian product copy, readable separated source, and update this handoff whenever making changes. The owner-only cloud editor is scaffolded but not connected until Supabase project URL, publishable key, and owner UUID are entered and the SQL setup is run. See `SUPABASE_SETUP.md` and section 23. Don't expose a service-role key. Browser QA and validation of the actual hosted Supabase policies remain pending.


## 20. Book-like page turning (17 December 2026)

The user asked for the booklet pages to visibly flip like a physical book. Added a two-sided, CSS 3D page overlay to the existing reader. Next navigation turns the right-hand page around the center spine on wide layouts; previous navigation turns the left-hand page back. At tablet/phone widths, where the layout displays one page at a time, the single visible page turns at its outer edge. Once the animation finishes, the existing reader state, page selector, progress, and saved reading position update to the destination spread.

Implementation:

- `index.html`: added the hidden flip sheet and its front/back image faces inside `#spread`.
- `assets/css/styles.css`: perspective, two-sided sheet styling, next/previous 3D keyframes, and single-page responsive variants. Existing reduced-motion rules disable animation; `goToPage()` then changes pages immediately for those users.
- `assets/js/app.js`: `goToPage()` now animates navigations when a flip is appropriate, prevents overlapping turns, and falls back to completing navigation if the animation event does not arrive. Direct initialization still renders immediately. Page controls and shortcuts continue to use the same page stepping.

No external libraries, network calls, or server were introduced. The project remains available by opening `index.html`. No tests or browser checks were run for this change; visually confirm the flip on a desktop and a narrow/mobile layout when a browser is available. The real-browser verification limitation recorded above still applies.


## 16. Trackpad pinch zoom and offline/sharing clarification — current state (5 December 2026)

### User request

The user requested easier book zoom using a trackpad pinch and asked whether the project is entirely offline and whether adding a question then sending the whole folder carries that new question to the friend. Explained candidly that runtime is offline, but browser-local quiz saves do not rewrite project files. The existing JS export/replacement step is required to transfer edits with the folder; no automatic disk write/sync was claimed or added.

### Completed changes

- `assets/js/app.js`: expanded `setZoom(zoom, anchor)` to resize from the current fitted book width and maintain the cursor/viewport-centre anchor. Avoids the old jump when removing the desktop max-width constraint at the first zoom step. Fine-grained percentages are retained internally, whole percentages shown in the toolbar. Range remains 100–200%.
- Reset to 100% clears explicit max-width overrides and pan offsets; toolbar +/− still works. Normal wheel/two-finger scrolling pans enlarged content without being intercepted.
- Added `bindBookPinchZoom()` scoped to the reader viewport and active book view. Cancelable Ctrl-wheel events drive exponential zoom with normalized pixel/line/page deltas; real Ctrl + mouse wheel is also a fallback. Plain scrolling, invalid events and other app views remain untouched.
- Added Safari/WebKit `gesturestart/change/end` scale handling, with duplicate wheel-event suppression during the gesture. Native page zoom outside the book is not globally disabled. The app does not promise hardware support in every OS/browser configuration.
- `assets/css/theme.css`: disabled spread-width transitions for accurate continuous anchoring, plus readable pinch/scroll help styling.
- `index.html`: Indonesian reader gesture instructions; stronger local-save versus folder-save explanation; numbered steps for exporting/replacing `assets/js/quiz-custom.js` and sharing the complete folder. Existing recipients with their own local bank are instructed to import/apply JSON explicitly.
- `assets/js/quiz-editor.js`: save-success message now says the bank is saved in this browser and tells the author how to include changes when sending the folder.
- Added `tests/reader-zoom.test.cjs` with five synthetic-event/geometry tests. Extended shared test fixture to simulate loading a recipient's exported custom script and added a fresh-recipient quiz-sharing test.
- Updated README, Indonesian instructions, and this handoff. No medical calculation or PDF content changed.

### Offline and sharing facts

All required HTML/CSS/JS/images/reference data are local. Static inspection found no remote runtime asset URLs, remote CSS resources, or JavaScript network requests. Reader, calculator, quiz, editor, and file import/export require no internet. External WHO source links need internet only when clicked.

`Simpan & terapkan` persists via localStorage where allowed, or session memory if blocked. Neither storage is copied with a folder. To transfer questions: **finish/apply edits → Unduh kuis untuk proyek → replace assets/js/quiz-custom.js with the downloaded file → send the entire folder/ZIP → recipient extracts and opens index.html**. A fresh recipient loads the exported bank offline. Previously saved recipient banks retain priority until explicitly replaced through JSON import/apply. This workflow and limitation are now prominent in the UI.

### Verification

- `node tests/reader-zoom.test.cjs`: **5 passed** (in/out pinch events, active-view scoping, normal/noncancelable/invalid events untouched, all wheel delta modes, zoom bounds, reset, fitted-width growth/cursor anchoring, relative Safari scaling and duplicate-event protection).
- `node tests/quiz-editor.test.cjs`: **6 passed**, including a new transfer test: unchanged-folder/new browser still sees four defaults; loading the exported file in a fresh recipient context sees five custom questions; recipient-local saved data retains priority.
- `node tests/bmi.test.cjs`: **11 passed**.
- Total **22 tests passed**, plus syntax checks for modified JS and static offline dependency audit.
- These are simulated DOM/events and static checks. Physical trackpad/OS/browser gesture behavior, real scroll geometry, file downloads, and visual rendering remain unverified because the earlier real-browser environment limitation persists. Do not claim hardware/browser-tested pinch support.

Implementation sources checked: https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event and https://developer.apple.com/documentation/webkitjs/gestureevent/1632653-scale . These are explanatory references only; no runtime network connection is made.


## 17. Dedicated quiz management button (15 December 2026)

The user asked to move “Kelola soal” away from beside the quiz question and make it a dedicated button. `renderQuiz()` now appends a separate centered **⚙ Kelola soal** button below the quiz content and feedback, including on the results screen. Clicking it opens the existing editor view. Removed the inline link from the question header. Updated theme styles for the new toolbar button. The older footer link remains available.

This is a same-view navigation change; quiz authoring and storage behavior are unchanged. No tests were run, per current instruction not to add or run tests unless requested. `node --check assets/js/app.js` passed; the change was inspected against existing DOM/render structure. Real browser layout remains unverified.


## 18. Shorter quiz save confirmation (15 December 2026)

The user asked to shorten the successful quiz save message. It now reads exactly “Soal diterapkan dan tersimpan di peramban ini.” The export/share instructions remain in the editor guide. No tests were run; syntax checked with `node --check assets/js/quiz-editor.js`.


## 19. Playful visual refresh for high-school readers (15 December 2026)

The user asked for the overall site to feel cuter and more fun for SMA students. Added a final theme layer in `assets/css/theme.css`: brighter violet/teal palette with sunshine and coral accents, gentle decorative background shapes, a playful book mark and title banner, friendlier card surfaces, lifted hover feedback, and soft color variations for quiz and editor panels. Preserved readable contrast, visible controls, original booklet artwork, responsive layouts, and reduced-motion handling. No external fonts/assets or runtime network calls added. No tests were run (user did not ask for tests); CSS braces were checked for balance. Real browser appearance remains unverified.


## 21. Synchronized destination pages after a flip (17 December 2026)

The user supplied a screen recording that showed the earlier fix still allowed a mixed spread: it waited for destination images after the animation ended, leaving page 7 visible beside old page 6 until page 8 was ready. Adjacent spreads are prefetched after each render, preload promises are cached, and navigation waits for turn/destination images to decode before starting the animation. A follow-up report showed that this still left the old opposite page under the turning sheet. The latest change stages the destination's opposite page beneath the sheet before the animation begins: next turns stage the new right page under the current right leaf; previous turns stage the new left page under the current left leaf. The turning sheet masks this staged update and reveals the new spread during the animation. Image load errors resolve preload rather than blocking navigation indefinitely. No tests or browser checks were run; recheck the supplied use case in a real browser.


## 22. Removed the reader text transcript (18 December 2026)

The user asked to remove “Baca teks halaman ini” because it was not useful. Removed the expandable transcript from `index.html`, removed transcript rendering from `assets/js/app.js`, and deleted the reader-only transcript/details styling from `assets/css/styles.css` and `assets/css/theme.css`. The `text` fields in `BOOKLET_PAGES` remain because they provide accessible descriptions for each page image's alt text. Updated the README and current project descriptions accordingly. BMI reference details remain in place. No tests or browser checks were run.


## 23. Owner-only shared quiz on GitHub Pages (18 December 2026)

### User request and design

The user wants students to have no visible quiz-management button, while the owner can open `https://potatosteak3445.github.io/buku-digital/#editor`, sign in, edit questions, and share them with students. They accepted that the hosted editor and shared quiz need internet. The editor URL is convenient routing only; the security boundary is owner authentication plus Supabase Row Level Security.

### Changes prepared

- Removed quiz-management controls from quiz/results and the footer. The `#editor` route remains direct-link only.
- Added a login form and owner-only editor wrapper. On GitHub Pages the editor is hidden until cloud login succeeds; students can still read the quiz without accounts. Direct `file://` use retains the local browser editor if cloud settings are blank.
- Added `assets/js/quiz-cloud.js` using the Supabase JS client: public quiz-bank reads, password sign-in, owner UUID check, save/upsert, logout, and persisted session.
- Added blank public settings in `assets/js/cloud-config.js`. Only project URL, publishable key, and owner UUID belong here. The publishable key and owner UUID are public; never add a service-role/secret key.
- Added `supabase/setup.sql` for a singleton JSONB quiz bank, public read policy, and authenticated write policies that check a private `quiz_admins` allow-list through a security-definer function.
- Added `SUPABASE_SETUP.md` with project/user creation, SQL, config, and publish steps. The hosted app loads Supabase JS from jsDelivr; online quiz read/write requires internet. The reader and BMI references remain local assets.
- App fetches the shared bank at startup when configured; if the online read fails, it shows bundled defaults with a warning. Owner saves update the in-memory quiz and shared database. Local mode continues to use local storage.
- Updated `README.md` and `PETUNJUK.txt` for the new owner-only workflow.

### Not yet live / required from owner

No remote Supabase project was provisioned from this workspace. The user created a Supabase project and owner Auth user and supplied UUID `f7fabb16-5450-44cc-83a1-be1d5108ddcf`, publishable key, and Project URL `https://pulmmotehvpvdkfjtoco.supabase.co`. All three public connection values are now in `assets/js/cloud-config.js`, and the UUID is in the final insert of `supabase/setup.sql`, so running the full SQL script registers the owner. The user still needs to run the setup SQL in the Supabase Dashboard and deploy the updated files. Do not ask for or put the project database password or service-role key into this repository.

No tests or browser checks were run for this integration. Updated the existing static dependency-order expectation in `tests/bmi.test.cjs`, but the simulated fixtures do not exercise Supabase. Before deployment, verify JS syntax, test RLS for anonymous read and owner-only write, and test the login/save/refresh flow on the real GitHub Pages origin. Do not claim the shared database is active until those steps are complete.

### Follow-up: hosted quiz not reflecting an owner edit

The user reported that a saved question remained unchanged in another browser and on a phone. They confirmed the owner saw “Soal berhasil disimpan dan dibagikan kepada siswa.” and supplied screenshots: normal Mozilla displayed the edited question, while private Mozilla showed the old default. We added cloud-required detection, a load warning, versioned script URLs (`v=20261218-3`), and `cache: 'no-store'` for Supabase fetches. The user redeployed and the editor says “Koneksi pengelola tidak termuat. Muat ulang halaman atau hubungi pengelola.” They opened `https://potatosteak3445.github.io/buku-digital/assets/js/quiz-cloud.js?v=20261218-3` and received GitHub Pages 404. Confirmed root cause: `assets/js/quiz-cloud.js` is missing from the published files. Upload it under the exact path `assets/js/quiz-cloud.js`; also ensure `assets/js/cloud-config.js` is present because index.html loads both. The new cloud integration files (`SUPABASE_SETUP.md`, `assets/js/cloud-config.js`, `assets/js/quiz-cloud.js`, `supabase/setup.sql`) remain untracked in the local Git worktree. A local `git add` attempt was blocked because `.git/index` is read-only. Once uploaded, wait for Pages deployment and verify the direct script URL returns JavaScript, then retest the owner link. No tests were run.

## 24. Mobile page-flip destination staging (18 December 2026)

The user reported that page flips look correct on desktop but, on mobile, the reader briefly shows the old page and only changes to the destination after the animation. The existing staging fix updated the opposite page only for desktop two-page spreads. `assets/js/app.js` now stages the destination image in the underlying `#left` page for single-page layouts before starting the flip; the sheet still displays the captured outgoing page and destination back face. This makes the destination available beneath the sheet throughout the animation if a mobile browser paints the 3D backside inconsistently. The desktop two-page staging logic is unchanged. Bumped the `app.js` cache query in `index.html` from `20261218-3` to `20261218-4` so hosted browsers request the fix. No tests or real-device checks were run; verify mobile and desktop after deployment.

## 25. Celebratory quiz results screen (18 December 2026)

The user felt the quiz completion screen looked too plain. `assets/js/app.js` now selects encouraging Indonesian result copy and an icon based on score: perfect, 70%+, 40%+, or below 40%. Results show a prominent score badge, celebratory headings/decorations, and two next steps: retry or return to the booklet's table of contents. Scoring behavior is unchanged. `assets/css/theme.css` styles the celebratory card, badge, responsive actions, and gentle sparkle motion; reduced-motion preferences disable the motion. Cache-busted the theme stylesheet (`20261218-2`) and app script (`20261218-5`) in `index.html`. No tests or browser checks were run; verify the result screen on desktop and mobile after deployment.

## 26. Mobile page-turn direction (18 December 2026)

The user asked for next-page turns on mobile to swing left like a book. In the single-page responsive CSS in `assets/css/styles.css`, next turns now hinge on the left and rotate to -180 degrees; previous turns hinge on the right and rotate to +180 degrees. These overrides are confined to the mobile media query; desktop flip rules remain unchanged. Bumped the `styles.css` query in `index.html` to `20261218-2`. No real-browser checks were run; verify next and previous turns on mobile and desktop after deployment.

## 27. Hide desktop zoom hint on phones (18 December 2026)

The reader's trackpad pinch/zoom hint (`.reader-zoom-help`) is now hidden inside the phone breakpoint (`max-width: 600px`) because it only describes desktop gestures. Bumped the `styles.css` cache query in `index.html` to `20261218-3`. No browser checks were run.

## 28. Multiple correct answers in quiz questions (23 December 2026)

The user supplied `/home/potato/Downloads/Kuis Interaktif.docx`. Extracted its content and found question 3 (“Manakah kegiatan yang termasuk contoh aktivitas fisik?”) has three correct choices: B, C, and D. The requested change is editor/student support for multi-answer questions; the current shared/default question bank was not replaced with the DOCX content.

- `assets/js/quiz-store.js`: accepts legacy `{ correctAnswer }` and newer `{ allowMultiple, correctAnswers }`, validates a non-empty set of unique valid answer indexes, normalizes the bank, and retains the first `correctAnswer` index for compatibility with older saved banks/tools. Defaults now pass through normalization.
- `assets/js/quiz-editor.js`: adds an “Soal ini memiliki lebih dari satu jawaban benar” toggle. It switches the answer markers between radio buttons and checkboxes and lets the owner mark all correct choices. Turning the mode off keeps the first marked answer.
- `assets/js/app.js`: single-answer questions keep their current tap-to-answer behavior. Multi-answer questions let students toggle choices, show a “Pilih semua jawaban yang benar” instruction, and use “Periksa jawaban”. The response is correct only if the selected set exactly matches the answer key. Existing single-answer call compatibility remains.
- `assets/css/theme.css`: adds selection and editor-mode styling.
- `index.html`, `README.md`, and `PETUNJUK.txt`: update cache-busting URLs and owner instructions.

No tests or browser checks were run. `node --check` passed for `quiz-store.js`, `quiz-editor.js`, and `app.js`; `git diff --check` passed. Verify a multi-answer question in the editor and as a student, plus an existing single-answer question, on desktop/mobile after deployment.
