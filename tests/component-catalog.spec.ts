import { expect, test } from '@playwright/test';

import type { PartId } from '../src/catalog/component-catalog';

const details = [
  ['ezo-ph', 'pH EZO circuit', 'Circuito EZO de pH'],
  ['probe-ph', 'pH probe', 'Sonda de pH'],
  ['ezo-ec', 'EC EZO circuit', 'Circuito EZO de condutividade (EC)'],
  ['probe-ec', 'EC probe', 'Sonda de condutividade (EC)'],
  ['ezo-do', 'DO EZO circuit', 'Circuito EZO de oxigênio dissolvido (DO)'],
  ['probe-do', 'DO probe', 'Sonda de oxigênio dissolvido (DO)'],
  ['ezo-rtd', 'RTD EZO circuit', 'Circuito EZO de temperatura (RTD)'],
  ['probe-rtd', 'RTD probe', 'Sonda de temperatura (RTD)'],
  ['ezo-orp', 'ORP EZO circuit', 'Circuito EZO de potencial de oxirredução (ORP)'],
  ['enclosure-base', 'Enclosure base', 'Base da caixa'],
  ['enclosure-lid', 'Enclosure lid', 'Tampa da caixa'],
  ['rear-hinge', 'Rear hinge', 'Dobradiça traseira'],
  ['solar-mounts', 'Solar panel mounts', 'Suportes do painel solar'],
  ['solar-panel', 'Solar panel', 'Painel solar'],
  ['charge-controller', 'Solar charge controller', 'Controlador de carga solar'],
  ['battery', 'Battery', 'Bateria'],
  ['tentacle-shield', 'Tentacle Shield', 'Tentacle Shield'],
  ['esp32-sender', 'ESP32 sender', 'Transmissor ESP32'],
  ['antenna', 'Antenna', 'Antena'],
  ['uart-multiplexing', 'UART multiplexing', 'Multiplexação UART'],
  ['lora-receiver', 'LoRa receiver', 'Receptor LoRa'],
  ['underside-probe-1', 'Red-sleeved probe', 'Sonda com capa vermelha'],
  ['underside-probe-2', 'Short gray probe', 'Sonda cinza curta'],
  ['underside-probe-3', 'Black probe', 'Sonda preta'],
  ['underside-probe-4', 'Amber probe', 'Sonda âmbar'],
] satisfies [PartId, string, string][];

test.use({ javaScriptEnabled: false });

for (const [id, english, portuguese] of details) {
  test(`the saved ${id} link opens its English and Portuguese details`, async ({ page, context, baseURL }) => {
    const url = `/components/${id}/`;
    for (const [language, name] of [['en', english], ['pt', portuguese]]) {
      await test.step(language, async () => {
        await context.addCookies([{ name: 'waits-language', value: language, url: baseURL }]);
        expect((await page.goto(url, { waitUntil: 'domcontentloaded' }))?.status()).toBe(200);
        await expect(page).toHaveURL(url);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
        await expect(page).toHaveTitle(`${name} | WAITS Explorer`);
      });
    }
  });
}

test('reloading model and documentary details preserves their destinations', async ({ page }) => {
  await page.goto('/components/ezo-ph/');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('pH EZO circuit');
  await expect(page.getByRole('link', { name: 'Show in assembly' })).toHaveAttribute('href', '/?part=ezo-ph');
  await expect(page.getByRole('link', { name: 'Show on workbench' })).toHaveAttribute('href', '/components/?part=ezo-ph');

  await page.goto('/components/probe-ph/');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('pH probe');
  await expect(page.getByRole('link', { name: 'pH EZO circuit' })).toHaveAttribute('href', '../ezo-ph/');
  await expect(page.getByRole('link', { name: /Show in assembly|Show on workbench/ })).toHaveCount(0);
});

test('an unknown ID returns a missing detail and leaves both part selectors empty', async ({ page }) => {
  expect((await page.goto('/components/unknown-part/'))?.status()).toBe(404);
  for (const url of ['/?part=unknown-part', '/components/?part=unknown-part']) {
    expect((await page.goto(url))?.status()).toBe(200);
    await expect(page).toHaveURL(url);
    await expect(page.getByRole('status').filter({ hasText: 'No component selected' })).toHaveCount(1);
    await expect(page.getByRole('region', { name: 'Selected component' })).toHaveCount(0);
  }
});

test.describe('Reference build selection', () => {
  test.use({ javaScriptEnabled: true });

  test('the open reference build lists its selectable parts in order', async ({ page }) => {
    await page.goto('/?part=ezo-ph');
    const selector = page.getByRole('region', { name: 'Part selector' });
    await selector.getByRole('button', { name: 'Installed parts' }).press('Enter');
    const choices = selector.getByRole('button').and(page.locator('[aria-pressed]'));
    await expect(choices).toHaveText([
      'pH EZO circuit', 'EC EZO circuit', 'DO EZO circuit', 'RTD EZO circuit',
      'Rear hinge', 'Solar panel mounts', 'Solar panel', 'Solar charge controller',
      'Battery', 'Tentacle Shield', 'ESP32 sender', 'Antenna',
      'Red-sleeved probe', 'Short gray probe', 'Black probe', 'Amber probe',
    ]);
  });
});
