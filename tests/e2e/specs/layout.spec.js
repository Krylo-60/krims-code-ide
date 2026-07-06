import { test, expect } from '../helpers/fixtures.js';
import { KrimsCodeIdePage } from '../helpers/page-object.js';

test.describe('UI Layout & Cyberpunk Theme (F1 Specs)', () => {
  let ide;

  test.beforeEach(async ({ page }) => {
    ide = new KrimsCodeIdePage(page);
    await ide.goto();
  });

  test('F1-TC01: Initial Layout Visibility', async () => {
    await expect(ide.explorerPanel).toBeVisible();
    await expect(ide.editorPanel).toBeVisible();
    await expect(ide.consolePanel).toBeVisible();
  });

  test('F1-TC02: Theme Custom Properties', async () => {
    const bg = await ide.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe('rgb(6, 6, 8)');

    const accent = await ide.page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim());
    expect(accent).toBe('#00ffcc');

    const text = await ide.page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim());
    expect(text).toBe('#ffffff');
  });

  test('F1-TC03: Left Resizer Handle Drag', async () => {
    const boxBefore = await ide.explorerPanel.boundingBox();
    const handleBox = await ide.leftResizer.boundingBox();

    await ide.leftResizer.hover();
    await ide.page.mouse.down();
    await ide.page.mouse.move(handleBox.x + 50, handleBox.y);
    await ide.page.mouse.up();

    const boxAfter = await ide.explorerPanel.boundingBox();
    expect(boxAfter.width).toBeCloseTo(boxBefore.width + 50, 1);
  });

  test('F1-TC04: Toggle Panel Visibility Buttons', async () => {
    await ide.explorerCollapseBtn.click();
    await expect(ide.explorerPanel).toBeHidden();

    await ide.consoleCollapseBtn.click();
    await expect(ide.consolePanel).toBeHidden();

    await ide.explorerCollapseBtn.click();
    await expect(ide.explorerPanel).toBeVisible();
  });

  test('F1-TC05: Monospace Font Selection', async () => {
    const font = await ide.page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(font.toLowerCase()).toContain('monospace');
  });

  test('F1-B-TC01: Extremely Narrow Viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await expect(ide.explorerPanel).toBeVisible();
    await expect(ide.editorPanel).toBeVisible();
    await expect(ide.consolePanel).toBeVisible();
  });

  test('F1-B-TC02: Resizer Extremes', async () => {
    const windowWidth = await ide.page.evaluate(() => window.innerWidth);
    const maxAllowedWidth = windowWidth * 0.4;
    const handleBox = await ide.leftResizer.boundingBox();

    await ide.leftResizer.hover();
    await ide.page.mouse.down();
    await ide.page.mouse.move(maxAllowedWidth + 100, handleBox.y);
    await ide.page.mouse.up();

    const boxAfter = await ide.explorerPanel.boundingBox();
    expect(boxAfter.width).toBeLessThanOrEqual(maxAllowedWidth);
  });

  test('F1-B-TC03: Hide All Panels', async () => {
    await ide.explorerCollapseBtn.click();
    await ide.consoleCollapseBtn.click();

    await expect(ide.explorerPanel).toBeHidden();
    await expect(ide.consolePanel).toBeHidden();

    const containerBox = await ide.appContainer.boundingBox();
    const editorBox = await ide.editorPanel.boundingBox();
    expect(editorBox.width).toBeCloseTo(containerBox.width, 1);
  });

  test('F1-B-TC04: Dynamic System Theme Persistence', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe('rgb(6, 6, 8)');
  });

  test('F1-B-TC05: Fast Resize Stress Test', async () => {
    const handleBox = await ide.leftResizer.boundingBox();

    await ide.leftResizer.hover();
    await ide.page.mouse.down();
    for (let i = 0; i < 5; i++) {
      await ide.page.mouse.move(handleBox.x + 100, handleBox.y);
      await ide.page.mouse.move(handleBox.x - 50, handleBox.y);
    }
    await ide.page.mouse.up();

    await expect(ide.explorerPanel).toBeVisible();
  });
});
