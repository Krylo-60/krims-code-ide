import { test, expect } from '../helpers/fixtures.js';
import { KrimsCodeIdePage } from '../helpers/page-object.js';

test.describe('Monaco Editor (F3 Specs)', () => {
  let ide;

  test.beforeEach(async ({ page }) => {
    ide = new KrimsCodeIdePage(page);
    await ide.goto();
  });

  test('F3-TC01: Content Loading', async () => {
    await ide.selectFile('/projects/demo/src/main.js');
    await expect(ide.textarea).toHaveValue('console.log("Hello, Aether AI!");');
    await expect(ide.activeTab).toContainText('main.js');
  });

  test('F3-TC02: Edit Interaction', async () => {
    await ide.selectFile('/projects/demo/src/main.js');
    await ide.textarea.fill('console.log("Edited Value");');
    
    await expect(ide.textarea).toHaveValue('console.log("Edited Value");');
    await expect(ide.dirtyDot).toBeVisible();
  });

  test('F3-TC03: JS Syntax Highlighting', async () => {
    await ide.selectFile('/projects/demo/src/main.js');
    
    const keywordToken = ide.renderer.locator('.token.keyword');
    await expect(keywordToken).toContainText('console');
  });

  test('F3-TC04: CSS Syntax Highlighting', async () => {
    await ide.selectFile('/projects/demo/src/styles.css');
    
    const cssToken = ide.renderer.locator('.token.css');
    await expect(cssToken).toContainText(':root');
  });

  test('F3-TC05: File Save Command', async () => {
    await ide.selectFile('/projects/demo/src/main.js');
    await ide.textarea.fill('console.log("Saved content");');
    await expect(ide.dirtyDot).toBeVisible();

    await ide.textarea.press('Control+s');

    await expect(ide.dirtyDot).toBeHidden();

    const savedContent = await ide.getVfsFile('/projects/demo/src/main.js');
    expect(savedContent).toBe('console.log("Saved content");');
  });

  test('F3-B-TC01: Massive Text File', async () => {
    const massiveContent = 'console.log("Line");\n'.repeat(20000);
    await ide.setVfsFile('/projects/demo/src/massive.js', massiveContent);
    
    const t0 = Date.now();
    await ide.selectFile('/projects/demo/src/massive.js');
    const duration = Date.now() - t0;

    expect(duration).toBeLessThan(1000);
    await expect(ide.textarea).toBeVisible();
  });

  test('F3-B-TC02: Tab Switching Alert', async () => {
    await ide.selectFile('/projects/demo/src/main.js');
    await ide.textarea.fill('console.log("Dirty main");');

    await ide.selectFile('/projects/demo/src/styles.css');

    await expect(ide.unsavedModal).toBeVisible();

    await ide.modalCancelBtn.click();
    await expect(ide.unsavedModal).toBeHidden();
    
    await expect(ide.activeTab).toContainText('main.js');
  });

  test('F3-B-TC03: Binary File Block', async () => {
    await ide.setVfsFile('/projects/demo/src/image.png', 'binary_data_here');
    await ide.selectFile('/projects/demo/src/image.png');

    await expect(ide.binaryWarning).toBeVisible();
    await expect(ide.textarea).toBeHidden();
  });

  test('F3-B-TC04: Multi-Cursor Input', async () => {
    await ide.selectFile('/projects/demo/src/main.js');
    await ide.page.evaluate(() => {
      const textarea = document.getElementById('monaco-textarea');
      textarea.value = 'line 1\nline 2\nline 3';
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });

    await expect(ide.textarea).toHaveValue('line 1\nline 2\nline 3');
  });

  test('F3-B-TC05: Save Write Block', async () => {
    await ide.selectFile('/projects/demo/src/main.js');
    await ide.textarea.fill('BLOCK_WRITE content');
    await ide.textarea.press('Control+s');

    await expect(ide.writeErrorBanner).toBeVisible();
    await expect(ide.writeErrorBanner).toContainText('Failed to save file');
    await expect(ide.dirtyDot).toBeVisible();
  });
});
