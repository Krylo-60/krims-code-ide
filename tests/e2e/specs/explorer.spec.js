import { test, expect } from '../helpers/fixtures.js';
import { KrimsCodeIdePage } from '../helpers/page-object.js';

test.describe('File Explorer (F2 Specs)', () => {
  let ide;

  test.beforeEach(async ({ page }) => {
    ide = new KrimsCodeIdePage(page);
    await ide.goto();
  });

  test('F2-TC01: Render Root Directories', async () => {
    await expect(ide.explorerContent.locator('.node.folder-node')).toContainText('demo');
  });

  test('F2-TC02: Node Expansion/Collapse', async () => {
    const demoNode = ide.explorerContent.locator('.node.folder-node:has-text("demo")');
    await demoNode.click();
    
    const mainJsNode = ide.explorerContent.locator('.node.file-node:has-text("main.js")');
    await expect(mainJsNode).toBeVisible();

    await demoNode.click();
    await expect(mainJsNode).toBeHidden();
  });

  test('F2-TC03: File Select Trigger', async () => {
    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    
    const mainJsNode = ide.explorerContent.locator('.node.file-node:has-text("main.js")');
    await mainJsNode.click();
    
    await expect(mainJsNode).toHaveClass(/selected/);
  });

  test('F2-TC04: Directory Navigation', async () => {
    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("components")').click();

    const explorerJsNode = ide.explorerContent.locator('.node.file-node:has-text("explorer.js")');
    await expect(explorerJsNode).toBeVisible();
  });

  test('F2-TC05: Create New File Action', async ({ page }) => {
    page.once('dialog', async dialog => {
      expect(dialog.message()).toContain('Enter new file name');
      await dialog.accept('newfile.js');
    });

    await ide.newFileBtn.click();

    const demoNode = ide.explorerContent.locator('.node.folder-node:has-text("demo")');
    const isExpanded = await demoNode.evaluate(el => el.classList.contains('expanded'));
    if (!isExpanded) {
      await demoNode.click();
    }
    
    const newFileNode = ide.explorerContent.locator('.node.file-node:has-text("newfile.js")');
    await expect(newFileNode).toBeVisible();

    const content = await ide.getVfsFile('/projects/demo/newfile.js');
    expect(content).toBe('');
  });

  test('F2-B-TC01: Empty Directory Behavior', async () => {
    await ide.setVfsDir('/projects/demo/src/empty_dir');
    await ide.refreshBtn.click();

    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("empty_dir")').click();

    const placeholder = ide.page.getByText('(empty directory)', { exact: true });
    await expect(placeholder).toBeVisible();
  });

  test('F2-B-TC02: Unicode Special Characters', async () => {
    const specialFile = '/projects/demo/src/cräsh_têst!#$.js';
    await ide.setVfsFile(specialFile, 'console.log("unicode success");');
    await ide.refreshBtn.click();

    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
    
    const specialNode = ide.explorerContent.locator('.node.file-node:has-text("cräsh_têst!#$.js")');
    await expect(specialNode).toBeVisible();
    await specialNode.click();

    await expect(ide.textarea).toHaveValue('console.log("unicode success");');
  });

  test('F2-B-TC03: Deeply Nested Hierarchy', async () => {
    const deepPath = '/projects/demo/src/components/a/b/c/d/e/f/g/h/i/j/deep.js';
    await ide.setVfsFile(deepPath, 'console.log("deep");');
    await ide.refreshBtn.click();

    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("components")').click();
    
    const aFolder = ide.explorerContent.locator('.node.folder-node:has-text("a")');
    await aFolder.click();
    const bFolder = ide.explorerContent.locator('.node.folder-node:has-text("b")');
    await bFolder.click();

    await ide.selectFile(deepPath);
    await expect(ide.textarea).toHaveValue('console.log("deep");');
  });

  test('F2-B-TC04: Large Directory Scaling', async () => {
    for (let i = 0; i < 150; i++) {
      await ide.setVfsFile(`/projects/demo/src/components/file_${i}.js`, `// file ${i}`);
    }
    await ide.refreshBtn.click();

    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();

    const t0 = Date.now();
    await ide.explorerContent.locator('.node.folder-node:has-text("components")').click();
    const duration = Date.now() - t0;
    
    expect(duration).toBeLessThan(500);
    const placeholder = ide.page.locator('div').filter({ hasText: /more items/ }).last();
    await expect(placeholder).toBeVisible();
  });

  test('F2-B-TC05: Missing File Selection Grace', async () => {
    await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
    
    const mainJsNode = ide.explorerContent.locator('.node.file-node:has-text("main.js")');
    await mainJsNode.click();

    await ide.deleteVfsFile('/projects/demo/src/main.js');
    await ide.refreshBtn.click();
    await ide.selectFile('/projects/demo/src/main.js');

    await expect(ide.loadErrorOverlay).toBeVisible();
  });
});
