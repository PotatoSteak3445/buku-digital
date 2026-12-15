// Teen and adult BMI calculator. All measurements stay in memory; no storage or network calls.
// WHO references and methodology are documented in assets/data/README.md.
'use strict';

const BMI_FIELDS = ['weight', 'height', 'years', 'months', 'sex'];
const BMI_EXAMPLE_FORMULA = 'Contoh: 50 kg ÷ (1,60 m × 1,60 m) = 19,53 kg/m².';
const bmiElement = (name) => document.getElementById(`bmi-${name}`);
const formatBmiNumber = (value, digits = 2) => value.toLocaleString('id-ID', {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});

// Accept Indonesian comma decimals as well as dots. Reject partial numbers,
// scientific notation, thousand separators, empty values, and negative values.
function parseBmiNumber(value) {
  const normalized = String(value).trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN;
}

function validateBmiInput(input) {
  const data = {
    weight: parseBmiNumber(input.weight),
    height: parseBmiNumber(input.height),
    years: parseBmiNumber(input.years),
    months: String(input.months ?? '').trim() === '' ? 0 : parseBmiNumber(input.months),
    sex: input.sex,
  };
  const errors = {};
  // Broad input guardrails, not definitions of a healthy weight or height.
  if (!Number.isFinite(data.weight) || data.weight < 10 || data.weight > 300) {
    errors.weight = 'Masukkan berat 10–300 kg. Gunakan koma atau titik untuk desimal.';
  }
  if (!Number.isFinite(data.height) || data.height < 80 || data.height > 250) {
    errors.height = 'Masukkan tinggi 80–250 cm, bukan dalam meter.';
  }
  if (!Number.isInteger(data.years) || data.years < 10 || data.years > 120) {
    errors.years = 'Masukkan umur tahun penuh antara 10 dan 120.';
  }
  if (!Number.isInteger(data.months) || data.months < 0 || data.months > 11) {
    errors.months = 'Masukkan tambahan bulan 0–11 atau kosongkan untuk 0 bulan.';
  }
  if (!isAdultBmiAge(data.years, data.months) && !['girls', 'boys'].includes(data.sex)) {
    errors.sex = 'Pilih jenis kelamin untuk referensi pertumbuhan.';
  }
  return { data, errors };
}

// The WHO monthly reference ends at 228 months. Above that endpoint this
// application switches explicitly to the international adult BMI categories.
function isAdultBmiAge(years, months = 0) {
  return Number.isInteger(years) && Number.isInteger(months) && years * 12 + months > 228;
}

function classifyAdultBmi(bmi) {
  if (bmi < 18.5) return 'Kurus';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Gizi lebih';
  return 'Obesitas';
}

function calculateBmi(weightKg, heightCm) {
  return weightKg / ((heightCm / 100) ** 2);
}

// Inverse LMS equation: BMI at a particular z-score for this age and sex.
function bmiAtZScore(z, reference) {
  const { L, M, S } = reference;
  return L === 0 ? M * Math.exp(S * z) : M * ((1 + L * S * z) ** (1 / L));
}

function calculateBmiZScore(bmi, reference) {
  const { L, M, S } = reference;
  const z = L === 0 ? Math.log(bmi / M) / S : (((bmi / M) ** L) - 1) / (L * S);
  // WHO's restricted LMS method uses linear extensions outside ±3 SD.
  if (z > 3) {
    const upper = bmiAtZScore(3, reference);
    return 3 + (bmi - upper) / (upper - bmiAtZScore(2, reference));
  }
  if (z < -3) {
    const lower = bmiAtZScore(-3, reference);
    return -3 + (bmi - lower) / (bmiAtZScore(-2, reference) - lower);
  }
  return z;
}

function classifyBmiForAge(bmi, reference) {
  // Compare unrounded BMI with unrounded cutoffs. A tiny tolerance prevents
  // floating-point noise from misclassifying a result exactly on a cutoff.
  const epsilon = 1e-10;
  if (bmi < bmiAtZScore(-3, reference) - epsilon) return 'Sangat kurus';
  if (bmi < bmiAtZScore(-2, reference) - epsilon) return 'Kurus';
  if (bmi <= bmiAtZScore(1, reference) + epsilon) return 'Normal';
  if (bmi <= bmiAtZScore(2, reference) + epsilon) return 'Gizi lebih';
  return 'Obesitas';
}

function assessBmi(data) {
  const ageMonths = data.years * 12 + data.months;
  const bmi = calculateBmi(data.weight, data.height);
  if (isAdultBmiAge(data.years, data.months)) {
    return { bmi, zScore: null, mode: 'adult', needsReview: false, category: classifyAdultBmi(bmi) };
  }
  const reference = BMI_REFERENCE[data.sex]?.[ageMonths];
  if (!reference) throw new RangeError('Umur atau jenis kelamin di luar referensi kalkulator.');
  const zScore = calculateBmiZScore(bmi, reference);
  // Extreme results warrant checking measurements before assigning a label.
  const needsReview = !Number.isFinite(zScore) || Math.abs(zScore) > 5;
  return {
    bmi,
    zScore,
    mode: 'teen',
    needsReview,
    category: needsReview ? 'Periksa kembali pengukuran' : classifyBmiForAge(bmi, reference),
  };
}

function hideBmiResult() {
  bmiElement('result').classList.add('hidden');
  bmiElement('empty').classList.remove('hidden');
  bmiElement('calculation').textContent = BMI_EXAMPLE_FORMULA;
}

function clearBmiErrors() {
  BMI_FIELDS.forEach((field) => {
    bmiElement(`${field}-error`).textContent = '';
    bmiElement(field).removeAttribute('aria-invalid');
  });
  bmiElement('error').textContent = '';
}

function renderBmiResult(data, result) {
  const { bmi, zScore, category, needsReview, mode } = result;
  const adult = mode === 'adult';
  bmiElement('empty').classList.add('hidden');
  bmiElement('result').classList.remove('hidden');
  bmiElement('value').textContent = formatBmiNumber(bmi);
  bmiElement('category').textContent = category;
  bmiElement('category').dataset.category = category === 'Normal' ? 'normal' : 'review';
  const sexLabel = adult ? 'Referensi dewasa' : (data.sex === 'girls' ? 'Perempuan' : 'Laki-laki');
  bmiElement('profile').textContent = `${sexLabel} · ${data.years} tahun ${data.months} bulan · ${formatBmiNumber(data.weight, 1)} kg · ${formatBmiNumber(data.height, 1)} cm`;
  bmiElement('zscore').textContent = adult
    ? 'Kategori IMT dewasa (batas internasional WHO). Skor-z IMT/U tidak digunakan.'
    : needsReview
      ? 'Hasil sangat jauh dari referensi. Kategori IMT/U tidak ditampilkan.'
      : `Skor-z IMT/U: ${zScore > 0 ? '+' : ''}${formatBmiNumber(zScore)} SD (perkiraan).`;

  // Each mode has its own scale and units; never plot an adult BMI on a z scale.
  const scaleValue = adult ? bmi : zScore;
  const minimum = adult ? 10 : -3;
  const maximum = adult ? 40 : 3;
  const markerPosition = ((Math.max(minimum, Math.min(maximum, scaleValue)) - minimum) / (maximum - minimum)) * 100;
  bmiElement('marker').style.left = `${markerPosition}%`;
  bmiElement('scale-wrap').classList.toggle('hidden', needsReview);
  bmiElement('scale').classList.toggle('adult-scale', adult);
  bmiElement('scale-labels').classList.toggle('adult-scale-labels', adult);
  bmiElement('scale-labels').innerHTML = adult
    ? '<span>10</span><span>18,5</span><span>25</span><span>30</span><span>40</span>'
    : '<span>−3</span><span>−2</span><span>−1</span><span>0</span><span>+1</span><span>+2</span><span>+3 SD</span>';
  const scaleDescription = adult ? 'Skala IMT 10 hingga 40 kg/m²' : 'Skala skor-z −3 hingga +3 SD';
  const unit = adult ? 'kg/m²' : 'SD';
  const clipped = scaleValue < minimum || scaleValue > maximum;
  bmiElement('scale').setAttribute('aria-label', `${scaleDescription}. Hasil ${formatBmiNumber(scaleValue)} ${unit}. ${clipped ? 'Penanda berada di ujung skala.' : ''}`);

  const advice = {
    'Normal': 'Hasil berada dalam rentang normal pada referensi IMT/U. Tetap perhatikan pola makan, aktivitas, dan pertumbuhanmu; satu angka tidak menggambarkan seluruh kesehatan.',
    'Sangat kurus': 'Hasil berada di bawah rentang referensi. Bicarakan dengan tenaga kesehatan untuk menilai pertumbuhan dan kebutuhan gizimu secara menyeluruh.',
    'Kurus': 'Hasil berada di bawah rentang normal referensi. Diskusikan pola pertumbuhan dan asupan makan dengan tenaga kesehatan.',
    'Gizi lebih': 'Hasil berada di atas rentang normal referensi. Diskusikan dengan tenaga kesehatan untuk mendapat pendampingan sesuai masa pertumbuhan.',
    'Obesitas': 'Hasil termasuk kategori obesitas pada referensi IMT/U. Tenaga kesehatan dapat membantu memastikan hasil dan menyusun langkah yang sesuai untukmu.',
  };
  const adultAdvice = {
    'Normal': 'Hasil berada dalam rentang normal IMT dewasa. Tetap perhatikan pola makan dan aktivitas fisik; IMT tidak menggambarkan seluruh kondisi kesehatan.',
    'Kurus': 'Hasil termasuk kategori kurus pada referensi dewasa. Diskusikan asupan dan kondisi kesehatan dengan tenaga kesehatan.',
    'Gizi lebih': 'Hasil termasuk gizi lebih pada referensi dewasa. Tenaga kesehatan dapat membantu menilai faktor kesehatan lain dan langkah yang sesuai.',
    'Obesitas': 'Hasil termasuk kategori obesitas pada referensi dewasa. Diskusikan dengan tenaga kesehatan untuk penilaian menyeluruh dan pendampingan.',
  };
  bmiElement('advice').textContent = needsReview
    ? 'Pastikan berat dalam kilogram, tinggi dalam sentimeter, serta umur dan jenis kelamin sudah benar. Jika data sudah benar, minta tenaga kesehatan menilai hasil ini.'
    : (adult ? adultAdvice[category] : advice[category]);
  const heightM = formatBmiNumber(data.height / 100, 3);
  bmiElement('calculation').textContent = `${formatBmiNumber(data.weight)} kg ÷ (${heightM} m × ${heightM} m) = ${formatBmiNumber(bmi)} kg/m². Kategori memakai nilai sebelum pembulatan.`;
}

function updateBmiAgeHint() {
  const years = parseBmiNumber(bmiElement('years').value);
  const monthsText = bmiElement('months').value.trim();
  const months = monthsText === '' ? 0 : parseBmiNumber(monthsText);
  const adult = isAdultBmiAge(years, months);
  bmiElement('sex').disabled = adult;
  bmiElement('sex').required = !adult;
  bmiElement('sex-label').textContent = adult
    ? 'Jenis kelamin (tidak diperlukan untuk IMT dewasa)'
    : 'Jenis kelamin pada referensi pertumbuhan';
  bmiElement('mode-help').textContent = adult
    ? 'Mode dewasa: kategori memakai batas IMT internasional WHO. Jenis kelamin tidak memengaruhi perhitungan ini.'
    : 'Mode remaja: IMT/U memakai umur dan jenis kelamin. Referensi tersedia hingga 19 tahun 0 bulan; setelah itu aplikasi beralih ke kategori dewasa.';
}

function initializeBmiCalculator() {
  const form = bmiElement('form');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearBmiErrors();
    const input = Object.fromEntries(BMI_FIELDS.map((field) => [field, bmiElement(field).value]));
    const { data, errors } = validateBmiInput(input);
    const invalidFields = Object.keys(errors);
    if (invalidFields.length) {
      hideBmiResult();
      invalidFields.forEach((field) => {
        bmiElement(`${field}-error`).textContent = errors[field];
        bmiElement(field).setAttribute('aria-invalid', 'true');
      });
      bmiElement('error').textContent = 'Periksa kolom yang ditandai sebelum menghitung.';
      bmiElement(invalidFields[0]).focus();
      return;
    }
    renderBmiResult(data, assessBmi(data));
  });
  // Hide stale results as soon as inputs change, so they cannot be mistaken
  // for the outcome of the newly entered measurements.
  form.addEventListener('input', () => { clearBmiErrors(); hideBmiResult(); updateBmiAgeHint(); });
  form.addEventListener('change', () => { clearBmiErrors(); hideBmiResult(); updateBmiAgeHint(); });
  form.addEventListener('reset', () => {
    clearBmiErrors();
    hideBmiResult();
    // Native reset restores values after the event; synchronize on the next microtask.
    queueMicrotask(updateBmiAgeHint);
  });
  bmiElement('example').addEventListener('click', () => {
    const example = { weight: '50', height: '160', years: '16', months: '0', sex: 'girls' };
    BMI_FIELDS.forEach((field) => { bmiElement(field).value = example[field]; });
    clearBmiErrors();
    hideBmiResult();
    updateBmiAgeHint();
    bmiElement('weight').focus();
  });
  updateBmiAgeHint();
  bmiElement('read').addEventListener('click', () => { showView('book'); goToPage(6); });
}
