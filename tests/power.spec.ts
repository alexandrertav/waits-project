import { expect, test } from '@playwright/test';

const lessonPath = '/lessons/how-waits-gets-power/';
const lessonTitle = 'How WAITS gets power';
const stages = [
  ['solar-panel', 'Solar panel'],
  ['charge-controller', 'Solar charge controller'],
  ['battery', 'Battery'],
  ['electronics', 'Electronics'],
];

test('the library opens a manual power lesson with synchronized progress and functional flow', async ({ page }) => {
  await page.goto('/lessons/');
  await page.getByRole('link', { name: lessonTitle, exact: true }).click();

  for (const [index, [id, title]] of stages.entries()) {
    const step = page.getByRole('region', { name: title, exact: true });
    await expect(page).toHaveURL(index === 0 ? lessonPath : `${lessonPath}#${id}`);
    await expect(step.getByText(`Step ${index + 1} of 4`)).toBeVisible();
    await expect(step.getByRole('navigation', { name: 'Lesson steps' }).locator('[aria-current="step"]')).toHaveText(`${index + 1}. ${title}`);
    const flow = step.getByRole('list', { name: 'Functional power flow' });
    await expect(flow.getByRole('listitem')).toHaveText(stages.map(([, name]) => name));
    await expect(flow.locator('[aria-current="step"]')).toHaveText(title);
    if (index < stages.length - 1) await step.getByRole('link', { name: 'Next step' }).click();
  }

  await page.getByRole('link', { name: 'Previous step' }).click();
  await expect(page).toHaveURL(`${lessonPath}#battery`);
});

test.describe('on a small screen with reduced motion and JavaScript disabled', () => {
  test.use({
    javaScriptEnabled: false,
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 740 },
    isMobile: true,
    hasTouch: true,
  });

  test('direct steps stay readable and each component links back to its lesson step', async ({ page }) => {
    await page.goto(`${lessonPath}#battery`);
    const batteryStep = page.getByRole('region', { name: 'Battery' });
    await expect(batteryStep).toContainText('stores energy');
    await expect(batteryStep.getByText(/Functional power flow for the photographed WAITS prototype/)).toBeVisible();
    await page.getByRole('navigation', { name: 'Lesson steps' }).getByRole('link', { name: /Electronics/ }).press('Enter');
    await expect(page).toHaveURL(`${lessonPath}#electronics`);
    await page.reload();
    await expect(page.getByRole('region', { name: 'Electronics' })).toBeVisible();

    const parts = [
      ['solar-panel', 'Solar panel', 'solar-panel'],
      ['charge-controller', 'Solar charge controller', 'charge-controller'],
      ['battery', 'Battery', 'battery'],
      ['esp32-sender', 'ESP32 sender', 'electronics'],
      ['tentacle-shield', 'Tentacle Shield', 'electronics'],
    ];
    for (const [part, name, step] of parts) {
      await page.goto(`${lessonPath}#${step}`);
      await expect(page.getByRole('list', { name: 'Functional power flow' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      await page.getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(`/components/${part}/`);
      await page.getByRole('link', { name: new RegExp(lessonTitle) }).click();
      await expect(page).toHaveURL(`${lessonPath}#${step}`);
      await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    }
  });
});
