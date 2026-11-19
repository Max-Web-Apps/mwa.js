import { expect, test } from '@playwright/test';

test('built documentation works under the Pages path', async ({ page }) => {
  const failedAssets: string[] = [];
  page.on('response', response => {
    if (response.status() >= 400 && new URL(response.url()).pathname.includes('/assets/')) {
      failedAssets.push(response.url());
    }
  });

  await page.goto('/mwa.js/');
  await page.getByRole('link', { name: 'Быстрый старт', exact: true }).click();
  await expect(page).toHaveURL(/\/mwa\.js\/platform\/getting-started\.html$/);
  await expect(page.getByRole('heading', { name: 'Быстрый старт' })).toBeVisible();
  const demo = 'https://max-web-apps.github.io/max-web-app-example/?mock=1';
  await expect(page.getByRole('link', { name: 'Демо с имитацией MAX' })).toHaveAttribute('href', demo);

  const response = await page.goto('/mwa.js/platform/transport.html');
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('Транспорт MAX');
  await expect(page.locator('.vp-doc')).toContainText('targetOrigin');
  await page.getByRole('button', { name: 'Поиск по документации' }).click();
  await page.getByRole('searchbox').fill('isMMA');
  await expect(page.getByRole('option').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: 'Разделы' })).toBeVisible();
  expect(failedAssets).toEqual([]);
});
