import './style.css';
import { calculate, maxPeople, parseMoney, parsePercent } from './money';
import { loadSettings, saveSettings } from './settings';

const settings = loadSettings();
const bill = document.querySelector<HTMLInputElement>('#bill')!;
const tax = document.querySelector<HTMLInputElement>('#tax')!;
const custom = document.querySelector<HTMLInputElement>('#custom')!;
const customError = document.querySelector<HTMLElement>('#custom-error')!;
const tipOnTotal = document.querySelector<HTMLInputElement>('#tip-on-total')!;
const roundUp = document.querySelector<HTMLInputElement>('#round-up')!;
const remove = document.querySelector<HTMLButtonElement>('#remove')!;
const add = document.querySelector<HTMLButtonElement>('#add')!;
const people = document.querySelector<HTMLElement>('#people')!;
const presets = document.querySelectorAll<HTMLButtonElement>('[data-tip]');
const total = document.querySelector<HTMLElement>('#total')!;
const tip = document.querySelector<HTMLElement>('#tip')!;
const tipPerPerson = document.querySelector<HTMLElement>('#tip-per-person')!;
const totalPerPerson = document.querySelector<HTMLElement>('#total-per-person')!;
const dollars = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function format(cents: number) {
  return `$${dollars.format(Math.floor(cents / 100))}.${String(cents % 100).padStart(2, '0')}`;
}

function render() {
  const customPercent = parsePercent(custom.value);
  const invalidCustom = custom.value.trim() !== '' && customPercent === null;
  customError.hidden = !invalidCustom;
  custom.setAttribute('aria-invalid', String(invalidCustom));

  for (const button of presets) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.tip) === settings.selection));
  }

  remove.setAttribute('aria-disabled', String(settings.people === 1));
  add.setAttribute('aria-disabled', String(settings.people === maxPeople));
  people.textContent = settings.people === 1 ? '1 person' : `${settings.people} people`;

  const result = calculate({
    ...settings,
    bill: parseMoney(bill.value),
    tax: parseMoney(tax.value),
    percent: settings.selection === 'custom' ? customPercent ?? 0 : settings.selection * 100,
  });
  total.textContent = format(result.total);
  tip.textContent = format(result.tip);
  tipPerPerson.textContent = format(result.tipPerPerson);
  totalPerPerson.textContent = format(result.totalPerPerson);
}

function updateSettings() {
  saveSettings(settings);
  render();
}

custom.value = settings.custom;
tipOnTotal.checked = settings.tipOnTotal;
roundUp.checked = settings.roundUp;

bill.addEventListener('input', render);
tax.addEventListener('input', render);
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

tipOnTotal.addEventListener('change', () => {
  settings.tipOnTotal = tipOnTotal.checked;
  updateSettings();
});
roundUp.addEventListener('change', () => {
  settings.roundUp = roundUp.checked;
  updateSettings();
});
remove.addEventListener('click', () => {
  if (settings.people <= 1) return;
  settings.people--;
  updateSettings();
});
add.addEventListener('click', () => {
  if (settings.people >= maxPeople) return;
  settings.people++;
  updateSettings();
});

render();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('./sw.js', document.baseURI)).catch(error => {
    console.error('Service worker registration failed', error);
  });
}
