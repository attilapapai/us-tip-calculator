import { expect, test } from '@playwright/test';

test('backs out tax, tips on the subtotal, and rounds up on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: '18%' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Total includes tax')).toBeChecked();
  await expect(page.getByLabel('Tax rate')).toHaveValue('8.25');
  const amount = page.locator('#amount');
  await amount.pressSequentially('9360');
  await expect(amount).toHaveValue('93.60');
  await page.getByRole('button', { name: '20%' }).click();
  const results = page.getByRole('region', { name: 'Results' });
  const roundUpResult = results.locator('#round-up-result');
  await expect(results.locator('dt:visible')).toHaveText(['Tip (20%)', 'Total', 'Pre-tax subtotal', 'Estimated tax']);
  await expect(roundUpResult).toBeHidden();
  await expect(page.locator('#pre-tax')).toHaveText('$86.47');
  await expect(page.locator('#tax')).toHaveText('$7.13');
  await expect(page.locator('#tip')).toHaveText('$17.29');
  await expect(page.locator('#total')).toHaveText('$110.89');
  await page.getByLabel('Round up to whole dollars').check();
  await expect(page.locator('#tip')).toHaveText('$17.40');
  await expect(page.locator('#total')).toHaveText('$111.00');
  await expect(roundUpResult).toBeVisible();
  await expect(roundUpResult.locator('dd')).toHaveText('+$0.11');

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
  expect(measurements.inputModes).toEqual(['numeric', 'decimal', 'decimal']);

  await amount.fill('99999999');
  await expect(amount).toHaveValue('999,999.99');
  await expect(page.locator('#total')).toHaveText('$1,184,758.00');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByLabel('Round up to whole dollars').uncheck();
  await expect(roundUpResult).toBeHidden();
});

test('treats the amount as pre-tax with tax off and restores settings after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Tax rate').fill('7.50');
  await page.getByLabel('Receipt total').fill('9360');
  await page.getByRole('button', { name: '20%' }).click();
  await page.getByLabel('Total includes tax').uncheck();
  await expect(page.getByLabel('Tax rate')).toBeHidden();
  await expect(page.locator('#tax-result')).toBeHidden();
  await expect(page.locator('#pre-tax')).toHaveText('$93.60');
  await expect(page.locator('#tip')).toHaveText('$18.72');
  await expect(page.locator('#total')).toHaveText('$112.32');

  await page.getByLabel('Custom tip').fill('17.25');
  await expect(page.locator('#tip-label')).toHaveText('Tip (17.25%)');
  await page.getByLabel('Custom tip').clear();
  await expect(page.locator('#tip-label')).toHaveText('Tip (0%)');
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
  await expect(page.locator('#round-up-result')).toBeHidden();
  await page.getByLabel('Receipt total').fill('4000');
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
  await page.getByLabel('Receipt total').fill('9360');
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
  await page.getByLabel('Receipt total').fill('abc');
  await expect(page.locator('#total')).toHaveText('$0.00');

  await page.getByLabel('Tax rate').fill('8.251');
  await expect(page.getByLabel('Tax rate')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Enter 0 to 100%. Using 8.25%.')).toBeVisible();
  await page.getByLabel('Receipt total').fill('9360');
  await expect(page.locator('#pre-tax')).toHaveText('$86.47');
  await page.reload();
  await expect(page.getByLabel('Tax rate')).toHaveValue('8.25');
});

test('edits receipt digits from the right and accepts formatted paste', async ({ page }) => {
  await page.goto('/');
  const amount = page.locator('#amount');
  await amount.press('9');
  await expect(amount).toHaveValue('0.09');
  await amount.press('3');
  await expect(amount).toHaveValue('0.93');
  await amount.press('6');
  await expect(amount).toHaveValue('9.36');
  await amount.press('Home');
  await amount.press('0');
  await expect(amount).toHaveValue('93.60');
  await amount.press('a');
  await expect(amount).toHaveValue('93.60');
  await amount.press('Backspace');
  await expect(amount).toHaveValue('9.36');
  expect(await amount.evaluate(input => (input as HTMLInputElement).selectionStart)).toBe(4);
  for (let index = 0; index < 3; index++) await amount.press('Backspace');
  await expect(amount).toHaveValue('');
  await expect(page.locator('#total')).toHaveText('$0.00');

  await amount.evaluate(input => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '$1,234.56');
    input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  });
  await expect(amount).toHaveValue('1,234.56');
  await amount.fill('99999999');
  await amount.press('8');
  await expect(amount).toHaveValue('999,999.99');
});
