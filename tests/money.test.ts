import { describe, expect, it } from 'vitest';
import { calculate, parseMoney, parsePercent } from '../src/money';

describe('amount parsing', () => {
  it.each([
    ['86.4', 8640], ['86.40', 8640], ['1,234.56', 123456], [' .05 ', 5],
    ['42.', 4200], ['0', 0], ['0.01', 1], ['999,999,999.99', 99999999999],
  ])('parses %j as %i cents', (input, cents) => {
    expect(parseMoney(input)).toBe(cents);
  });

  it.each(['', '.', 'abc', '1,23', '-1', '1e3', '$1.50', '1.001', '1,000,000,000'])(
    'treats %j as zero',
    input => expect(parseMoney(input)).toBe(0),
  );

  it('supports custom percentages up to 100 with two decimals', () => {
    expect(parsePercent('18.25')).toBe(1825);
    expect(parsePercent('0')).toBe(0);
    expect(parsePercent('100')).toBe(10000);
    expect(parsePercent('100.01')).toBeNull();
    expect(parsePercent('18.251')).toBeNull();
    expect(parsePercent('')).toBeNull();
  });
});

describe('calculate', () => {
  const example = { bill: 8640, tax: 720, percent: 2000, tipOnTotal: false, people: 1, roundUp: false };

  it('rounds cents half up', () => {
    expect(calculate({ ...example, bill: 1999, tax: 0, percent: 1500 }).tip).toBe(300);
    expect(calculate({ ...example, bill: 10, tax: 0, percent: 1500 }).tip).toBe(2);
    expect(calculate({ ...example, bill: 9, tax: 0, percent: 1500 }).tip).toBe(1);
  });

  it('uses the pre-tax amount by default and supports tipping on the total', () => {
    expect(calculate(example)).toEqual({ tip: 1584, total: 10224, tipPerPerson: 1584, totalPerPerson: 10224 });
    expect(calculate({ ...example, tipOnTotal: true }).tip).toBe(1728);
  });

  it('clamps the pre-tax amount to zero', () => {
    expect(calculate({ ...example, bill: 500 }).tip).toBe(0);
  });

  it('rounds each displayed share up to a cent', () => {
    expect(calculate({ ...example, bill: 107, tax: 0, people: 3 }))
      .toEqual({ tip: 21, total: 128, tipPerPerson: 7, totalPerPerson: 43 });
    expect(calculate({ ...example, bill: 108, tax: 0, people: 4 }).tipPerPerson).toBe(6);
  });

  it('adds the whole-dollar adjustment to the tip for one person', () => {
    expect(calculate({ ...example, roundUp: true }))
      .toEqual({ tip: 1660, total: 10300, tipPerPerson: 1660, totalPerPerson: 10300 });
    expect(calculate({ ...example, bill: 100, percent: 0, roundUp: true }).total).toBe(100);
  });

  it('rounds each share to whole dollars when splitting', () => {
    expect(calculate({ ...example, people: 3, roundUp: true }))
      .toEqual({ tip: 1860, total: 10500, tipPerPerson: 620, totalPerPerson: 3500 });
    expect(calculate({ ...example, bill: 600, percent: 0, people: 3, roundUp: true }).tip).toBe(0);
    expect(calculate({ ...example, bill: 1, people: 3, roundUp: true }).total).toBe(300);
  });

  it('keeps a zero bill at zero', () => {
    expect(calculate({ ...example, bill: 0, people: 3, roundUp: true }))
      .toEqual({ tip: 0, total: 0, tipPerPerson: 0, totalPerPerson: 0 });
  });
});
