import { test, expect } from '../helpers/fixtures.js';
import { KrimsCodeIdePage } from '../helpers/page-object.js';

test.describe('Real-World Developer Workflows (Tier 4)', () => {
  let ide;

  test.beforeEach(async ({ page }) => {
    ide = new KrimsCodeIdePage(page);
    await ide.goto();
  });

  test('TC-R01: Standard Code-Run Cycle', async ({ page }) => {
    page.once('dialog', async dialog => {
      await dialog.accept('script.js');
    });
    await ide.newFileBtn.click();

    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    const scriptNode = ide.explorerContent.locator('.node.file-node:has-text("script.js")');
    await expect(scriptNode).toBeVisible();
    await scriptNode.click();

    await ide.textarea.fill('console.log("Aether AI execution");');
    await ide.textarea.press('Control+s');
    await expect(ide.dirtyDot).toBeHidden();

    await ide.typeInConsole('aether-ai --prompt "run script.js"');

    await expect(ide.consoleOutput.locator('.stdout-line:has-text("Running script.js...")')).toBeVisible();
    await expect(ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")')).toBeVisible();
  });

  test('TC-R02: AI Refactoring Loop', async () => {
    await ide.selectFile('/projects/demo/src/components/explorer.js');
    await expect(ide.textarea).toHaveValue('// File explorer component');

    await ide.typeInConsole('add icons to explorer.js');

    await expect(ide.consoleOutput.locator('.stdout-line:has-text("Successfully updated")')).toBeVisible();
    await expect(ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")')).toBeVisible();

    await expect(ide.textarea).toHaveValue(/Icons added/);
  });

  test('TC-R03: Conflict Resolution on Simultaneous Writes', async ({ page }) => {
    await ide.selectFile('/projects/demo/package.json');
    
    await ide.textarea.fill('{\n  "name": "dirty-package"\n}');
    await expect(ide.dirtyDot).toBeVisible();

    page.once('dialog', async dialog => {
      expect(dialog.message()).toContain('File changed on disk');
      await dialog.accept();
    });

    await ide.typeInConsole('npm install');

    await expect(ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")')).toBeVisible();

    await expect(ide.textarea).toHaveValue(/"cyberpunk-ui"/);
    await expect(ide.dirtyDot).toBeHidden();
  });

  test('TC-R04: Custom Workspace Accent Mapping', async ({ page }) => {
    await ide.setVfsFile('/projects/demo/.krims-config.json', JSON.stringify({ accentColor: '#ff0055' }));
    
    await page.reload();
    ide = new KrimsCodeIdePage(page);

    const currentAccent = await page.evaluate(() => 
      getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim()
    );
    expect(currentAccent).toBe('#ff0055');
  });
});
