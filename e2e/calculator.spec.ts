import { expect, test } from '@playwright/test';

test('calculates the pre-tax tip, splits the bill, and rounds each share', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: '18%' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Remove person' })).toBeDisabled();
  await page.getByLabel('Bill amount').fill('86.40');
  await page.getByLabel('Sales tax').fill('7.20');
  await page.getByRole('button', { name: '20%' }).click();
  await expect(page.locator('#tip')).toHaveText('$15.84');
  await page.getByRole('button', { name: 'Add person' }).click();
  await page.getByRole('button', { name: 'Add person' }).click();
  await expect(page.locator('#total-per-person')).toHaveText('$34.08');
  await page.getByLabel('Round up to whole dollars').check();
  await expect(page.locator('#tip')).toHaveText('$18.60');
  await expect(page.locator('#total')).toHaveText('$105.00');
  await expect(page.locator('#tip-per-person')).toHaveText('$6.20');
  await expect(page.locator('#total-per-person')).toHaveText('$35.00');

  const measurements = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    resultsBottom: document.querySelector('.results')!.getBoundingClientRect().bottom + scrollY,
    targets: [...document.querySelectorAll('input, button')].map(target => {
      const { width, height } = target.getBoundingClientRect();
      return { id: target.id || target.textContent, size: Math.min(width, height) };
    }),
  }));
  expect(measurements.scrollWidth).toBeLessThanOrEqual(320);
  expect(measurements.resultsBottom).toBeLessThanOrEqual(568);
  expect(measurements.targets.filter(target => target.size < 44)).toEqual([]);

  await page.getByLabel('Bill amount').fill('1,234,567.89');
  await expect(page.locator('#total')).toHaveText('$1,481,481.00');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('restores custom tips and preferences after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Custom tip').fill('17.25');
  await page.getByLabel('Tip on total including tax').check();
  await page.getByLabel('Round up to whole dollars').check();
  await page.getByRole('button', { name: 'Add person' }).click();
  await page.getByLabel('Bill amount').fill('40');
  await page.getByRole('button', { name: '25%' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: '25%' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Custom tip')).toHaveValue('17.25');
  await page.getByLabel('Custom tip').press('Enter');
  await page.reload();
  await expect(page.getByRole('button', { name: '25%' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByLabel('Custom tip')).toHaveValue('17.25');
  await expect(page.getByLabel('Tip on total including tax')).toBeChecked();
  await expect(page.getByLabel('Round up to whole dollars')).toBeChecked();
  await expect(page.locator('#people')).toHaveText('2 people');
  await expect(page.getByLabel('Bill amount')).toHaveValue('');
  await page.getByLabel('Bill amount').fill('40');
  await page.getByLabel('Sales tax').fill('8');
  await expect(page.locator('#tip')).toHaveText('$8.00');
});

test('reloads and calculates offline after the service worker takes control', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Tip Calculator' })).toBeVisible();
  await page.getByLabel('Bill amount').fill('19.99');
  await page.getByRole('button', { name: '15%' }).click();
  await expect(page.locator('#tip')).toHaveText('$3.00');
  await expect(page.locator('#total')).toHaveText('$22.99');
});

test('handles corrupt saved settings and invalid amounts', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('tip-calculator-settings', '{broken'));
  await page.reload();
  await expect(page.getByRole('button', { name: '18%' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#people')).toHaveText('1 person');
  await page.getByLabel('Bill amount').fill('1,23');
  await expect(page.locator('#total')).toHaveText('$0.00');
});
