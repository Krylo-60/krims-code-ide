import { test, expect } from '../helpers/fixtures.js';
import { KrimsCodeIdePage } from '../helpers/page-object.js';

test.describe('Cross-Feature State Sync (Tier 3)', () => {
  let ide;

  test.beforeEach(async ({ page }) => {
    ide = new KrimsCodeIdePage(page);
    await ide.goto();
  });

  test('TC-X01: Explorer to Editor Loading & Highlight', async () => {
    await ide.selectFile('/projects/demo/src/styles.css');

    await expect(ide.textarea).toHaveValue(/:root/);
    const cssToken = ide.renderer.locator('.token.css');
    await expect(cssToken).toContainText(':root');
  });

  test('TC-X02: Save updates Explorer File Tree', async () => {
    await ide.setVfsFile('/projects/demo/src/added-by-test.js', 'console.log("new file");');
    await ide.refreshBtn.click();

    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();

    const newNode = ide.explorerContent.locator('.node.file-node:has-text("added-by-test.js")');
    await expect(newNode).toBeVisible();
  });

  test('TC-X03: Edit File & Console Integration', async () => {
    await ide.selectFile('/projects/demo/src/main.js');
    await ide.textarea.fill('const neuralKey = "cyber-99";');
    await ide.textarea.press('Control+s');

    const updatedContent = await ide.getVfsFile('/projects/demo/src/main.js');
    expect(updatedContent).toBe('const neuralKey = "cyber-99";');

    await ide.typeInConsole('run src/main.js');
    await expect(ide.consoleStatus).toHaveClass(/busy/);
    await expect(ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")')).toBeVisible();
  });

  test('TC-X04: Global theme variable propagation', async () => {
    await ide.typeInConsole('/theme accent #ff0055');

    const currentAccent = await ide.page.evaluate(() => 
      getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim()
    );
    expect(currentAccent).toBe('#ff0055');
  });

  test('TC-X05: Non-Blocking Concurrent Tasks', async () => {
    await ide.typeInConsole('generate long response');
    await expect(ide.consoleStatus).toHaveClass(/busy/);

    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    
    await ide.selectFile('/projects/demo/README.md');
    await expect(ide.textarea).toHaveValue(/Cyberpunk IDE/);

    await ide.consoleKillBtn.click();
    await expect(ide.consoleOutput.locator('.stderr-line:has-text("Exit code:")')).toBeVisible();
  });

  test('TC-X06: Auto-Clear Terminal Option', async () => {
    await ide.typeInConsole('help');
    await expect(ide.consoleOutput.locator('.stdout-line').first()).toBeVisible();

    await ide.consoleAutoClear.check();

    await ide.selectFile('/projects/demo/README.md');

    await expect(ide.consoleOutput).toBeEmpty();
  });
});
