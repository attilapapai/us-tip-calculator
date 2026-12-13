import { describe, expect, it } from 'vitest';
import { calculate, parseMoney, parsePercent, receiptEntry } from '../src/money';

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

  it('parses tip percentages and tax rates up to 100 with two decimals', () => {
    expect(parsePercent('18.25')).toBe(1825);
    expect(parsePercent('8.25')).toBe(825);
    expect(parsePercent(' .5 ')).toBe(50);
    expect(parsePercent('-1')).toBeNull();
    expect(parsePercent('8.251')).toBeNull();
    expect(parsePercent('0')).toBe(0);
    expect(parsePercent('100')).toBe(10000);
    expect(parsePercent('100.01')).toBeNull();
    expect(parsePercent('18.251')).toBeNull();
    expect(parsePercent('')).toBeNull();
  });
});

describe('calculate', () => {
  const example = { amount: 9360, taxRate: 825, includesTax: true, percent: 2000, roundUp: false };

  it('backs out the tax and tips on the pre-tax subtotal', () => {
    expect(calculate(example)).toEqual({ preTax: 8647, tax: 713, tip: 1729, total: 11089 });
  });

  it('rounds pre-tax cents half up, including the exact tie', () => {
    expect(calculate({ ...example, amount: 3, taxRate: 2000 }).preTax).toBe(3);
    expect(calculate({ ...example, amount: 3, taxRate: 2001 }).preTax).toBe(2);
  });

  it('treats the entered amount as pre-tax with the toggle off', () => {
    expect(calculate({ ...example, includesTax: false }))
      .toEqual({ preTax: 9360, tax: 0, tip: 1872, total: 11232 });
  });

  it('supports a custom tax rate and a zero rate', () => {
    expect(calculate({ ...example, amount: 10750, taxRate: 750 }))
      .toEqual({ preTax: 10000, tax: 750, tip: 2000, total: 12750 });
    expect(calculate({ ...example, taxRate: 0 }).preTax).toBe(9360);
  });

  it('rounds the percentage tip half up', () => {
    const noTax = { ...example, includesTax: false, percent: 1500 };
    expect(calculate({ ...noTax, amount: 1999 }).tip).toBe(300);
    expect(calculate({ ...noTax, amount: 10 }).tip).toBe(2);
    expect(calculate({ ...noTax, amount: 9 }).tip).toBe(1);
  });

  it('adds the whole-dollar adjustment to the tip and preserves exact dollars', () => {
    expect(calculate({ ...example, roundUp: true }))
      .toEqual({ preTax: 8647, tax: 713, tip: 1740, total: 11100 });
    expect(calculate({ ...example, amount: 100, percent: 0, roundUp: true }).total).toBe(100);
  });

  it('keeps a zero receipt at zero', () => {
    expect(calculate({ ...example, amount: 0, roundUp: true }))
      .toEqual({ preTax: 0, tax: 0, tip: 0, total: 0 });
  });
});

describe('receipt entry', () => {
  it('appends digits and removes them from the right', () => {
    let entry = receiptEntry('');
    for (const [digit, value] of [['9', '0.09'], ['3', '0.93'], ['6', '9.36'], ['0', '93.60']]) {
      entry = receiptEntry(digit, entry.digits);
      expect(entry.value).toBe(value);
    }
    for (const value of ['9.36', '0.93', '0.09', '']) {
      entry = receiptEntry('', entry.digits, true);
      expect(entry.value).toBe(value);
    }
    expect(entry.cents).toBe(0);
  });

  it.each([
    ['', '', 0, ''],
    ['abc', '', 0, ''],
    ['0', '0', 0, '0.00'],
    ['005', '005', 5, '0.05'],
    ['93.60', '9360', 9360, '93.60'],
    ['$93.60', '9360', 9360, '93.60'],
    ['1,234.56', '123456', 123456, '1,234.56'],
    ['999999998', '99999999', 99999999, '999,999.99'],
  ])('formats %j', (input, digits, cents, value) => {
    expect(receiptEntry(input)).toEqual({ digits, cents, value });
  });
});
