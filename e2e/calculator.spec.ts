import { expect, test } from '@playwright/test';

test('backs out tax, tips on the subtotal, and rounds up on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: '18%' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Total includes tax')).toBeChecked();
  await expect(page.getByLabel('Tax rate')).toHaveValue('8.25');
  await page.getByLabel('Receipt total').fill('93.60');
  await page.getByRole('button', { name: '20%' }).click();
  await expect(page.locator('#pre-tax')).toHaveText('$86.47');
  await expect(page.locator('#tax')).toHaveText('$7.13');
  await expect(page.locator('#tip')).toHaveText('$17.29');
  await expect(page.locator('#total')).toHaveText('$110.89');
  await page.getByLabel('Round up to whole dollars').check();
  await expect(page.locator('#tip')).toHaveText('$17.40');
  await expect(page.locator('#total')).toHaveText('$111.00');

  const measurements = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    resultsBottom: document.querySelector('.results')!.getBoundingClientRect().bottom + scrollY,
    targets: [...document.querySelectorAll('input, button')].map(target => {
      const { width, height } = target.getBoundingClientRect();
      return { id: target.id || target.textContent, size: Math.min(width, height) };
    }),
    inputModes: [...document.querySelectorAll<HTMLInputElement>('input[type="text"], input:not([type])')]
      .map(input => input.inputMode),
  }));
  expect(measurements.scrollWidth).toBeLessThanOrEqual(320);
  expect(measurements.resultsBottom).toBeLessThanOrEqual(568);
  expect(measurements.targets.filter(target => target.size < 44)).toEqual([]);
  expect(measurements.inputModes).toEqual(['decimal', 'decimal', 'decimal']);

  await page.getByLabel('Receipt total').fill('1,234,567.89');
  await expect(page.locator('#total')).toHaveText('$1,462,664.00');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('treats the amount as pre-tax with tax off and restores settings after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Tax rate').fill('7.50');
  await page.getByLabel('Receipt total').fill('93.60');
  await page.getByRole('button', { name: '20%' }).click();
  await page.getByLabel('Total includes tax').uncheck();
  await expect(page.getByLabel('Tax rate')).toBeHidden();
  await expect(page.locator('#tax-result')).toBeHidden();
  await expect(page.locator('#pre-tax')).toHaveText('$93.60');
  await expect(page.locator('#tip')).toHaveText('$18.72');
  await expect(page.locator('#total')).toHaveText('$112.32');

  await page.getByLabel('Custom tip').fill('17.25');
  await page.getByLabel('Round up to whole dollars').check();
  await page.getByRole('button', { name: '25%' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: '25%' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Custom tip')).toHaveValue('17.25');
  await page.getByLabel('Custom tip').press('Enter');
  await page.reload();
  await expect(page.getByRole('button', { name: '25%' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByLabel('Custom tip')).toHaveValue('17.25');
  await expect(page.getByLabel('Total includes tax')).not.toBeChecked();
  await expect(page.getByLabel('Tax rate')).toBeHidden();
  await expect(page.getByLabel('Round up to whole dollars')).toBeChecked();
  await expect(page.getByLabel('Receipt total')).toHaveValue('');
  await page.getByLabel('Receipt total').fill('40');
  await expect(page.locator('#tip')).toHaveText('$7.00');
  await page.getByLabel('Total includes tax').check();
  await expect(page.getByLabel('Tax rate')).toHaveValue('7.50');
  await expect(page.locator('#pre-tax')).toHaveText('$37.21');
});

test('reloads and calculates offline after the service worker takes control', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Tip Calculator' })).toBeVisible();
  await page.getByLabel('Receipt total').fill('93.60');
  await page.getByRole('button', { name: '20%' }).click();
  await expect(page.locator('#tax')).toHaveText('$7.13');
  await expect(page.locator('#total')).toHaveText('$110.89');
});

test('handles corrupt saved settings and invalid inputs', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('tip-calculator-settings', '{broken'));
  await page.reload();
  await expect(page.getByRole('button', { name: '18%' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Total includes tax')).toBeChecked();
  await expect(page.getByLabel('Tax rate')).toHaveValue('8.25');
  await page.getByLabel('Receipt total').fill('1,23');
  await expect(page.locator('#total')).toHaveText('$0.00');

  await page.getByLabel('Tax rate').fill('8.251');
  await expect(page.getByLabel('Tax rate')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Enter 0 to 100%. Using 8.25%.')).toBeVisible();
  await page.getByLabel('Receipt total').fill('93.60');
  await expect(page.locator('#pre-tax')).toHaveText('$86.47');
  await page.reload();
  await expect(page.getByLabel('Tax rate')).toHaveValue('8.25');
});
