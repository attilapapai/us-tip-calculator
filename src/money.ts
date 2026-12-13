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

const dollars = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatCents(cents: number): string {
  return `${dollars.format(Math.floor(cents / 100))}.${String(cents % 100).padStart(2, '0')}`;
}

export function receiptEntry(input: string, previous = '', backspace = false) {
  const digits = backspace ? previous.slice(0, -1) : (previous + input.replace(/\D/g, '')).slice(0, 8);
  const cents = Number(digits);
  return { digits, cents, value: digits ? formatCents(cents) : '' };
}

export function parsePercent(input: string): number | null {
  const percent = parseHundredths(input, 3);
  return percent !== null && percent <= 10_000 ? percent : null;
}

type Options = {
  amount: number;
  taxRate: number;
  includesTax: boolean;
  percent: number;
  roundUp: boolean;
};

function roundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((numerator + Math.floor(denominator / 2)) / denominator);
}

export function calculate({ amount, taxRate, includesTax, percent, roundUp }: Options) {
  const preTax = includesTax ? roundHalfUp(amount * 10_000, 10_000 + taxRate) : amount;
  const nominalTip = roundHalfUp(preTax * percent, 10_000);
  const totalWithTip = amount + nominalTip;
  const total = roundUp ? Math.ceil(totalWithTip / 100) * 100 : totalWithTip;
  return {
    preTax,
    tax: amount - preTax,
    tip: total - amount,
    total,
  };
}
