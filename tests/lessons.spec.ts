import { expect, test } from '@playwright/test';

const tourPath = '/lessons/meet-the-waits-unit/';

test('learners open the assembly tour from the lesson library', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Explorer' }).getByRole('link', { name: 'Lessons' }).click();
  await expect(page).toHaveURL('/lessons/');
  await expect(page.getByText(/identify the main parts of the WAITS unit/i)).toBeVisible();
  await page.getByRole('link', { name: 'Meet the WAITS unit' }).click();
  await expect(page).toHaveURL(tourPath);
  await expect(page.getByRole('heading', { name: 'Closed unit' })).toBeVisible();
  await expect(page.getByText('Step 1 of 6', { exact: true })).toBeVisible();
  await expect(page.getByRole('figure', { name: 'Closed unit exterior' })).toBeVisible();
  await page.getByRole('link', { name: 'Next step' }).click();
  await expect(page).toHaveURL(`${tourPath}#panel-and-antenna`);
  await expect(page.getByRole('figure', { name: 'Lid exterior from above' })).toBeVisible();
});

test.describe('assembly lesson without JavaScript or WebGL', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce', viewport: { width: 320, height: 740 } });

  test('a shared step restores its guide and keyboard navigation changes the entire view', async ({ page }) => {
    await page.goto(`${tourPath}#open-lid`);
    await page.reload();
    const step = page.getByRole('region', { name: 'Open lid', exact: true });
    await expect(step.getByText('Step 3 of 6')).toBeVisible();
    await expect(step.getByRole('figure', { name: 'Open enclosure and rear hinge' })).toBeVisible();
    await expect(step.getByText(/find the rear hinge between the lid and the base/i)).toBeVisible();
    await expect(step.getByRole('link', { name: '3. Open lid' })).toHaveAttribute('aria-current', 'step');
    await expect(page.getByRole('heading', { name: 'Closed unit' })).toBeHidden();

    await step.getByRole('link', { name: 'Next step' }).press('Enter');
    await expect(page).toHaveURL(`${tourPath}#sensing-and-control`);
    await expect(page.getByRole('region', { name: 'Sensing and control' })).toBeFocused();
    await expect(page.getByRole('figure', { name: 'Sensing and control inside the open enclosure' })).toBeVisible();
    await page.getByRole('link', { name: 'Previous step' }).press('Enter');
    await expect(step).toBeFocused();

    await step.getByRole('link', { name: '6. Underside fittings' }).press('Enter');
    await expect(page).toHaveURL(`${tourPath}#underside-fittings`);
    await expect(page.getByText('Step 6 of 6')).toBeVisible();
    await expect(page.getByRole('figure', { name: 'Probe fittings beneath the base' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Next step' })).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.goBack();
    await expect(step).toBeVisible();
  });

  test('a component detail page links back to the originating step after a reload', async ({ page }) => {
    await page.goto(`${tourPath}#power-inside`);
    const step = page.getByRole('region', { name: 'Power inside' });
    await step.getByRole('link', { name: 'Battery', exact: true }).press('Enter');
    await expect(page).toHaveURL('/components/battery/');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Battery', level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Return to lesson: Power inside' }).press('Enter');
    await expect(page).toHaveURL(`${tourPath}#power-inside`);
    await expect(step.getByText('Step 5 of 6')).toBeVisible();
    await expect(step.getByRole('figure', { name: 'Battery and charge controller inside the open enclosure' })).toBeVisible();
  });
});
