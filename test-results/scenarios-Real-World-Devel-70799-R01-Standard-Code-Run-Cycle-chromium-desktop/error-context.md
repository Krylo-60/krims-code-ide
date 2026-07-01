# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: scenarios.spec.js >> Real-World Developer Workflows (Tier 4) >> TC-R01: Standard Code-Run Cycle
- Location: tests\e2e\specs\scenarios.spec.js:12:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('#explorer-content').locator('.node.folder-node:has-text("demo")')

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - generic [ref=e3]: Aether AI Desktop IDE
    - generic [ref=e5]: SYSTEM ONLINE
  - generic [ref=e7]:
    - generic [ref=e8]:
      - generic [ref=e9]:
        - generic [ref=e10]: FILE EXPLORER
        - generic [ref=e11]:
          - button "◀" [ref=e12] [cursor=pointer]
          - button "+" [active] [ref=e13] [cursor=pointer]
          - button "↻" [ref=e14] [cursor=pointer]
      - generic [ref=e15]:
        - generic [ref=e16] [cursor=pointer]:
          - text: 📁
          - generic [ref=e17]: src
        - generic [ref=e18] [cursor=pointer]:
          - text: 📄
          - generic [ref=e19]: package.json
        - generic [ref=e20] [cursor=pointer]:
          - text: 📄
          - generic [ref=e21]: README.md
        - generic [ref=e22] [cursor=pointer]:
          - text: 📄
          - generic [ref=e23]: script.js
    - textbox "// Select a file from explorer to edit..." [ref=e28]
    - generic [ref=e30]:
      - generic [ref=e31]:
        - generic [ref=e32]: AETHER STREAM CONSOLE
        - generic [ref=e33]:
          - button "▶" [ref=e34] [cursor=pointer]
          - generic [ref=e35]:
            - checkbox "Clear on load" [ref=e36]
            - text: Clear on load
          - button "Clear" [ref=e37] [cursor=pointer]
          - button "Stop" [ref=e38] [cursor=pointer]
      - generic [ref=e41]:
        - generic [ref=e42]: ">"
        - textbox "Ask Aether AI..." [ref=e43]
```

# Test source

```ts
  1  | import { test, expect } from '../helpers/fixtures.js';
  2  | import { AetherIdePage } from '../helpers/page-object.js';
  3  | 
  4  | test.describe('Real-World Developer Workflows (Tier 4)', () => {
  5  |   let ide;
  6  | 
  7  |   test.beforeEach(async ({ page }) => {
  8  |     ide = new AetherIdePage(page);
  9  |     await ide.goto();
  10 |   });
  11 | 
  12 |   test('TC-R01: Standard Code-Run Cycle', async ({ page }) => {
  13 |     page.once('dialog', async dialog => {
  14 |       await dialog.accept('script.js');
  15 |     });
  16 |     await ide.newFileBtn.click();
  17 | 
> 18 |     await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
     |                                                                             ^ Error: locator.click: Test timeout of 30000ms exceeded.
  19 |     const scriptNode = ide.explorerContent.locator('.node.file-node:has-text("script.js")');
  20 |     await expect(scriptNode).toBeVisible();
  21 |     await scriptNode.click();
  22 | 
  23 |     await ide.textarea.fill('console.log("Aether AI execution");');
  24 |     await ide.textarea.press('Control+s');
  25 |     await expect(ide.dirtyDot).toBeHidden();
  26 | 
  27 |     await ide.typeInConsole('aether-ai --prompt "run script.js"');
  28 | 
  29 |     await expect(ide.consoleOutput.locator('.stdout-line:has-text("Running script.js...")')).toBeVisible();
  30 |     await expect(ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")')).toBeVisible();
  31 |   });
  32 | 
  33 |   test('TC-R02: AI Refactoring Loop', async () => {
  34 |     await ide.selectFile('/projects/demo/src/components/explorer.js');
  35 |     await expect(ide.textarea).toHaveValue('// File explorer component');
  36 | 
  37 |     await ide.typeInConsole('add icons to explorer.js');
  38 | 
  39 |     await expect(ide.consoleOutput.locator('.stdout-line:has-text("Successfully updated")')).toBeVisible();
  40 |     await expect(ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")')).toBeVisible();
  41 | 
  42 |     await expect(ide.textarea).toHaveValue(/Icons added/);
  43 |   });
  44 | 
  45 |   test('TC-R03: Conflict Resolution on Simultaneous Writes', async ({ page }) => {
  46 |     await ide.selectFile('/projects/demo/package.json');
  47 |     
  48 |     await ide.textarea.fill('{\n  "name": "dirty-package"\n}');
  49 |     await expect(ide.dirtyDot).toBeVisible();
  50 | 
  51 |     page.once('dialog', async dialog => {
  52 |       expect(dialog.message()).toContain('File changed on disk');
  53 |       await dialog.accept();
  54 |     });
  55 | 
  56 |     await ide.typeInConsole('npm install');
  57 | 
  58 |     await expect(ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")')).toBeVisible();
  59 | 
  60 |     await expect(ide.textarea).toHaveValue(/"cyberpunk-ui"/);
  61 |     await expect(ide.dirtyDot).toBeHidden();
  62 |   });
  63 | 
  64 |   test('TC-R04: Custom Workspace Accent Mapping', async ({ page }) => {
  65 |     await ide.setVfsFile('/projects/demo/.aether-config.json', JSON.stringify({ accentColor: '#ff0055' }));
  66 |     
  67 |     await page.reload();
  68 |     ide = new AetherIdePage(page);
  69 | 
  70 |     const currentAccent = await page.evaluate(() => 
  71 |       getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim()
  72 |     );
  73 |     expect(currentAccent).toBe('#ff0055');
  74 |   });
  75 | });
  76 | 
```