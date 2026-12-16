import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const model = (page: Page) => page.getByRole('region', { name: /^3D model/ });
const callout = (page: Page) => page.getByRole('region', { name: 'Selected component' });
const probeNames = ['Red-sleeved probe', 'Short gray probe', 'Black probe', 'Amber probe'];
const workbenchTargets = [
  { name: 'Solar panel', desktop: [393, 222], portrait: [185, 286], landscape: [280, 96] },
  { name: 'Enclosure base', desktop: [650, 220], portrait: [305, 320], landscape: [392, 96] },
  { name: 'Battery', desktop: [900, 272], portrait: [159, 353], landscape: [500, 118] },
  { name: 'Solar charge controller', desktop: [1154, 330], portrait: [286, 382], landscape: [610, 143] },
  { name: 'Tentacle Shield', desktop: [341, 386], portrait: [132, 450], landscape: [258, 167] },
  { name: 'ESP32 sender', desktop: [594, 424], portrait: [258, 469], landscape: [367, 184] },
  { name: 'RTD EZO circuit', desktop: [847, 461], portrait: [105, 529], landscape: [477, 200] },
  { name: 'DO EZO circuit', desktop: [1099, 502], portrait: [231, 550], landscape: [586, 217] },
  { name: 'EC EZO circuit', desktop: [288, 544], portrait: [78, 611], landscape: [235, 236] },
  { name: 'pH EZO circuit', desktop: [540, 584], portrait: [204, 632], landscape: [344, 253] },
];

const viewports = [
  ['desktop', { width: 1440, height: 900 }],
  ['portrait', { width: 390, height: 844 }],
  ['landscape', { width: 844, height: 390 }],
] as const;

for (const [layout, viewport] of viewports) {
  test(`assembly actions reach the model with either rail state in ${layout}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize(viewport);
    await page.goto('/?view=assembly');
    await expect(model(page)).toBeVisible();
    const x = viewport.width / 2;
    const y = viewport.height / 2;
    const frame = async () => {
      const pixels = await page.screenshot({
        clip: { x: x - 65, y: y - 45, width: 130, height: 90 },
        style: '[data-scene-controls] { visibility: hidden !important; }',
      });
      return createHash('sha256').update(pixels).digest('hex');
    };
    const toolbar = page.getByRole('group', { name: 'Model controls' });
    const control = (name: string) => toolbar.getByRole('button', { name, exact: true });
    const reset = control('Reset view');
    const toggle = page.getByRole('button', { name: /navigation$/ });
    const parts = page.getByRole('button', { name: 'Installed parts' });

    for (const expanded of [false, true]) {
      if (expanded) {
        const initialView = await frame();
        await control('Rotate model').click();
        await expect.poll(frame).not.toEqual(initialView);
        const beforeToggle = await frame();
        await toggle.press('Space');
        expect(await frame()).toEqual(beforeToggle);
        await reset.click();
      }
      await expect(toggle).toHaveAttribute('aria-expanded', String(expanded));
      const rail = await page.getByRole('complementary').boundingBox();
      if (!rail) throw new Error('The navigation rail must be visible');
      const railPadding = { x: rail.x + rail.width / 2, y: rail.y + rail.height - 2 };
      expect(await model(page).evaluate((canvas, { x, y }) => document.elementFromPoint(x, y) === canvas, railPadding))
        .toBe(true);
      await control('Open lid').click();
      await expect(page.getByText('Lid open', { exact: true })).toBeVisible();
      await parts.click();
      await page.getByRole('button', { name: 'pH EZO circuit', exact: true }).click({ trial: true });
      await parts.click();
      await control('Close lid').click();
      const closed = await frame();
      await control('View probes').click();
      await expect.poll(frame).not.toEqual(closed);
      await reset.click();
      await expect.poll(frame).toEqual(closed);
      await control('Zoom in').click();
      await expect.poll(frame).not.toEqual(closed);
      await control('Zoom out').click();
      await expect.poll(frame).toEqual(closed);
      await control('Rotate model').click();
      await expect.poll(frame).not.toEqual(closed);
      await reset.click();
      await expect.poll(frame).toEqual(closed);

      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 70, y + 24, { steps: 5 });
      await page.mouse.up();
      await expect.poll(frame).not.toEqual(closed);
      await expect(control('Open lid')).toBeVisible();
      await reset.click();
      await page.mouse.click(x, y);
      await expect(control('Close lid')).toBeVisible();
      await control('Close lid').click();
    }
  });

  test(`all workbench models are targetable in ${layout}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto('/components/');
    await expect(model(page)).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${layout}-workbench-wide.png`) });
    if (layout === 'portrait') {
      await page.getByRole('button', { name: 'Expand navigation' }).click();
      await page.screenshot({ path: testInfo.outputPath('portrait-workbench-expanded.png') });
    }
    for (const target of workbenchTargets) {
      const { name, [layout]: [x, y] } = target;
      await page.mouse.move(x, y);
      await expect(page.locator('[data-hover-label]')).toHaveText(name);
      if (layout === 'desktop' || name === 'pH EZO circuit') {
        await page.mouse.click(x, y);
        await expect(callout(page).getByRole('heading', { name, exact: true })).toBeVisible();
        await expect(callout(page).getByRole('region', { name: `${name} 3D preview`, exact: false })).toBeVisible();
        if (name === 'pH EZO circuit') {
          await page.screenshot({ path: testInfo.outputPath(`${layout}-workbench-selected.png`) });
        }
        await page.getByRole('button', { name: 'Reset view' }).click();
        await expect(callout(page)).toBeHidden();
      }
    }
  });
}

test('the workbench list has all installed EZO circuits and omits the probes', async ({ page }) => {
  await page.goto('/components/?part=underside-probe-1');
  await expect(model(page)).toBeVisible();
  await expect(callout(page)).toBeHidden();
  await page.getByRole('button', { name: 'Workbench parts' }).press('Enter');
  const list = page.locator('#part-buttons');
  await expect(list.getByRole('button')).toHaveCount(workbenchTargets.length);
  for (const { name } of workbenchTargets) {
    const part = list.getByRole('button', { name, exact: true });
    await part.press('Enter');
    await expect(callout(page).getByRole('region', { name: `${name} 3D preview`, exact: false })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(part).toBeFocused();
  }
});

test('View probes makes all four installed probes selectable with the lid closed or open', async ({ page }) => {
  await page.goto('/?view=assembly');
  for (const [open, points] of [
    [false, [[579, 499], [660, 466], [762, 497], [857, 487]]],
    [true, [[606, 490], [671, 463], [754, 488], [831, 480]]],
  ] as const) {
    if (open) await page.getByRole('button', { name: 'Open lid' }).click();
    await page.getByRole('button', { name: 'View probes' }).click();
    for (const [index, [x, y]] of points.entries()) {
      await page.mouse.click(x, y);
      await expect(callout(page).getByRole('heading', { name: probeNames[index] })).toBeVisible();
      await expect(page.getByText(open ? 'Lid open' : 'Lid closed', { exact: true })).toBeVisible();
      await callout(page).getByRole('button', { name: 'Close component callout' }).click();
    }
  }
});

for (const [index, name] of probeNames.entries()) {
  const id = `underside-probe-${index + 1}`;
  test(`${name} details return to its assembly position`, async ({ page }) => {
    await page.goto(`/components/${id}/`);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page.getByText(`Position ${index + 1} from left to right with the handle facing you.`, { exact: false })).toBeVisible();
    await expect(page.getByText('The exact model, sensor type, and circuit connection are unverified.', { exact: false })).toBeVisible();
    await expect(page.getByText('physical probe', { exact: false })).toBeVisible();
    await expect(page.getByText('EZO circuit', { exact: false })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Show on workbench' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Show in assembly' }).click();
    await expect(page).toHaveURL(`/?part=${id}`);
    await expect(callout(page).getByRole('region', { name: `${name} 3D preview`, exact: false })).toBeVisible();
    await expect(callout(page).getByRole('button', { name: 'Locate part' })).toBeHidden();
    await callout(page).getByRole('link', { name: 'View component details' }).click();
    await expect(page).toHaveURL(`/components/${id}/`);
  });
}

test.describe('portrait overview', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the enclosure base leaves space at the right edge', async ({ page }, testInfo) => {
    await page.goto('/components/');
    const screenshot = await model(page).screenshot({ path: testInfo.outputPath('workbench-wide.png') });
    const touchesRightEdge = await page.evaluate(async data => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('A 2D context is required to inspect the screenshot');
      context.drawImage(image, 0, 0);
      const { data: pixels } = context.getImageData(image.width - 8, 0, 8, image.height);
      // The enclosure is the only wide yellow model on the bench.
      let yellowPixels = 0;
      for (let offset = 0; offset < pixels.length; offset += 4) {
        const [red, green, blue] = pixels.subarray(offset, offset + 3);
        if (red > 140 && green > 90 && green > blue * 1.7) yellowPixels++;
      }
      return yellowPixels > 8;
    }, screenshot.toString('base64'));
    expect(touchesRightEdge).toBe(false);
  });

  test('a direct tap selects an installed underside probe', async ({ page }) => {
    await page.goto('/?view=assembly');
    await page.getByRole('button', { name: 'View probes' }).tap();
    await page.touchscreen.tap(216, 446);
    await expect(callout(page).getByRole('region', { name: 'Black probe 3D preview', exact: false })).toBeVisible();
    await expect(page.getByText('Lid closed', { exact: true })).toBeVisible();
  });

  test('the phone parts list can inspect the last workbench model', async ({ page }) => {
    await page.goto('/components/');
    await expect(model(page)).toBeVisible();
    await page.getByRole('button', { name: 'Workbench parts' }).tap();
    await page.getByRole('button', { name: 'pH EZO circuit', exact: true }).tap();
    await expect(callout(page).getByRole('region', { name: 'pH EZO circuit 3D preview', exact: false })).toBeVisible();
  });
});
