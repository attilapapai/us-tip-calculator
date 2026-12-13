import './style.css';
import { calculate, formatCents, parsePercent, receiptEntry } from './money';
import { loadSettings, saveSettings } from './settings';

const settings = loadSettings();
const amount = document.querySelector<HTMLInputElement>('#amount')!;
const includesTax = document.querySelector<HTMLInputElement>('#includes-tax')!;
const taxSettings = document.querySelector<HTMLElement>('#tax-settings')!;
const taxRate = document.querySelector<HTMLInputElement>('#tax-rate')!;
const taxError = document.querySelector<HTMLElement>('#tax-error')!;
const custom = document.querySelector<HTMLInputElement>('#custom')!;
const customError = document.querySelector<HTMLElement>('#custom-error')!;
const roundUp = document.querySelector<HTMLInputElement>('#round-up')!;
const presets = document.querySelectorAll<HTMLButtonElement>('[data-tip]');
const total = document.querySelector<HTMLElement>('#total')!;
const tipLabel = document.querySelector<HTMLElement>('#tip-label')!;
const tip = document.querySelector<HTMLElement>('#tip')!;
const preTax = document.querySelector<HTMLElement>('#pre-tax')!;
const taxResult = document.querySelector<HTMLElement>('#tax-result')!;
const tax = document.querySelector<HTMLElement>('#tax')!;
const roundUpResult = document.querySelector<HTMLElement>('#round-up-result')!;
const roundUpDifference = document.querySelector<HTMLElement>('#round-up-difference')!;
let entry = receiptEntry('');
let pendingEntry: typeof entry | undefined;

function format(cents: number) {
  return `$${formatCents(cents)}`;
}

function render() {
  const customPercent = parsePercent(custom.value);
  const invalidCustom = custom.value.trim() !== '' && customPercent === null;
  customError.hidden = !invalidCustom;
  custom.setAttribute('aria-invalid', String(invalidCustom));

  for (const button of presets) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.tip) === settings.selection));
  }

  const invalidTaxRate = parsePercent(taxRate.value) === null;
  taxSettings.hidden = !settings.includesTax;
  taxResult.hidden = !settings.includesTax;
  taxRate.setAttribute('aria-invalid', String(invalidTaxRate));
  taxError.hidden = !invalidTaxRate;
  taxError.textContent = invalidTaxRate ? `Enter 0 to 100%. Using ${settings.taxRate}%.` : '';

  const percent = settings.selection === 'custom' ? customPercent ?? 0 : settings.selection * 100;
  const options = {
    amount: entry.cents,
    includesTax: settings.includesTax,
    taxRate: parsePercent(settings.taxRate)!,
    percent,
    roundUp: settings.roundUp,
  };
  const result = calculate(options);
  const difference = settings.roundUp ? result.total - calculate({ ...options, roundUp: false }).total : 0;

  tipLabel.textContent = `Tip (${percent / 100}%)`;
  roundUpResult.hidden = difference === 0;
  roundUpDifference.textContent = difference > 0 ? `+${format(difference)}` : '';
  total.textContent = format(result.total);
  tip.textContent = format(result.tip);
  preTax.textContent = format(result.preTax);
  tax.textContent = format(result.tax);
}

function updateSettings() {
  saveSettings(settings);
  render();
}

custom.value = settings.custom;
includesTax.checked = settings.includesTax;
taxRate.value = settings.taxRate;
roundUp.checked = settings.roundUp;

function moveAmountCaretToEnd() {
  amount.setSelectionRange(amount.value.length, amount.value.length);
}

function updateAmount(next: typeof entry) {
  entry = next;
  amount.value = entry.value;
  moveAmountCaretToEnd();
  render();
}

function isAmountSelected() {
  return amount.selectionStart === 0 && amount.selectionEnd === amount.value.length;
}

amount.addEventListener('click', moveAmountCaretToEnd);
amount.addEventListener('beforeinput', event => {
  pendingEntry = undefined;
  const selected = isAmountSelected();
  if (event.inputType.startsWith('insert') && event.data !== null) {
    pendingEntry = /\d/.test(event.data)
      ? receiptEntry(event.data, selected ? '' : entry.digits)
      : entry;
  } else if (event.inputType.startsWith('delete')) {
    pendingEntry = selected ? receiptEntry('') : event.inputType.endsWith('Backward')
      ? receiptEntry('', entry.digits, true)
      : entry;
  }
  if (pendingEntry && event.cancelable) {
    event.preventDefault();
    updateAmount(pendingEntry);
    pendingEntry = undefined;
  }
});
amount.addEventListener('input', () => {
  updateAmount(pendingEntry ?? receiptEntry(amount.value));
  pendingEntry = undefined;
});
amount.addEventListener('paste', event => {
  if (!event.clipboardData) return;
  event.preventDefault();
  const pasted = event.clipboardData.getData('text');
  updateAmount(/\d/.test(pasted) ? receiptEntry(pasted, isAmountSelected() ? '' : entry.digits) : entry);
});
taxRate.addEventListener('input', () => {
  if (parsePercent(taxRate.value) !== null) settings.taxRate = taxRate.value.trim();
  updateSettings();
});
custom.addEventListener('input', () => {
  settings.selection = 'custom';
  if (parsePercent(custom.value) !== null || !custom.value.trim()) settings.custom = custom.value.trim();
  updateSettings();
});
custom.addEventListener('click', () => {
  if (parsePercent(custom.value) === null) return;
  settings.selection = 'custom';
  updateSettings();
});
custom.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || parsePercent(custom.value) === null) return;
  settings.selection = 'custom';
  updateSettings();
});

for (const button of presets) {
  button.addEventListener('click', () => {
    settings.selection = Number(button.dataset.tip);
    if (parsePercent(custom.value) === null) custom.value = settings.custom;
    updateSettings();
  });
}

includesTax.addEventListener('change', () => {
  settings.includesTax = includesTax.checked;
  updateSettings();
});
roundUp.addEventListener('change', () => {
  settings.roundUp = roundUp.checked;
  updateSettings();
});
render();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('./sw.js', document.baseURI)).catch(error => {
    console.error('Service worker registration failed', error);
  });
}
