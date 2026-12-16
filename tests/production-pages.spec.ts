import { expect, test } from '@playwright/test';

test.use({ locale: 'pt-BR', javaScriptEnabled: false });

test('production exposes the four published destinations and their component details @cross-browser', async ({ page, request }) => {
  const destinations = ['/', '/?view=assembly', '/components/', '/build/'];
  for (const url of [...destinations, '/components/ezo-ph/', '/components/probe-ph/']) {
    expect((await page.goto(url))?.status()).toBe(200);
    const nav = page.getByRole('navigation', { name: 'Explorador' });
    await expect(nav.getByRole('link')).toHaveText(['Início', 'Explorar', 'Componentes', 'Guia de calibração']);
    expect(await nav.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href')))).toEqual(destinations);
    expect(await page.evaluate(() => Array.from(document.links, link => link.pathname)
      .filter(path => /^\/(about|lessons|build\/parts)(\/|$)/.test(path)))).toEqual([]);
  }
  for (const url of ['/about/', '/lessons/', '/lessons/ph-reading/', '/build/parts/', '/build/parts/?part=ezo-ph']) {
    expect((await request.get(url))?.status(), url).toBe(404);
  }
  const panel = '/sender-panel/index.html';
  const embedded = await request.get(panel, { headers: { 'sec-fetch-dest': 'iframe' }, maxRedirects: 0 });
  expect(embedded.status()).toBe(200);
  const direct = await request.get(panel, { headers: { 'sec-fetch-dest': 'document' }, maxRedirects: 0 });
  expect(direct.status()).toBe(307);
  expect(direct.headers().location).toBe('/build/?step=panel');
  await page.goto('/build/tutorial/enclosure/?step=panel');
  await expect(page).toHaveURL(/\/build\/\?step=panel$/);
  await expect(page.getByRole('heading', { name: 'Está pronto para calibrar?' })).toBeVisible();
});
