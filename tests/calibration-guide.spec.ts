import { expect, test, type FrameLocator, type Page } from '@playwright/test';
import type { Sensor } from '../app/build/calibration/references';
import { disableWebGL } from './disable-webgl';

test.use({ locale: 'pt-BR' });

function isDeviceEndpoint(url: URL) {
  return /^\/(scan|read|channel|command|status)$/.test(url.pathname);
}

async function selectSensor(phone: FrameLocator, name: Sensor) {
  await phone.getByRole('button', { name: 'Vamos calibrar', exact: true }).click();
  await phone.getByRole('button', { name: new RegExp('^' + name + '.*Canal') }).click();
  await phone.getByRole('button', { name: 'Iniciar calibração' }).click();
}

async function finishPoint(phone: FrameLocator, reading: string, next: string) {
  await phone.getByRole('button', { name: 'Revisar calibração' }).click({ timeout: 24_000 });
  await expect(phone.getByRole('button', { name: 'Executar calibração' })).toBeDisabled();
  await phone.getByRole('checkbox').check();
  await phone.getByRole('button', { name: 'Executar calibração' }).click();
  await expect(phone.getByText('Confirmado pelo sensor', { exact: true })).toBeVisible();
  await expect(phone.getByRole('heading', { name: 'Leitura após o comando' })).toBeVisible();
  await expect(phone.getByRole('paragraph').and(phone.getByText(reading, { exact: true }))).toBeVisible();
  await phone.getByRole('button', { name: next, exact: true }).click();
}

async function startAnotherPractice(page: Page, phone: FrameLocator) {
  await page.getByRole('button', { name: 'Calibrar outro sensor' }).click();
  await phone.getByRole('button', { name: 'Vamos calibrar', exact: true }).click();
  await expect(phone.getByRole('button', { name: /^pH.*Canal/ })).toBeVisible();
}

test('pick up the phone, fit the right jar under the case, return it and calibrate another sensor @cross-browser', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const requests: string[] = [];
  page.on('request', req => { if (isDeviceEndpoint(new URL(req.url()))) requests.push(req.url()); });
  await page.goto('/build/');
  await expect(page.getByRole('heading', { name: 'Está pronto para calibrar?' })).toBeVisible();
  await expect(page.locator('.cal-stage')).toHaveJSProperty('clientHeight', 844);
  const renderMode = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl ? '3d' : 'poster';
  });
  await expect(page.locator('.cal-world')).toHaveAttribute('data-render', renderMode);
  await page.screenshot({ path: testInfo.outputPath('bancada.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Calibrar', exact: true }).click();
  await expect(page.locator('.cal-prompt [data-callout-leader]')).toBeVisible();
  await expect(page.locator('[data-cal-cue]')).toHaveText(/WAITS-ESP32/);
  await page.screenshot({ path: testInfo.outputPath('telefone.png'), animations: 'disabled' });
  await page.getByRole('button', { name: /WAITS-ESP32/ }).click();
  await expect(page.locator('[data-cal-cue]')).toHaveText(/Abrir endereço/);
  await page.getByRole('button', { name: 'Abrir endereço' }).click();
  const phone = page.frameLocator('iframe');
  await selectSensor(phone, 'pH');
  await phone.getByRole('button', { name: 'pH 7.00' }).click();
  await phone.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Pote pH 4.00' }).click();
  await expect(page.locator('.cal-mistake')).toHaveText(/pH 7.00/);
  await expect(page.locator('.cal-target[aria-describedby="cal-pick-error"]')).toHaveText('pH 4.00');
  await page.screenshot({ path: testInfo.outputPath('controles.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Pote pH 10.00' }).click();
  await expect(page.locator('.cal-target[aria-describedby="cal-pick-error"]')).toHaveText('pH 10.00');
  await page.getByRole('button', { name: 'Pote pH 7.00' }).click();
  await expect(page.locator('.cal-mistake')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sensor DO' }).click();
  await expect(page.locator('.cal-target[aria-describedby="cal-pick-error"]')).toHaveText('DO');
  await expect(page.locator('.cal-mistake')).toHaveText(/pH/);
  await page.getByRole('button', { name: 'Sensor pH' }).click();
  await finishPoint(phone, '7 pH', 'Calibrar próximo ponto');
  await page.getByRole('button', { name: 'Guardar pote pH 7.00' }).click();
  await phone.getByRole('button', { name: 'pH 4.00' }).click();
  await phone.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Pote pH 4.00' }).click();
  await page.getByRole('button', { name: 'Sensor pH' }).click();
  await finishPoint(phone, '4 pH', 'Concluir');
  await page.getByRole('button', { name: 'Guardar pote pH 4.00' }).click();
  await page.getByRole('button', { name: 'Calibrar outro sensor' }).click();
  await selectSensor(phone, 'EC');
  await expect(phone.getByRole('button', { name: 'Calibração a seco' })).toBeVisible();
  expect(requests).toEqual([]);
});

for (const [sensor, action, reading, jar] of [
  ['pH', 'pH 10.00', '10 pH', 'pH 10.00'],
  ['EC', 'Calibração a seco', '0 µS/cm'],
  ['EC', 'Ponto baixo 1413', '1413 µS/cm', '1413 µS/cm'],
  ['EC', 'Ponto único 1413', '1413 µS/cm', '1413 µS/cm'],
  ['EC', 'Ponto alto 12880', '12880 µS/cm', '12880 µS/cm'],
  ['DO', 'Calibrar ar ambiente', '8.24 mg/L'],
  ['DO', 'Calibrar zero', '0 mg/L', '0 mg/L O₂'],
] satisfies [Sensor, string, string, string?][]) {
  test(`the simulated panel confirms ${sensor} with ${action} as its first point`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto('/build/tutorial/enclosure/?step=panel');
    await page.getByRole('button', { name: 'Calibrar', exact: true }).click();
    const phone = page.frameLocator('iframe');
    await selectSensor(phone, sensor);
    await phone.getByRole('button', { name: action, exact: true }).click();
    await phone.getByRole('button', { name: 'Continuar', exact: true }).click();
    if (jar) {
      await page.getByRole('button', { name: 'Pote ' + jar, exact: true }).click();
    }
    const probe = page.getByRole('button', { name: 'Sensor ' + sensor });
    await expect(probe).toBeVisible();
    await expect(page.getByRole('button', { name: /^Pote / })).toHaveCount(0);
    await probe.click();
    await finishPoint(phone, reading, 'Concluir');
    if (jar) {
      await expect(page.getByRole('button', { name: 'Calibrar outro sensor' })).toBeHidden();
      await page.getByRole('button', { name: 'Guardar pote ' + jar, exact: true }).click();
    }
    await startAnotherPractice(page, phone);
  });
}

test('reloading during a wrong jar choice starts a fresh calibration practice', async ({ page }) => {
  await page.goto('/build/?step=panel');
  const start = page.getByRole('button', { name: 'Calibrar', exact: true });
  await start.click();
  const phone = page.frameLocator('iframe');
  await selectSensor(phone, 'pH');
  await phone.getByRole('button', { name: 'pH 4.00' }).click();
  await phone.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Pote pH 7.00' }).click();
  const feedback = page.getByText('Você pegou pH 7.00. Escolha o pote com o rótulo pH 4.00.');
  await expect(feedback).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Está pronto para calibrar?' })).toBeVisible();
  await expect(feedback).toBeHidden();
  await start.click();
  await selectSensor(phone, 'DO');
  await expect(phone.getByRole('button', { name: 'Calibrar ar ambiente' })).toBeVisible();
});

test('the practice phone offers the four installed sensors and calibrates temperature entirely on screen @cross-browser', async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const unexpectedRequests: string[] = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin !== baseURL || isDeviceEndpoint(url)) unexpectedRequests.push(url.href);
  });
  await page.goto('/build/?step=panel');
  const card = page.locator('.cal-prompt');
  await expect(card.locator('.waits-glass-surface')).toBeVisible();
  await card.getByRole('button', { name: 'Calibrar', exact: true }).click();
  const phone = page.frameLocator('iframe');
  await expect(phone.getByText('Sensores nesta bancada: pH, EC, DO e RTD.')).toBeVisible();
  await expect(phone.getByRole('button', { name: /Leituras|Modo coleta/ })).toHaveCount(0);
  await page.context().setOffline(true);
  await phone.getByRole('button', { name: 'Vamos calibrar' }).click();
  const sensors = phone.locator('.sensor-interactive-card');
  await expect(sensors).toHaveCount(4);
  await expect(sensors).toHaveText([/^pH/, /^EC/, /^DO/, /^RTD/]);
  await sensors.last().click();
  await phone.getByRole('button', { name: 'Iniciar calibração' }).click();
  await expect(card).toContainText('Informe a temperatura de referência');
  await expect(card).toContainText('No celular');
  await expect(card).toContainText('Sensor RTD');
  await expect(phone.getByText('Limpar calibração', { exact: true }).first()).toBeHidden();
  await phone.getByRole('button', { name: 'Calibrar temperatura', exact: true }).click();
  await expect(phone.getByRole('textbox')).toHaveAttribute('data-cal-cue', '');
  await phone.getByRole('textbox').fill('21,63');
  await expect(phone.locator('[data-cal-cue]')).toHaveText('Continuar');
  await phone.getByRole('button', { name: 'Continuar' }).click();
  await expect(card).toContainText('Acompanhe a leitura');
  await expect(page.locator('[data-pick-kind]')).toHaveCount(0);
  await phone.getByRole('button', { name: 'Revisar calibração' }).click({ timeout: 24_000 });
  await phone.getByRole('checkbox').check();
  await phone.getByRole('button', { name: 'Executar calibração' }).click();
  await expect(phone.getByText('Confirmado pelo sensor')).toBeVisible();
  await expect(phone.getByRole('heading', { name: '21.63 °C', exact: true })).toBeVisible();
  await expect(phone.getByRole('heading', { name: 'Leitura após o comando' })).toBeVisible();
  await expect(phone.getByRole('paragraph').filter({ hasText: /^21\.63 °C$/ })).toBeVisible();
  await expect(phone.getByRole('button', { name: /Leituras|Modo coleta/ })).toHaveCount(0);
  await phone.getByRole('button', { name: 'Concluir', exact: true }).click();
  expect(unexpectedRequests).toEqual([]);
  await page.context().setOffline(false);
  await startAnotherPractice(page, phone);
});

test('the illustrated procedure and physical actions remain reachable without WebGL @cross-browser', async ({ page }) => {
  await page.addInitScript(disableWebGL);
  await page.goto('/build/?step=panel');
  await expect.poll(() => page.locator('.cal-poster').evaluate(img => img instanceof HTMLImageElement && img.naturalWidth)).toBeGreaterThan(0);
  const procedure = page.getByLabel('Ler o procedimento completo');
  await procedure.press('Enter');
  const title = page.getByRole('heading', { name: 'Procedimento de calibração' });
  await expect(title).toBeVisible();
  for (const name of ['Pote de referência encaixado no sensor de pH sob a caixa', 'Leitura estabilizada no celular']) {
    const illustration = page.getByRole('img', { name, exact: true });
    await illustration.scrollIntoViewIfNeeded();
    await expect(illustration).toBeVisible();
    await expect.poll(() => illustration.evaluate(img => img instanceof HTMLImageElement && img.naturalWidth)).toBeGreaterThan(0);
  }
  await procedure.press('Enter');
  await expect(title).toBeHidden();
  await page.getByRole('button', { name: 'Calibrar', exact: true }).click();
  const phone = page.frameLocator('iframe');
  await selectSensor(phone, 'pH');
  await phone.getByRole('button', { name: 'pH 7.00' }).click();
  await phone.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Pote pH 7.00' }).press('Enter');
  await page.getByRole('button', { name: 'Sensor pH' }).press('Enter');
  await expect(phone.getByRole('button', { name: 'Revisar calibração' })).toBeVisible();
});

test('the phone keeps its current instruction when a panel message has the wrong source, origin or shape', async ({ page }) => {
  await page.goto('/build/?step=panel');
  await page.getByRole('button', { name: 'Calibrar', exact: true }).click();
  const phone = page.frameLocator('iframe');
  await phone.getByRole('button', { name: 'Vamos calibrar', exact: true }).click();
  const instruction = page.getByRole('heading', { name: 'Selecione um sensor' });
  await expect(instruction).toBeVisible();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.evaluate(async () => {
    const source = document.querySelector('iframe')?.contentWindow;
    if (!source) throw new Error('Missing sender dashboard');
    const scan = { type: 'sender-screen', phase: 'scan', cue: 'scan', sensor: 'pH', selected: '', temperature: '', prepared: false };
    for (const init of [
      { data: scan, source: window, origin: location.origin },
      { data: scan, source, origin: 'https://example.invalid' },
      ...[
        { ...scan, cue: 'execute' }, { ...scan, sensor: 'unknown' }, { ...scan, selected: 7 },
        { ...scan, prepared: 'false' }, { ...scan, temperature: null },
        { type: 'sender-result-action', exit: 'unexpected' },
      ].map(data => ({ data, source, origin: location.origin })),
    ]) {
      window.dispatchEvent(new MessageEvent('message', init));
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      if (document.getElementById('cal-prompt-title')?.textContent !== 'Selecione um sensor') {
        throw new Error('Unexpected instruction after ' + JSON.stringify(init.data));
      }
    }
  });
  await expect(instruction).toBeVisible();
  expect(errors).toEqual([]);
  await phone.getByRole('button', { name: /^DO.*Canal/ }).click();
  await expect(page.getByRole('heading', { name: 'Abra o sensor escolhido' })).toBeVisible();
});
