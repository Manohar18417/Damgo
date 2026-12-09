const PROFIT_PRESETS = {
 paddy: { label: 'Paddy', area: 1, yieldPerAcre: 22, price: 2300, seed: 1200, fertiliser: 3500, labour: 5000, other: 3000 },
 wheat: { label: 'Wheat', area: 1, yieldPerAcre: 18, price: 2400, seed: 1500, fertiliser: 3000, labour: 4000, other: 2500 },
 cotton: { label: 'Cotton', area: 1, yieldPerAcre: 8, price: 7000, seed: 2000, fertiliser: 4500, labour: 8000, other: 4000 },
 maize: { label: 'Maize', area: 1, yieldPerAcre: 25, price: 2100, seed: 1200, fertiliser: 3000, labour: 4000, other: 2000 }
};

const profitMoney = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const profitQuantity = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

let profitInitialized = false;
let activeProfitCrop = 'paddy';
let profitUi = null;

export function initializeProfitCalculator() {
 if (profitInitialized) return;
 const section = document.getElementById('profit-calculator-section');
 if (!section) return;

 const fields = {
  area: document.getElementById('profitArea'),
  yieldPerAcre: document.getElementById('profitYield'),
  price: document.getElementById('profitPrice'),
  seed: document.getElementById('profitSeedCost'),
  fertiliser: document.getElementById('profitFertiliserCost'),
  labour: document.getElementById('profitLabourCost'),
  other: document.getElementById('profitOtherCost')
 };

 const form = document.getElementById('profitCalculatorForm');
 const results = document.getElementById('profitResults');
 const required = [form, results].concat(Object.values(fields));
 if (required.some(function (element) { return !element; })) return;

 profitInitialized = true;
 profitUi = {
  form: form,
  fields: fields,
  results: results,
  presets: Array.from(section.querySelectorAll('[data-crop]')),
  reset: section.querySelector('[data-profit-reset]'),
  print: document.getElementById('profitPrintBtn'),
  error: document.getElementById('profitError'),
  cropLabel: document.getElementById('profitCropLabel'),
  status: document.getElementById('profitStatus'),
  heroLabel: document.getElementById('profitHeroLabel'),
  amount: document.getElementById('profitAmount'),
  caption: document.getElementById('profitCaption'),
  revenue: document.getElementById('profitRevenue'),
  totalCost: document.getElementById('profitCost'),
  perAcre: document.getElementById('profitPerAcre'),
  breakEven: document.getElementById('profitBreakEven'),
  costPerAcre: document.getElementById('profitCostPerAcre'),
  costBar: document.getElementById('profitCostBar'),
  seedShare: document.getElementById('profitSeedShare'),
  fertiliserShare: document.getElementById('profitFertiliserShare'),
  labourShare: document.getElementById('profitLabourShare'),
  otherShare: document.getElementById('profitOtherShare'),
  seedValue: document.getElementById('profitSeedValue'),
  fertiliserValue: document.getElementById('profitFertiliserValue'),
  labourValue: document.getElementById('profitLabourValue'),
  otherValue: document.getElementById('profitOtherValue'),
  totalYield: document.getElementById('profitTotalYield'),
  breakEvenYield: document.getElementById('profitBreakEvenYield'),
  costAcre: document.getElementById('profitCostAcre'),
  advice: document.getElementById('profitAdvice'),
  adviceText: document.getElementById('profitAdviceText')
 };

 profitUi.presets.forEach(function (button) {
  button.addEventListener('click', function () {
   applyProfitPreset(button.getAttribute('data-crop'), false);
  });
 });

 if (profitUi.reset) {
  profitUi.reset.addEventListener('click', function () {
   applyProfitPreset(activeProfitCrop, false);
  });
 }

 if (profitUi.print) {
  profitUi.print.addEventListener('click', function () {
   calculateProfit(false);
   window.print();
  });
 }

 form.addEventListener('submit', function (event) {
  event.preventDefault();
  const valid = calculateProfit(true);
  if (valid && window.matchMedia('(max-width: 980px)').matches) {
   results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
 });

 Object.values(fields).forEach(function (input) {
  input.addEventListener('input', function () {
   if (profitUi.error) profitUi.error.hidden = true;
   clearProfitInvalid();
   calculateProfit(false);
  });
 });

 applyProfitPreset('paddy', false);
}

function applyProfitPreset(name, showError) {
 const preset = PROFIT_PRESETS[name];
 if (!preset || !profitUi) return;
 activeProfitCrop = name;

 profitUi.presets.forEach(function (button) {
  const active = button.getAttribute('data-crop') === name;
  button.classList.toggle('is-active', active);
  button.setAttribute('aria-pressed', active ? 'true' : 'false');
 });

 profitUi.fields.area.value = String(preset.area);
 profitUi.fields.yieldPerAcre.value = String(preset.yieldPerAcre);
 profitUi.fields.price.value = String(preset.price);
 profitUi.fields.seed.value = String(preset.seed);
 profitUi.fields.fertiliser.value = String(preset.fertiliser);
 profitUi.fields.labour.value = String(preset.labour);
 profitUi.fields.other.value = String(preset.other);

 calculateProfit(showError === true);
}

function clearProfitInvalid() {
 if (!profitUi) return;
 Object.values(profitUi.fields).forEach(function (input) {
  input.removeAttribute('aria-invalid');
 });
}

function markProfitInvalid(input) {
 if (input) input.setAttribute('aria-invalid', 'true');
}

function readProfitPlan() {
 const fields = profitUi.fields;
 const errors = [];
 clearProfitInvalid();

 function positive(input, message) {
  const value = Number(input.value);
  if (!Number.isFinite(value) || value <= 0) {
   markProfitInvalid(input);
   errors.push(message);
   return null;
  }
  return value;
 }

 function cost(input) {
  if (input.value.trim() === '') return 0;
  const value = Number(input.value);
  if (!Number.isFinite(value) || value < 0) {
   markProfitInvalid(input);
   errors.push('Cost values cannot be negative. Enter 0 if there is no cost.');
   return null;
  }
  return value;
 }

 const area = positive(fields.area, 'Enter an area greater than 0 acres.');
 const yieldPerAcre = positive(fields.yieldPerAcre, 'Enter expected yield greater than 0 quintals per acre.');
 const price = positive(fields.price, 'Enter a selling price greater than 0.');
 const seed = cost(fields.seed);
 const fertiliser = cost(fields.fertiliser);
 const labour = cost(fields.labour);
 const other = cost(fields.other);

 if (errors.length) {
  const firstInvalid = Object.values(fields).find(function (input) { return input.getAttribute('aria-invalid') === 'true'; });
  if (firstInvalid) firstInvalid.focus();
  return { errors: errors, first: errors[0] };
 }

 return {
  values: { area: area, yieldPerAcre: yieldPerAcre, price: price, seed: seed, fertiliser: fertiliser, labour: labour, other: other }
 };
}

function calculateProfit(showError) {
 if (!profitUi) return false;
 const plan = readProfitPlan();

 if (plan.errors) {
  if (showError && profitUi.error) {
   profitUi.error.textContent = plan.first;
   profitUi.error.hidden = false;
  }
  return false;
 }

 if (profitUi.error) profitUi.error.hidden = true;
 const values = plan.values;
 const totalYield = values.area * values.yieldPerAcre;
 const revenue = totalYield * values.price;
 const costPerAcre = values.seed + values.fertiliser + values.labour + values.other;
 const totalCost = costPerAcre * values.area;
 const profit = revenue - totalCost;
 const profitPerAcre = profit / values.area;
 const breakEvenPrice = totalYield > 0 ? totalCost / totalYield : 0;
 const breakEvenYield = values.price > 0 ? totalCost / values.price : 0;
 const preset = PROFIT_PRESETS[activeProfitCrop] || PROFIT_PRESETS.paddy;
 const isLoss = profit < 0;

 profitUi.cropLabel.textContent = preset.label;
 profitUi.heroLabel.textContent = isLoss ? 'Estimated net loss' : (profit === 0 ? 'Estimated result' : 'Estimated net profit');
 profitUi.amount.textContent = signedProfitMoney(profit);
 profitUi.caption.textContent = preset.label + ' · ' + formatProfitNumber(values.area) + (values.area === 1 ? ' acre' : ' acres') + ' · ' + formatProfitQuantity(totalYield) + ' q expected yield';

 if (isLoss) {
  profitUi.status.textContent = 'Estimated loss';
  profitUi.status.className = 'profit-status-pill is-loss';
 } else if (profit === 0) {
  profitUi.status.textContent = 'Break-even';
  profitUi.status.className = 'profit-status-pill is-even';
 } else {
  profitUi.status.textContent = 'Estimated profit';
  profitUi.status.className = 'profit-status-pill is-profit';
 }

 profitUi.revenue.textContent = formatProfitMoney(revenue);
 profitUi.totalCost.textContent = formatProfitMoney(totalCost);
 profitUi.perAcre.textContent = signedProfitMoney(profitPerAcre);
 profitUi.breakEven.textContent = formatProfitMoney(breakEvenPrice) + '/q';
 profitUi.costPerAcre.textContent = formatProfitMoney(costPerAcre) + '/acre';
 profitUi.totalYield.textContent = formatProfitQuantity(totalYield) + ' q';
 profitUi.breakEvenYield.textContent = formatProfitQuantity(breakEvenYield) + ' q';
 profitUi.costAcre.textContent = formatProfitMoney(costPerAcre);

 setProfitShare(profitUi.seedShare, values.seed, costPerAcre);
 setProfitShare(profitUi.fertiliserShare, values.fertiliser, costPerAcre);
 setProfitShare(profitUi.labourShare, values.labour, costPerAcre);
 setProfitShare(profitUi.otherShare, values.other, costPerAcre);

 profitUi.seedValue.textContent = formatProfitMoney(values.seed) + '/acre';
 profitUi.fertiliserValue.textContent = formatProfitMoney(values.fertiliser) + '/acre';
 profitUi.labourValue.textContent = formatProfitMoney(values.labour) + '/acre';
 profitUi.otherValue.textContent = formatProfitMoney(values.other) + '/acre';

 profitUi.costBar.setAttribute('aria-label', 'Cost split per acre: seeds ' + formatProfitMoney(values.seed) + ', fertiliser and crop care ' + formatProfitMoney(values.fertiliser) + ', labour ' + formatProfitMoney(values.labour) + ', irrigation and other ' + formatProfitMoney(values.other) + '.');

 if (isLoss) {
  profitUi.adviceText.textContent = 'At this price and cost, the plan shows a loss of about ' + formatProfitMoney(Math.abs(profitPerAcre)) + ' per acre. Recheck the mandi price and input bills before committing.';
  profitUi.advice.className = 'profit-advice is-warning';
  setProfitAdviceIcon('fas fa-triangle-exclamation');
 } else if (profit === 0) {
  profitUi.adviceText.textContent = 'This plan roughly breaks even. A small change in price or yield will decide the result.';
  profitUi.advice.className = 'profit-advice is-neutral';
  setProfitAdviceIcon('fas fa-scale-balanced');
 } else {
  profitUi.adviceText.textContent = 'At these figures, the plan leaves about ' + formatProfitMoney(profitPerAcre) + ' per acre after the costs entered. Check the mandi price again before you sell.';
  profitUi.advice.className = 'profit-advice is-positive';
  setProfitAdviceIcon('fas fa-lightbulb');
 }

 return true;
}

function setProfitAdviceIcon(className) {
 if (!profitUi || !profitUi.advice) return;
 const icon = profitUi.advice.querySelector('i');
 if (icon) icon.className = className;
}

function setProfitShare(element, value, total) {
 if (!element) return;
 const share = total > 0 ? (value / total) * 100 : 0;
 element.style.width = share.toFixed(2) + '%';
 element.hidden = share <= 0;
}

function formatProfitMoney(value) {
 return '₹' + profitMoney.format(Math.round(Math.abs(value)));
}

function signedProfitMoney(value) {
 const prefix = value < 0 ? '−' : '';
 return prefix + formatProfitMoney(value);
}

function formatProfitNumber(value) {
 return profitQuantity.format(Math.round(value * 10) / 10);
}

function formatProfitQuantity(value) {
 return profitQuantity.format(Math.round(value * 10) / 10);
}
