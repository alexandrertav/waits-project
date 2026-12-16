import { expect, test } from '@playwright/test';

test('the lesson library opens the full simulated pH sequence on desktop', async ({ page }) => {
  await page.goto('/components/probe-ph/');
  await page.getByRole('navigation', { name: 'Explorer' }).getByRole('link', { name: 'Lessons' }).click();
  await expect(page).toHaveURL('/lessons/');
  await page.getByRole('link', { name: 'Follow a simulated pH reading' }).click();

  const stages = ['Probe in water', 'pH EZO circuit', 'UART selection', 'ESP32 sender', 'LoRa link', 'Separate receiver'];
  for (const [index, stage] of stages.entries()) {
    const current = page.getByRole('region', { name: stage, exact: true });
    await expect(current.getByRole('heading', { name: stage, exact: true })).toBeVisible();
    await expect(current.getByText(`Step ${index + 1} of 6`, { exact: true })).toBeVisible();
    await expect(current.getByRole('navigation', { name: 'Lesson steps' }).locator('[aria-current="step"]')).toHaveText(new RegExp(`${stage}$`));
    await expect(current.getByRole('list', { name: 'Signal path' }).locator('[aria-current="step"]')).toHaveText(stage);
    if (index < stages.length - 1) await current.getByRole('link', { name: /^Next/ }).click();
  }
  await expect(page.getByRole('region', { name: 'Separate receiver' })).toContainText('In this simulated reception, it receives Ph:7.00.');
  await page.getByRole('link', { name: /^Previous/ }).click();
  await expect(page.getByRole('heading', { name: 'LoRa link', exact: true })).toBeVisible();
});

test('a phone can open and resume any lesson step with JavaScript disabled', async ({ browser }) => {
  test.setTimeout(60_000);
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.goto('/components/probe-ph/');
    await page.getByRole('link', { name: /Follow a simulated pH reading/ }).click();
    await expect(page.getByRole('heading', { name: 'Probe in water', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    await page.getByRole('navigation', { name: 'Lesson steps' }).getByRole('link', { name: /pH EZO circuit/ }).press('Enter');
    await expect(page).toHaveURL('/lessons/ph-reading/#ezo');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'pH EZO circuit', exact: true })).toBeVisible();
    await expect(page.getByRole('list', { name: 'Signal path' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    await page.getByRole('link', { name: 'pH EZO circuit', exact: true }).click();
    await expect(page).toHaveURL('/components/ezo-ph/');
    await page.getByRole('link', { name: /Follow a simulated pH reading/ }).click();
    await expect(page).toHaveURL('/lessons/ph-reading/#ezo');
    const ezo = page.getByRole('region', { name: 'pH EZO circuit', exact: true });
    await expect(ezo).toBeVisible();
    await ezo.getByRole('navigation', { name: 'Lesson steps' }).getByRole('link', { name: /UART selection/ }).press('Enter');
    await expect(page.getByRole('heading', { name: 'UART selection', exact: true })).toBeVisible();
    await expect(page.getByText('The installed channel assignment needs a physical check.', { exact: false })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    for (const stage of ['ESP32 sender', 'LoRa link', 'Separate receiver']) {
      await page.getByRole('link', { name: 'Next step' }).click();
      await expect(page.getByRole('heading', { name: stage, exact: true })).toBeVisible();
      await expect(page.getByRole('list', { name: 'Signal path' }).locator('[aria-current="step"]')).toHaveText(stage);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    }
  } finally {
    await context.close();
  }
});
