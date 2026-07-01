# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: layout.spec.js >> UI Layout & Cyberpunk Theme (F1 Specs) >> F1-TC04: Toggle Panel Visibility Buttons
- Location: tests\e2e\specs\layout.spec.js:42:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('#explorer-collapse')
    - locator resolved to <button id="explorer-collapse" title="Collapse Panel">◀</button>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is not visible
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is not visible
    - retrying click action
      - waiting 100ms
    61 × waiting for element to be visible, enabled and stable
       - element is not visible
     - retrying click action
       - waiting 500ms

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - generic [ref=e3]: Aether AI Desktop IDE
    - generic [ref=e5]: SYSTEM ONLINE
  - generic [ref=e7]:
    - text: 📁 📄 📄
    - textbox "// Select a file from explorer to edit..." [ref=e11]
```

# Test source

```ts
  1   | import { test, expect } from '../helpers/fixtures.js';
  2   | import { AetherIdePage } from '../helpers/page-object.js';
  3   | 
  4   | test.describe('UI Layout & Cyberpunk Theme (F1 Specs)', () => {
  5   |   let ide;
  6   | 
  7   |   test.beforeEach(async ({ page }) => {
  8   |     ide = new AetherIdePage(page);
  9   |     await ide.goto();
  10  |   });
  11  | 
  12  |   test('F1-TC01: Initial Layout Visibility', async () => {
  13  |     await expect(ide.explorerPanel).toBeVisible();
  14  |     await expect(ide.editorPanel).toBeVisible();
  15  |     await expect(ide.consolePanel).toBeVisible();
  16  |   });
  17  | 
  18  |   test('F1-TC02: Theme Custom Properties', async () => {
  19  |     const bg = await ide.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  20  |     expect(bg).toBe('rgb(6, 6, 8)');
  21  | 
  22  |     const accent = await ide.page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim());
  23  |     expect(accent).toBe('#00ffcc');
  24  | 
  25  |     const text = await ide.page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim());
  26  |     expect(text).toBe('#ffffff');
  27  |   });
  28  | 
  29  |   test('F1-TC03: Left Resizer Handle Drag', async () => {
  30  |     const boxBefore = await ide.explorerPanel.boundingBox();
  31  |     const handleBox = await ide.leftResizer.boundingBox();
  32  | 
  33  |     await ide.leftResizer.hover();
  34  |     await ide.page.mouse.down();
  35  |     await ide.page.mouse.move(handleBox.x + 50, handleBox.y);
  36  |     await ide.page.mouse.up();
  37  | 
  38  |     const boxAfter = await ide.explorerPanel.boundingBox();
  39  |     expect(boxAfter.width).toBeCloseTo(boxBefore.width + 50, 1);
  40  |   });
  41  | 
  42  |   test('F1-TC04: Toggle Panel Visibility Buttons', async () => {
  43  |     await ide.explorerCollapseBtn.click();
  44  |     await expect(ide.explorerPanel).toBeHidden();
  45  | 
  46  |     await ide.consoleCollapseBtn.click();
  47  |     await expect(ide.consolePanel).toBeHidden();
  48  | 
> 49  |     await ide.explorerCollapseBtn.click();
      |                                   ^ Error: locator.click: Test timeout of 30000ms exceeded.
  50  |     await expect(ide.explorerPanel).toBeVisible();
  51  |   });
  52  | 
  53  |   test('F1-TC05: Monospace Font Selection', async () => {
  54  |     const font = await ide.page.evaluate(() => getComputedStyle(document.body).fontFamily);
  55  |     expect(font.toLowerCase()).toContain('monospace');
  56  |   });
  57  | 
  58  |   test('F1-B-TC01: Extremely Narrow Viewport', async ({ page }) => {
  59  |     await page.setViewportSize({ width: 320, height: 480 });
  60  |     await expect(ide.explorerPanel).toBeVisible();
  61  |     await expect(ide.editorPanel).toBeVisible();
  62  |     await expect(ide.consolePanel).toBeVisible();
  63  |   });
  64  | 
  65  |   test('F1-B-TC02: Resizer Extremes', async () => {
  66  |     const windowWidth = await ide.page.evaluate(() => window.innerWidth);
  67  |     const maxAllowedWidth = windowWidth * 0.4;
  68  |     const handleBox = await ide.leftResizer.boundingBox();
  69  | 
  70  |     await ide.leftResizer.hover();
  71  |     await ide.page.mouse.down();
  72  |     await ide.page.mouse.move(maxAllowedWidth + 100, handleBox.y);
  73  |     await ide.page.mouse.up();
  74  | 
  75  |     const boxAfter = await ide.explorerPanel.boundingBox();
  76  |     expect(boxAfter.width).toBeLessThanOrEqual(maxAllowedWidth);
  77  |   });
  78  | 
  79  |   test('F1-B-TC03: Hide All Panels', async () => {
  80  |     await ide.explorerCollapseBtn.click();
  81  |     await ide.consoleCollapseBtn.click();
  82  | 
  83  |     await expect(ide.explorerPanel).toBeHidden();
  84  |     await expect(ide.consolePanel).toBeHidden();
  85  | 
  86  |     const containerBox = await ide.appContainer.boundingBox();
  87  |     const editorBox = await ide.editorPanel.boundingBox();
  88  |     expect(editorBox.width).toBeCloseTo(containerBox.width, 1);
  89  |   });
  90  | 
  91  |   test('F1-B-TC04: Dynamic System Theme Persistence', async ({ page }) => {
  92  |     await page.emulateMedia({ colorScheme: 'light' });
  93  |     const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  94  |     expect(bg).toBe('rgb(6, 6, 8)');
  95  |   });
  96  | 
  97  |   test('F1-B-TC05: Fast Resize Stress Test', async () => {
  98  |     const handleBox = await ide.leftResizer.boundingBox();
  99  | 
  100 |     await ide.leftResizer.hover();
  101 |     await ide.page.mouse.down();
  102 |     for (let i = 0; i < 5; i++) {
  103 |       await ide.page.mouse.move(handleBox.x + 100, handleBox.y);
  104 |       await ide.page.mouse.move(handleBox.x - 50, handleBox.y);
  105 |     }
  106 |     await ide.page.mouse.up();
  107 | 
  108 |     await expect(ide.explorerPanel).toBeVisible();
  109 |   });
  110 | });
  111 | 
```