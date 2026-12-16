import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test.describe('Portuguese navbar', () => {
  test.use({ locale: 'pt-BR' });

  test('the build and reference pages keep the navbar language on direct visits', async ({ page }) => {
    await page.goto('/build/');
    const nav = page.getByRole('navigation', { name: 'Explorador' });
    for (const name of ['Peças e ferramentas', 'Sobre', 'Lições', 'Guia de calibração']) {
      await nav.getByRole('link', { name }).press('Enter');
      await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    }
  });
});

test('the navbar opens the tutorial and the bench notes for each stage without JavaScript', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Explorer' }).getByRole('link', { name: 'Calibration guide' }).press('Enter');
  await expect(page).toHaveURL('/build/');
  await expect(page.getByRole('heading', { name: 'Ready to calibrate?' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Explorer' });
  await expect(nav.getByRole('link', { name: 'Calibration guide' })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: 'Parts and tools' }).press('Enter');
  await expect(page.getByText('Hardware revision pending', { exact: true })).toBeVisible();

  const stages = page.getByRole('navigation', { name: 'Build stages' });
  for (const name of ['Prepare the enclosure', 'Mount the electronics', 'Plan the power assembly', 'Fit and identify the probes']) {
    await stages.getByRole('link', { name }).press('Enter');
    await page.reload();
    const stage = page.getByRole('region', { name, exact: true });
    await stage.getByText('Tools and bench notes').press('Enter');
    for (const label of ['Purpose', 'Prerequisites', 'Tools', 'Expected outcome', 'Evidence']) {
      await expect(stage.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(stage.getByRole('table', { name })).toBeVisible();
  }
  await expect(page).toHaveURL('/build/parts/#probes');
});

test('a stage opens its parts list and the printed list retains quantities and evidence', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/build/#probes');
  await page.getByRole('link', { name: 'Fit and identify the probes · Parts and tools' }).press('Enter');
  await expect(page).toHaveURL('/build/parts/#probes');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Parts and tools', level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const table = page.getByRole('table', { name: 'Fit and identify the probes' });
  const circuit = table.getByRole('row').filter({ has: page.getByRole('link', { name: 'pH EZO circuit', exact: true }) });
  const probe = table.getByRole('row').filter({ has: page.getByRole('link', { name: 'pH probe', exact: true }) });
  await expect(circuit.getByRole('cell', { name: '1', exact: true })).toBeVisible();
  await expect(probe.getByRole('cell', { name: 'Pending', exact: true })).toBeVisible();
  await expect(probe).toContainText('Installed model, quantity and fitting assignment pending.');
  await expect(probe).toContainText('Documented example model ENV-40-pH');
  const fittings = table.getByRole('row').filter({ hasText: 'Underside probe fittings' });
  await expect(fittings.getByRole('cell', { name: '4', exact: true })).toBeVisible();
  await expect(fittings.getByRole('link', { name: 'Enclosure base' })).toHaveAttribute('href', '../../components/enclosure-base/');

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('navigation', { name: 'Explorer' })).toBeHidden();
  await expect(page.getByText('Hardware revision pending', { exact: true })).toBeVisible();
  await expect(circuit.getByText('ezo-ph', { exact: true })).toBeVisible();
  await expect(probe.getByRole('cell', { name: 'Pending', exact: true })).toBeVisible();

  await page.emulateMedia({ media: 'screen' });
  await circuit.getByRole('link', { name: 'pH EZO circuit', exact: true }).press('Enter');
  await expect(page).toHaveURL('/components/ezo-ph/');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'pH EZO circuit', level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/build/parts/#probes');
  await expect(circuit.getByRole('link', { name: 'pH EZO circuit', exact: true })).toBeVisible();
});
