import { maxPeople, parsePercent } from './money';

export const presets = [15, 18, 20, 22, 25];
const key = 'tip-calculator-settings';

type Settings = {
  selection: number | 'custom';
  custom: string;
  tipOnTotal: boolean;
  roundUp: boolean;
  people: number;
};

const defaults: Settings = {
  selection: 18,
  custom: '',
  tipOnTotal: false,
  roundUp: false,
  people: 1,
};

export function loadSettings(): Settings {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (typeof saved !== 'object' || saved === null) return { ...defaults };

    const { selection, custom, tipOnTotal, roundUp, people } = saved as Record<string, unknown>;
    return {
      selection: selection === 'custom' || (typeof selection === 'number' && presets.includes(selection))
        ? selection : defaults.selection,
      custom: typeof custom === 'string' && parsePercent(custom) !== null ? custom : '',
      tipOnTotal: tipOnTotal === true,
      roundUp: roundUp === true,
      people: typeof people === 'number' && Number.isInteger(people) && people >= 1 && people <= maxPeople
        ? people : defaults.people,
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
