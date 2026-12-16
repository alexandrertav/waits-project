import { disableWebGL } from './disable-webgl';
import { expect, test, type Locator, type Page } from '@playwright/test';

const model = (page: Page) => page.getByRole('region', { name: /^3D model/ });
const callout = (page: Page) => page.getByRole('region', { name: 'Selected component' });
const material = (panel: Locator) => panel.locator(':scope > [aria-hidden="true"].waits-glass-surface');

test('keyboard selection reaches the live preview and returns focus on Escape', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.locator('.river-intro').getByRole('link', { name: 'Explore' }).click();
  await expect(page.getByText('Lid closed', { exact: true })).toBeVisible();
  await model(page).press('Enter');
  await expect(page.getByText('Lid open', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Installed parts' }).press('Enter');
  const part = page.getByRole('button', { name: 'pH EZO circuit', exact: true });
  await part.press('Enter');
  const preview = callout(page).getByRole('region', { name: /^pH EZO circuit 3D preview/ });
  await expect(preview).toBeFocused();
  const beforeRotation = await preview.screenshot();
  await page.keyboard.press('ArrowRight');
  expect(await preview.screenshot()).not.toEqual(beforeRotation);
  await page.keyboard.press('Escape');
  await expect(callout(page)).toBeHidden();
  await expect(part).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(preview).toBeFocused();
  const close = callout(page).getByRole('button', { name: 'Close component callout' });
  await page.keyboard.press('Shift+Tab');
  await expect(close).toBeFocused();
  await expect(close).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Space');
  await expect(callout(page)).toBeHidden();
  await expect(part).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(preview).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(callout(page).getByRole('link', { name: 'View component details' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/components/ezo-ph/');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'pH EZO circuit' })).toBeVisible();

  await page.getByRole('link', { name: 'Show in assembly' }).press('Enter');
  await expect(page).toHaveURL('/?part=ezo-ph');
  await page.getByRole('button', { name: 'Installed parts' }).press('Enter');
  await part.press('Enter');
  await expect(preview).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(part).toBeFocused();
});

for (const webgl of [true, false]) {
  test(`revisiting the workbench, detail and assembly ${webgl ? 'releases each 3D view' : 'preserves the illustrated route'}`, async ({ page }) => {
    test.setTimeout(90_000);
    if (!webgl) await page.addInitScript(disableWebGL);
    const selected = callout(page);
    const fallback = page.getByRole('region', { name: '3D view unavailable' });

    // Keep the departing canvas so the browser can confirm that its GPU context was released.
    async function captureCanvasReleaseCheck(region: Locator) {
      const canvas = await region.evaluateHandle(element => {
        if (!(element instanceof HTMLCanvasElement)) throw new Error('Expected a model canvas');
        return element;
      });
      return async () => {
        await expect.poll(() => canvas.evaluate(element =>
          !element.isConnected && element.getContext('webgl2')?.isContextLost())).toBe(true);
        await canvas.dispose();
      };
    }

    await page.goto('/components/?part=ezo-ph');
    for (let visit = 0; visit < 2; visit++) {
      await expect(selected.getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
      const preview = selected.getByRole('region', { name: /^pH EZO circuit 3D preview/ });
      if (!webgl) await expect(fallback).toBeVisible();
      const assertBenchReleased = webgl && await captureCanvasReleaseCheck(model(page));
      const assertPreviewReleased = webgl && await captureCanvasReleaseCheck(preview);
      await selected.getByRole('link', { name: 'View component details' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'pH EZO circuit' })).toBeVisible();
      if (assertBenchReleased && assertPreviewReleased) {
        await assertBenchReleased();
        await assertPreviewReleased();
      }
      const assertDetailReleased = webgl && await captureCanvasReleaseCheck(model(page));
      await page.getByRole('link', { name: 'Show in assembly' }).click();
      await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
      if (assertDetailReleased) await assertDetailReleased();
      const assertAssemblyReleased = webgl && await captureCanvasReleaseCheck(model(page));
      if (webgl) await model(page).press('Enter');
      else await page.getByRole('button', { name: 'Hide interior parts' }).click();
      await expect(page.getByText('Lid closed', { exact: true })).toBeVisible();
      if (webgl) await model(page).press('Enter');
      else await page.getByRole('button', { name: 'Show interior parts' }).click();
      await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
      if (webgl) {
        await page.getByRole('button', { name: 'Installed parts' }).press('Enter');
        await page.getByRole('button', { name: 'pH EZO circuit', exact: true }).press('Enter');
        await selected.getByRole('link', { name: 'View component details' }).click();
      } else {
        await page.getByRole('group', { name: 'Circuit sockets, left to right' })
          .getByRole('link', { name: 'pH EZO circuit' }).click();
      }
      if (assertAssemblyReleased) await assertAssemblyReleased();
      await page.getByRole('link', { name: 'Show on workbench' }).click();
      await expect(selected.getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
    }
  });
}

test('Explore separates dragging, opening, hovering, and inspecting the pH mesh', async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?view=assembly');
  await expect(model(page)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('explore-closed.png') });

  await page.mouse.move(720, 450);
  await page.mouse.down();
  await page.mouse.move(820, 475, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByText('Lid closed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reset view' }).click();
  await page.mouse.click(720, 450);
  await expect(page.getByText('Opening lid…')).toBeVisible();
  await expect(page.getByText('Lid open', { exact: true })).toBeVisible();

  await expect(page.getByRole('button', { name: 'Select pH EZO circuit' })).toHaveCount(0);
  const circuit = { x: 618, y: 546 };
  await page.mouse.move(circuit.x, circuit.y);
  await expect(page.getByText('pH EZO circuit', { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(callout(page)).toBeHidden();
  await expect(page).toHaveURL('/?view=assembly');
  await page.mouse.click(circuit.x, circuit.y);
  const selected = callout(page);
  await expect(selected.getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
  const anchor = selected.locator('[data-callout-leader]');
  await expect(anchor).toBeVisible();
  const anchorBefore = await anchor.boundingBox();
  const preview = selected.getByRole('region', { name: /^pH EZO circuit 3D preview/ });
  const beforeDrag = await preview.screenshot();
  const bounds = await preview.boundingBox();
  if (!bounds) throw new Error('The pH preview must be visible to drag it');
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2 + 36, bounds.y + bounds.height / 2 + 15, { steps: 4 });
  await page.mouse.up();
  expect(await preview.screenshot()).not.toEqual(beforeDrag);
  expect(await anchor.boundingBox()).toEqual(anchorBefore);
  await page.screenshot({ path: testInfo.outputPath('explore-ph.png') });
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(() => anchor.boundingBox()).not.toEqual(anchorBefore);

  const locate = selected.getByRole('button', { name: 'Locate part' });
  for (let turn = 0; turn < 14 && !(await locate.isVisible()); turn++) {
    await model(page).press('ArrowRight');
  }
  await expect(locate).toBeVisible();
  await locate.click();
  await expect(anchor).toBeVisible();
  await page.mouse.move(807, 210);
  await expect(page.locator('[data-hover-label]')).toHaveText('Close lid');
  await page.mouse.click(807, 210);
  await expect(selected).toBeHidden();
  await expect(page.getByText('Lid closed', { exact: true })).toBeVisible();
});

test('the glass pH inspection returns to both selected views on reload', { tag: '@cross-browser' }, async ({ page, browserName }, testInfo) => {
  test.setTimeout(90_000);
  const refraction = browserName === 'chromium' ? /url\(.*glass-filter-/ : /^blur\(/;
  const parts = page.getByRole('region', { name: 'Part selector' });
  const selected = callout(page);
  const expectInspection = async () => {
    await expect(selected).toHaveCount(1);
    await expect(selected.getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
    await expect(material(parts)).toHaveCSS('backdrop-filter', refraction);
    await expect(material(selected)).toHaveCSS('backdrop-filter', refraction);
    const close = selected.getByRole('button', { name: 'Close component callout' });
    await expect(close.locator('[data-glass-tile]')).toHaveCSS('backdrop-filter', 'none');
    await close.hover();
    await expect(close.locator('[data-glass-face]')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
  };

  await page.goto('/');
  await page.locator('.river-intro').getByRole('link', { name: 'Explore' }).click();
  await page.getByRole('button', { name: 'Open lid' }).click();
  await page.mouse.click(618, 546);
  await expectInspection();
  const before = await model(page).boundingBox();
  await page.getByRole('button', { name: 'Expand navigation' }).click();
  expect(await model(page).boundingBox()).toEqual(before);
  await page.getByRole('link', { name: 'Components', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Components', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: 'Collapse navigation' })).toBeVisible();
  await expect(model(page)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('workbench-wide.png') });
  await page.mouse.move(540, 584);
  await expect(page.getByText('pH EZO circuit', { exact: true }).filter({ visible: true })).toBeVisible();
  await page.mouse.click(540, 584);
  await expectInspection();
  await page.screenshot({ path: testInfo.outputPath('workbench-ph.png') });
  await selected.getByRole('link', { name: 'View component details' }).click();
  await expect(page).toHaveURL('/components/ezo-ph/');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'pH EZO circuit' })).toBeVisible();
  const article = page.getByRole('article');
  await expect(material(article)).toHaveCSS('backdrop-filter', refraction);
  await expect(article.getByRole('heading', { name: 'What it does' })).toBeVisible();
  await expect(article.getByRole('heading', { name: 'Placement and evidence' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('ph-details.png') });
  await page.getByRole('link', { name: 'Show on workbench' }).click();
  await expect(page).toHaveURL('/components/?part=ezo-ph');
  await page.reload();
  await expect(callout(page).getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'Show in assembly' }).click();
  await expect(page).toHaveURL('/?part=ezo-ph');
  await page.reload();
  await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
  await expect(callout(page).getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 568, height: 320 },
  { width: 751, height: 320 },
]) {
  test(`expanded navigation keeps controls usable at ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/?part=ezo-ph');
    const lid = page.getByRole('button', { name: 'Close lid' });
    await expect(lid).toBeVisible();
    const bounds = await model(page).boundingBox();
    const toggle = page.getByRole('button', { name: /navigation$/ });
    await toggle.press('Enter');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(await model(page).boundingBox()).toEqual(bounds);

    for (const name of ['Home', 'Explore', 'Components', 'Lessons', 'Calibration guide', 'Parts and tools', 'About']) {
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name, exact: true })).toBeFocused();
    }
    await page.keyboard.press('Tab');
    await expect(lid).toBeFocused();

    const parts = page.getByRole('region', { name: 'Part selector' });
    await parts.getByRole('button', { name: 'Installed parts' }).click();
    await parts.getByRole('button', { name: 'pH EZO circuit', exact: true }).click({ trial: true });
    const selected = callout(page);
    const close = selected.getByRole('button', { name: 'Close component callout' });
    if (viewport.height === 320 && viewport.width === 568) {
      const body = selected.locator('[data-callout-body]');
      await body.hover();
      await page.mouse.wheel(0, 120);
      await expect.poll(() => body.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
      await expect(selected.getByRole('heading', { name: 'pH EZO circuit' })).toBeInViewport();
    }
    await close.click({ trial: true });
    await selected.getByRole('link', { name: 'View component details' }).click({ trial: true });
    await page.getByRole('button', { name: 'Reset view' }).click({ trial: true });
    await lid.click();
    await expect(page.getByRole('button', { name: 'Open lid' })).toBeVisible();

    await toggle.press('Enter');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(await model(page).boundingBox()).toEqual(bounds);
  });
}

test.describe('phone touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('tapping the pH mesh leaves its callout open for separate actions', async ({ page }, testInfo) => {
    await page.goto('/components/');
    await expect(model(page)).toBeVisible();
    const selected = callout(page);
    const close = selected.getByRole('button', { name: 'Close component callout' });
    const details = selected.getByRole('link', { name: 'View component details' });
    const preview = selected.getByRole('region', { name: /^pH EZO circuit 3D preview/ });
    const reset = page.getByRole('button', { name: 'Reset view' });

    for (const [x, y] of [[202, 629], [204, 632], [206, 635]]) {
      await page.touchscreen.tap(x, y);
      await expect(selected.getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
      await expect(selected.locator('[data-callout-leader]')).toBeVisible();
      await expect(preview).toBeVisible();
      await expect(close).toBeVisible();
      await expect(details).toBeVisible();
      await expect(page).toHaveURL('/components/');
      await close.tap();
      await expect(selected).toBeHidden();
      await reset.tap();
    }

    await page.touchscreen.tap(204, 632);
    await page.screenshot({ path: testInfo.outputPath('phone-workbench-ph.png') });
    await details.tap();
    await expect(page).toHaveURL('/components/ezo-ph/');
    await expect(page.getByRole('heading', { level: 1, name: 'pH EZO circuit' })).toBeVisible();
  });

  test('an unrelated click cannot select a part after an interrupted touch', async ({ page }) => {
    await page.goto('/components/');
    const canvas = model(page);
    await canvas.evaluate(element => {
      element.addEventListener('touchend', event => event.preventDefault(), { once: true, passive: false });
    });
    await page.touchscreen.tap(204, 632);
    await expect(callout(page)).toBeHidden();
    await canvas.evaluate(element => {
      if (!(element instanceof HTMLCanvasElement)) throw new Error('Expected a model canvas');
      element.click();
    });
    await expect(callout(page)).toBeHidden();
    await page.touchscreen.tap(204, 632);
    await expect(callout(page).getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
  });

  test('touch users can select a workbench part from the list and open Explore', async ({ page }, testInfo) => {
    await page.goto('/components/');
    await page.getByRole('button', { name: 'Workbench parts' }).tap();
    await page.getByRole('button', { name: 'pH EZO circuit', exact: true }).tap();
    await expect(callout(page).getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
    await page.getByRole('button', { name: 'Expand navigation' }).tap();
    await page.getByRole('link', { name: 'Explore', exact: true }).tap();
    await expect(page.getByRole('link', { name: 'Explore', exact: true })).toHaveAttribute('aria-current', 'page');
    await page.getByRole('button', { name: 'Open lid' }).tap();
    await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close lid' }).tap();
    await page.getByRole('button', { name: 'Collapse navigation' }).tap();
    await expect(page.getByRole('button', { name: 'Open lid' })).toBeVisible();
    const canvas = model(page);
    const beforeDrag = await canvas.screenshot();
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 422 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 265, y: 444 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
    await expect(page.getByText('Lid closed', { exact: true })).toBeVisible();
    expect(await canvas.screenshot()).not.toEqual(beforeDrag);
    await page.getByRole('button', { name: 'Reset view' }).tap();
    await page.touchscreen.tap(195, 422);
    await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
    await page.touchscreen.tap(250, 270);
    await expect(page.getByText('Lid closed', { exact: true })).toBeVisible();
    await page.touchscreen.tap(195, 422);
    await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
    await page.touchscreen.tap(130, 483);
    await expect(callout(page).getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('phone-explore-ph.png') });
  });
});

test('pH information and both return links work when WebGL is disabled', async ({ page }) => {
  await page.addInitScript(disableWebGL);
  await page.goto('/');
  await expect(page.locator('.river-stage')).toHaveCSS('background-image', /desktop\.webp/);
  await page.locator('.river-intro').getByRole('link', { name: 'Explore' }).click();
  const fallback = page.getByRole('region', { name: '3D view unavailable' });
  await expect(material(fallback)).toHaveCSS('backdrop-filter', /url\(.*glass-filter-/);
  await page.getByRole('button', { name: 'Expand navigation' }).click();
  await page.getByRole('button', { name: 'Show interior parts' }).click();
  await page.getByRole('button', { name: 'Installed parts' }).press('Enter');
  const part = page.getByRole('button', { name: 'pH EZO circuit', exact: true });
  await part.press('Enter');
  await expect(callout(page).getByRole('link', { name: 'View component details' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(part).toBeFocused();
  const diagramLink = page.getByRole('group', { name: 'Circuit sockets, left to right' })
    .getByRole('link', { name: 'pH EZO circuit' });
  await diagramLink.click();
  await expect(page.getByRole('heading', { name: 'What it does' })).toBeVisible();
  await page.getByRole('link', { name: 'Show on workbench' }).click();
  await expect(callout(page).getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
  await callout(page).getByRole('link', { name: 'View component details' }).click();
  await page.getByRole('link', { name: 'Show in assembly' }).click();
  await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
  const selected = callout(page);
  await expect(selected.getByRole('heading', { name: 'pH EZO circuit' })).toBeVisible();
  await page.getByRole('button', { name: 'Installed parts' }).click();
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(viewport);
    await diagramLink.click({ trial: true });
    await expect(selected.getByRole('heading', { name: 'pH EZO circuit' })).toBeInViewport();
    await part.click({ trial: true });
    await selected.getByRole('button', { name: 'Close component callout' }).click({ trial: true });
    await selected.getByRole('link', { name: 'View component details' }).click({ trial: true });
  }
});
