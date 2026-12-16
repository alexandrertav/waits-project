import { expect, test } from '@playwright/test';

test.describe('Portuguese reference content', () => {
  test.use({ javaScriptEnabled: false, locale: 'en-US' });

  test('the saved language covers tutorial instructions, diagrams and bench notes on direct visits', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'waits-language', value: 'pt', url: baseURL }]);
    const legacy = '/build/tutorial/enclosure/?step=panel';
    expect((await page.goto(legacy))?.status()).toBe(200);
    await expect(page).toHaveURL(legacy);
    await expect(page.getByRole('heading', { name: 'Está pronto para calibrar?' })).toBeVisible();
    await page.goto('/build/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page).toHaveTitle('Guia de calibração | WAITS Explorer');
    await expect(page.getByRole('heading', { name: 'Está pronto para calibrar?' })).toBeVisible();
    await page.locator('.cal-manual summary').press('Enter');
    await expect(page.locator('#guide-confirm')).toContainText('Executar calibração');
    await page.goto('/build/parts/#probes');
    const stage = page.getByRole('region', { name: 'Ajustar e identificar as sondas' });
    await stage.getByText('Ferramentas e notas de bancada').press('Enter');
    await expect(stage.getByText('Pré-requisitos', { exact: true })).toBeVisible();
    const probe = stage.getByRole('row').filter({ hasText: 'probe-ph' });
    await expect(probe).toContainText('Pendente');
    await expect(probe).toContainText('Tipo de sonda compatível documentado.');
    await stage.getByRole('link', { name: 'Sonda de pH', exact: true }).press('Enter');
    await expect(page.getByRole('heading', { name: 'Sonda de pH' })).toBeVisible();
    await expect(page.getByText('Amostra de água', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: /Acompanhe uma leitura simulada de pH/ }).press('Enter');
    await expect(page.getByRole('heading', { name: 'Sonda na água' })).toBeVisible();
    await expect(page.locator('#sender')).toContainText('pacote simulado Ph:7.00');
    expect((await page.goto('/unknown-page/'))?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  });
});

test('changing the landing language updates the lesson library and linked pages in both directions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to Portuguese' }).click();
  await page.getByRole('button', { name: 'Expandir navegação' }).click();
  await page.getByRole('link', { name: 'Lições', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lições');
  await page.getByRole('link', { name: 'Como o WAITS recebe energia' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Como o WAITS recebe energia');
  await expect(page.locator('#solar-panel')).toContainText('converte a luz do sol em eletricidade');
  await page.getByRole('link', { name: 'Início', exact: true }).click();
  await page.getByRole('button', { name: 'Mudar para inglês' }).click();
  await page.getByRole('link', { name: 'Lessons', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lessons');
  await expect(page.getByRole('link', { name: 'How WAITS gets power' })).toBeVisible();
});
