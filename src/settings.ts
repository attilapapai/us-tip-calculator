import { parsePercent } from './money';

const presets = [15, 18, 20, 22, 25];
const key = 'tip-calculator-settings';
const defaultTaxRate = '8.25';

type Settings = {
  selection: number | 'custom';
  custom: string;
  includesTax: boolean;
  taxRate: string;
  roundUp: boolean;
};

const defaults: Settings = {
  selection: 18,
  custom: '',
  includesTax: true,
  taxRate: defaultTaxRate,
  roundUp: false,
};

export function loadSettings(): Settings {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (typeof saved !== 'object' || saved === null) return { ...defaults };

    const { selection, custom, includesTax, taxRate, roundUp } = saved as Record<string, unknown>;
    return {
      selection: selection === 'custom' || (typeof selection === 'number' && presets.includes(selection))
        ? selection : defaults.selection,
      custom: typeof custom === 'string' && parsePercent(custom) !== null ? custom : '',
      includesTax: typeof includesTax === 'boolean' ? includesTax : defaults.includesTax,
      taxRate: typeof taxRate === 'string' && parsePercent(taxRate) !== null ? taxRate : defaults.taxRate,
      roundUp: roundUp === true,
    };
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(key, JSON.stringify(settings));
  } catch {
    return;
  }
}
