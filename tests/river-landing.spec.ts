import { disableWebGL } from './disable-webgl';
import { expect, test, type BrowserContext, type Locator } from '@playwright/test';

const boathouseSite = 'https://www.gnu.com.br/site/';

async function stubBoathouseSite(context: BrowserContext) {
  await context.route(boathouseSite, route => route.fulfill({ contentType: 'text/html', body: 'GNU' }));
}

const refraction = /url\(.*glass-filter-/;
const material = (panel: Locator) => panel.locator(':scope > [aria-hidden="true"]');

test('the GNU facade is a shaped link with a hover and keyboard label', { tag: '@cross-browser' }, async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main').locator('canvas')).toBeVisible({ timeout: 20_000 });
  const link = page.getByRole('link', { name: 'Grêmio Náutico União' });
  const label = page.getByText('Grêmio Náutico União', { exact: true });
  await expect(link).toBeVisible();
  await expect(label).toBeHidden();
  // This point is above the annex, inside the bounding box but outside the roofline.
  await page.mouse.move(1285, 282);
  await expect(label).toBeHidden();
  await page.mouse.move(1360, 303);
  await expect(label).toBeVisible();
  await page.mouse.move(720, 450);
  await expect(label).toBeHidden();
  await page.keyboard.press('Tab');
  await link.focus();
  await expect(label).toBeVisible();
  await stubBoathouseSite(page.context());
  const openedPage = page.context().waitForEvent('page');
  await page.keyboard.press('Enter');
  await expect(await openedPage).toHaveURL(boathouseSite);
  await expect(page).toHaveURL('/');
});

test('the WAITS wordmark loads its display font', { tag: '@cross-browser' }, async ({ page }) => {
  await page.goto('/');
  const faces = await page.locator('.river-type').evaluate(async wordmark => {
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(wordmark);
    const loaded = await document.fonts.load(`${fontWeight} ${fontSize} ${fontFamily}`, wordmark.textContent);
    return loaded.map(face => face.family);
  });
  expect(faces).toContain('Instrument Sans Variable');
});

test('river and model controls share refractive glass and route with the keyboard', async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto('/');
  const intro = page.locator('.river-intro');
  await expect(material(intro)).toHaveCSS('backdrop-filter', refraction, { timeout: 15_000 });
  const toggle = page.getByRole('button', { name: /navigation$/ });
  await expect(toggle).toHaveAccessibleName('Expand navigation');
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('navigation', { name: 'Explorer' }).getByRole('link', { name: 'Explore' })).toBeFocused();
  await page.keyboard.press('Tab');
  const components = page.getByRole('navigation', { name: 'Explorer' }).getByRole('link', { name: 'Components' });
  await expect(components).toBeFocused();
  await expect(components.getByText('Components', { exact: true })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/components/');
  await expect(components).toHaveAttribute('aria-current', 'page');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const toolbar = page.getByRole('group', { name: 'Model controls' });
  await expect(material(toolbar)).toHaveCSS('backdrop-filter', refraction, { timeout: 15_000 });
  const zoom = toolbar.getByRole('button', { name: 'Zoom in' });
  const face = zoom.locator('[data-glass-face]');
  const still = 'matrix(1, 0, 0, 1, 0, 0)';
  await expect(zoom.locator('[data-glass-tile]')).toHaveCSS('backdrop-filter', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await zoom.hover();
  await expect(face).not.toHaveCSS('transform', still);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(face).toHaveCSS('transform', still);
});

test('frosted glass keeps river links and scene controls operable', { tag: '@webkit' }, async ({ page }) => {
  test.setTimeout(45_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  await expect(material(page.locator('.river-intro'))).toHaveCSS('backdrop-filter', /^blur\(/);
  const toggle = page.getByRole('button', { name: /navigation$/ });
  await toggle.press('Space');
  await expect(toggle).toHaveCSS('outline-style', 'solid');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.locator('section').getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveURL('/?view=assembly');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const toolbar = page.getByRole('group', { name: 'Model controls' });
  await expect(material(toolbar)).toHaveCSS('backdrop-filter', /^blur\(/, { timeout: 15_000 });
  const zoom = toolbar.getByRole('button', { name: 'Zoom in' });
  await expect(zoom.locator('[data-glass-tile]')).toHaveCSS('backdrop-filter', 'none');
  await zoom.press('Enter');
  await expect(zoom).toHaveCSS('outline-style', 'solid');
  await toolbar.getByRole('button', { name: 'Open lid' }).click();
  await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
});

test('the river holds still for reduced motion and shows the poster on context loss', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 480, height: 300 });
  await page.goto('/');
  const canvas = page.getByRole('main').locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  const frame = () => canvas.evaluate(element => {
    const sample = document.createElement('canvas');
    sample.width = 80;
    sample.height = 50;
    const context = sample.getContext('2d');
    if (!context || !(element instanceof HTMLCanvasElement)) throw new Error('Expected a river frame to sample');
    context.drawImage(element, 0, 0, sample.width, sample.height);
    return sample.toDataURL();
  });
  const still = await frame();
  expect(await frame()).toEqual(still);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(async () => (await frame()) !== still, { timeout: 30_000 }).toBe(true);

  await canvas.evaluate(element => {
    const extension = element instanceof HTMLCanvasElement && element.getContext('webgl2')?.getExtension('WEBGL_lose_context');
    if (!extension) throw new Error('The river canvas must support simulated context loss');
    extension.loseContext();
  });
  await expect(canvas).toBeHidden();
  await expect(page.locator('.river-stage')).toHaveCSS('background-image', /desktop\.webp/);
  await page.locator('section').getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveURL('/?view=assembly');
});

test('phone fallback switches posters on rotation and opens the assembly', async ({ page }) => {
  await page.addInitScript(disableWebGL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?prototype=B');
  await expect(page.getByRole('navigation', { name: 'Choose prototype' })).toHaveCount(0);
  const stage = page.locator('.river-stage');
  await expect(stage).toHaveCSS('background-image', /portrait\.webp/);
  await expect(stage.locator('canvas')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const link = page.getByRole('link', { name: 'Grêmio Náutico União' });
  await expect(link).toBeVisible();
  expect(await link.evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
  const label = page.getByText('Grêmio Náutico União', { exact: true });
  await page.mouse.move(356, 317);
  await expect(label).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(stage).toHaveCSS('background-image', /desktop\.webp/);
  await expect(label).toBeHidden();
  await page.mouse.move(801, 107);
  await expect(label).toBeVisible();
  await page.locator('section').getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveURL('/?view=assembly');
  await expect(page.getByText('3D view unavailable')).toBeVisible();
  await page.getByRole('button', { name: 'Expand navigation' }).click();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(stage).toHaveCSS('background-image', /desktop\.webp/);
  await expect(link).toBeVisible();
});

test.describe('touch entry from the river', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('tap the facade, explore the station and return home', { tag: '@cross-browser' }, async ({ page, context }) => {
    test.setTimeout(60_000);
    await page.goto('/');
    const canvas = page.getByRole('main').locator('canvas');
    await expect(canvas).toBeVisible({ timeout: 20_000 });
    const facade = page.getByRole('link', { name: 'Grêmio Náutico União' });
    await expect(facade).toHaveAttribute('href', boathouseSite);
    await stubBoathouseSite(context);
    const opened = page.waitForEvent('popup');
    await facade.tap();
    const popup = await opened;
    await expect(popup).toHaveURL(boathouseSite);
    await popup.close();

    const explore = page.locator('section').getByRole('link', { name: 'Explore' });
    await expect(explore).toHaveAttribute('href', '/?view=assembly');
    const departing = await canvas.evaluateHandle(element => {
      if (!(element instanceof HTMLCanvasElement)) throw new Error('Expected the river canvas');
      return element;
    });
    await explore.tap();
    await expect(page).toHaveURL('/?view=assembly');
    await expect.poll(() => departing.evaluate(element =>
      !element.isConnected && element.getContext('webgl2')?.isContextLost())).toBe(true);
    await departing.dispose();
    await expect(page.getByRole('button', { name: 'Open lid' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Expand navigation' }).tap();
    await page.getByRole('link', { name: 'Home', exact: true }).tap();
    await page.waitForURL('/', { waitUntil: 'commit' });
    await expect(canvas).toBeVisible({ timeout: 20_000 });
    await expect(facade).toBeVisible();
  });
});
