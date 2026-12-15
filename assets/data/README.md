# WHO BMI-for-age reference data

Retrieved and checked on 5 December 2026 from WHO's 2007 growth reference.

- [WHO BMI-for-age overview and interpretation](https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/bmi-for-age)
- [Girls monthly z-score table](https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/bmi-for-age-%285-19-years%29/bmifa-girls-5-19years-z.pdf)
- [Boys monthly z-score table](https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/bmi-for-age-%285-19-years%29/bmifa-boys-5-19years-z.pdf)
- [WHO computation instructions](https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/computation.pdf)
- [CDC explanation of the BMI formula and screening limitations](https://www.cdc.gov/bmi/faq/index.html)

The CSVs contain the 120–228 month subset of the WHO PDF tables, extracted from their text. They retain LMS parameters and the published one-decimal SD cutoffs. There are 109 consecutive rows per sex. Original workbook downloads were not available through the local shell; no XLSX file is included or required.

`python3 scripts/build-bmi-reference.py` converts the CSV LMS columns into the readable classic-script data file `assets/js/bmi-reference.js`. This is development maintenance only. The browser loads that local JavaScript file without network access.

The calculator accepts completed years and extra completed months and looks up that exact monthly row, without daily interpolation. The teen reference supports 10 years 0 months through 19 years 0 months inclusive. The application also accepts adults (up to 120 completed years). Above 228 months it switches to adult categories instead of extrapolating these LMS rows. Blank additional months mean 0; for teens, omitting known months reduces age specificity.

BMI = weight in kilograms / height in metres squared. Z-scores use the LMS equation and WHO's linear extension beyond ±3 SD. Classification compares unrounded BMI to LMS-derived cutoffs: below −3 SD, below −2 SD, up to +1 SD inclusive, up to +2 SD inclusive, above +2 SD. These teen thresholds are applied only through 228 months. For older inputs the application uses international adult BMI cutoffs: <18.5, 18.5–<25, 25–<30, and ≥30, without a z-score or sex dependence. The age transition at the bundled reference endpoint is explicitly an app convention; references using other age ranges should not be mixed silently.

Teen results with |z| > 5 suppress the category and request measurement review. This is an application guardrail, not a separate diagnostic category. Weight 10–300 kg and height 80–250 cm are broad input guardrails, not healthy ranges. Values outside the form's supported ranges should be assessed with a clinician rather than forced into the calculator.

Display rounding never determines categories. Close to a boundary, the displayed z-score may round to the boundary while the unrounded value falls on one side. The screen explains this.

Run `node --test tests/bmi.test.cjs` for independent formula examples, all monthly table cutoff checks, classification boundaries, validation, and interface behavior with a simulated DOM. These do not substitute for clinical validation or real-browser testing.


## Adult extension (5 December 2026)

Adult cutoffs verified against [WHO NLIS adult BMI classifications](https://www.who.int/data/nutrition/nlis/info/malnutrition-in-women). These are international categories, not a claim of equivalence with every national or population-specific guideline. The result and category table identify the reference. The adult visual scale is BMI 10–40 kg/m² (clipped at its endpoints), not a z-score plot. Categories still use the unrounded BMI regardless of display clipping or rounding. Pregnancy is outside adult BMI interpretation here.

The 109 monthly rows per sex remain unchanged. No additional downloads or runtime dependencies were needed for adult support. Adult input ages are checked by `validateBmiInput`; `isAdultBmiAge` selects the mode; `classifyAdultBmi` provides its separate category rules. `updateBmiAgeHint` updates field requirements and explanatory text. Native reset synchronizes the sex control on the next microtask, after the browser has restored field values.
