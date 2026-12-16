import { disableWebGL } from './disable-webgl';
import { expect, test } from '@playwright/test';

test.use({ locale: 'pt-BR' });

const labels = ['Início', 'Explorar', 'Componentes', 'Lições', 'Guia de calibração', 'Peças e ferramentas', 'Sobre'];

for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
  test(`the open navbar keeps its Portuguese labels inside the links at ${viewport.width}px @cross-browser`, async ({ page, browserName }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto('/build/parts/');
    const toggle = page.getByRole('button', { name: / navegação$/ });
    await toggle.press('Enter');
    await expect(toggle).toHaveText('W');
    const nav = page.getByRole('navigation', { name: 'Explorador' });
    await expect(nav.getByRole('link')).toHaveText(labels);
    if (viewport.width === 320) {
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await page.getByRole('complementary').screenshot({ path: testInfo.outputPath('expanded-menu.png') });
    }
    const home = nav.getByRole('link', { name: 'Início' });
    const brand = await toggle.boundingBox();
    const firstLink = await home.boundingBox();
    if (!brand || !firstLink) throw new Error('The toggle and first navigation link must be visible');
    expect(firstLink.y).toBeGreaterThanOrEqual(brand.y + brand.height);

    for (const label of labels) {
      const link = nav.getByRole('link', { name: label, exact: true });
      // WebKit may skip links in the platform's default Tab order.
      if (browserName === 'webkit') await link.focus();
      else await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await expect(link).toBeInViewport({ ratio: 0.99 });
      const text = link.getByText(label, { exact: true });
      await expect(text).toBeVisible();
      const fits = await text.evaluate(span => {
        const range = document.createRange();
        range.selectNodeContents(span);
        const anchor = span.closest('a');
        if (!anchor) return false;
        const link = anchor.getBoundingClientRect();
        return Array.from(range.getClientRects()).every(rect =>
          rect.left >= link.left && rect.right <= link.right && rect.top >= link.top && rect.bottom <= link.bottom);
      });
      expect(fits, label).toBe(true);
    }
    expect(await nav.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/about/');
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
}

test('the same expanded navbar follows the learner between the tutorial, references and scenes', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/build/');
  const nav = page.getByRole('navigation', { name: 'Explorador' });
  await page.getByRole('button', { name: 'Expandir navegação' }).click();
  const stops = [
    ['Sobre', '/about/'], ['Lições', '/lessons/'], ['Peças e ferramentas', '/build/parts/'],
    ['Componentes', '/components/'], ['Explorar', '/?view=assembly'], ['Início', '/'], ['Guia de calibração', '/build/'],
  ];
  for (const [label, href] of stops) {
    await nav.getByRole('link', { name: label, exact: true }).press('Enter');
    await page.waitForURL(href, { waitUntil: 'commit' });
    await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link').first()).toHaveAccessibleName('Início');
    await expect(page.getByRole('button', { name: 'Recolher navegação' })).toHaveAttribute('aria-expanded', 'true');
  }
});

test.describe('Brazilian Portuguese preference', () => {
  test.use({ locale: 'pt-BR', viewport: { width: 320, height: 568 } });

  test('detects Portuguese, switches both ways, and retains the choice on reload and navigation', { tag: '@cross-browser' }, async ({ page }) => {
    await page.addInitScript(disableWebGL);
    await page.goto('/');
    const intro = page.locator('.river-intro');
    const toEnglish = page.getByRole('button', { name: 'Mudar para inglês' });
    const toPortuguese = page.getByRole('button', { name: 'Switch to Portuguese' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(intro).toContainText('Abra a unidade de monitoramento da água');
    await expect(intro.getByRole('link', { name: 'Explorar', exact: true })).toBeVisible();
    await expect(toEnglish).toHaveText('EN');
    await page.getByRole('button', { name: 'Expandir navegação' }).click();
    await expect(page.getByRole('navigation', { name: 'Explorador' }).getByRole('link', { name: 'Componentes', exact: true })).toBeVisible();
    await expect(toEnglish).toBeInViewport({ ratio: 1 });
    await toEnglish.press('Enter');
    await expect(toPortuguese).toBeFocused();
    await expect(toPortuguese).toHaveText('PT');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(intro).toContainText('Open the water monitoring unit and explore the instruments inside.');
    await toPortuguese.click();
    await intro.getByRole('link', { name: 'Explorar' }).click();
    await page.getByRole('button', { name: 'Mostrar peças internas' }).click();
    await page.getByRole('link', { name: 'Circuito EZO de pH' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.getByRole('heading', { name: 'O que faz' })).toBeVisible();
    await page.getByRole('link', { name: 'Mostrar na bancada' }).click();
    await expect(page.getByRole('heading', { name: 'Bancada de componentes' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Componente selecionado' })).toContainText('Circuito EZO de pH');
  });
});
