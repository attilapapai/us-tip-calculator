function parseHundredths(input: string, wholeDigits: number): number | null {
  const match = /^(\d+|\d{1,3}(?:,\d{3})+)?(?:\.(\d{0,2}))?$/.exec(input.trim());
  if (!match || (!match[1] && !match[2])) return null;

  const whole = (match[1] ?? '').replaceAll(',', '').replace(/^0+/, '');
  if (whole.length > wholeDigits) return null;

  return Number(whole) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

export function parseMoney(input: string): number {
  return parseHundredths(input, 9) ?? 0;
}

export function parsePercent(input: string): number | null {
  const percent = parseHundredths(input, 3);
  return percent !== null && percent <= 10_000 ? percent : null;
}

export const maxPeople = 99;

type Options = {
  bill: number;
  tax: number;
  percent: number;
  tipOnTotal: boolean;
  people: number;
  roundUp: boolean;
};

export function calculate({ bill, tax, percent, tipOnTotal, people, roundUp }: Options) {
  const base = tipOnTotal ? bill : Math.max(0, bill - tax);
  const nominalTip = Math.floor((base * percent + 5_000) / 10_000);
  const subtotal = bill + nominalTip;
  const increment = people * 100;
  const total = roundUp ? Math.ceil(subtotal / increment) * increment : subtotal;
  const tip = total - bill;

  return {
    tip,
    total,
    tipPerPerson: Math.ceil(tip / people),
    totalPerPerson: Math.ceil(total / people),
  };
}
