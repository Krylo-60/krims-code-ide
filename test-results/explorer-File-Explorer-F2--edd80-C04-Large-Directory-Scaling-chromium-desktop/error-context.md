# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: explorer.spec.js >> File Explorer (F2 Specs) >> F2-B-TC04: Large Directory Scaling
- Location: tests\e2e\specs\explorer.spec.js:111:3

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
          - button "+" [ref=e13] [cursor=pointer]
          - button "↻" [active] [ref=e14] [cursor=pointer]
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
    - textbox "// Select a file from explorer to edit..." [ref=e26]
    - generic [ref=e28]:
      - generic [ref=e29]:
        - generic [ref=e30]: AETHER STREAM CONSOLE
        - generic [ref=e31]:
          - button "▶" [ref=e32] [cursor=pointer]
          - generic [ref=e33]:
            - checkbox "Clear on load" [ref=e34]
            - text: Clear on load
          - button "Clear" [ref=e35] [cursor=pointer]
          - button "Stop" [ref=e36] [cursor=pointer]
      - generic [ref=e39]:
        - generic [ref=e40]: ">"
        - textbox "Ask Aether AI..." [ref=e41]
```

# Test source

```ts
  17  |     const demoNode = ide.explorerContent.locator('.node.folder-node:has-text("demo")');
  18  |     await demoNode.click();
  19  |     
  20  |     const mainJsNode = ide.explorerContent.locator('.node.file-node:has-text("main.js")');
  21  |     await expect(mainJsNode).toBeVisible();
  22  | 
  23  |     await demoNode.click();
  24  |     await expect(mainJsNode).toBeHidden();
  25  |   });
  26  | 
  27  |   test('F2-TC03: File Select Trigger', async () => {
  28  |     await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
  29  |     
  30  |     const mainJsNode = ide.explorerContent.locator('.node.file-node:has-text("main.js")');
  31  |     await mainJsNode.click();
  32  |     
  33  |     await expect(mainJsNode).toHaveClass(/selected/);
  34  |   });
  35  | 
  36  |   test('F2-TC04: Directory Navigation', async () => {
  37  |     await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
  38  |     await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
  39  |     await ide.explorerContent.locator('.node.folder-node:has-text("components")').click();
  40  | 
  41  |     const explorerJsNode = ide.explorerContent.locator('.node.file-node:has-text("explorer.js")');
  42  |     await expect(explorerJsNode).toBeVisible();
  43  |   });
  44  | 
  45  |   test('F2-TC05: Create New File Action', async ({ page }) => {
  46  |     page.once('dialog', async dialog => {
  47  |       expect(dialog.message()).toContain('Enter new file name');
  48  |       await dialog.accept('newfile.js');
  49  |     });
  50  | 
  51  |     await ide.newFileBtn.click();
  52  | 
  53  |     const demoNode = ide.explorerContent.locator('.node.folder-node:has-text("demo")');
  54  |     const isExpanded = await demoNode.evaluate(el => el.classList.contains('expanded'));
  55  |     if (!isExpanded) {
  56  |       await demoNode.click();
  57  |     }
  58  |     
  59  |     const newFileNode = ide.explorerContent.locator('.node.file-node:has-text("newfile.js")');
  60  |     await expect(newFileNode).toBeVisible();
  61  | 
  62  |     const content = await ide.getVfsFile('/projects/demo/newfile.js');
  63  |     expect(content).toBe('');
  64  |   });
  65  | 
  66  |   test('F2-B-TC01: Empty Directory Behavior', async () => {
  67  |     await ide.setVfsDir('/projects/demo/src/empty_dir');
  68  |     await ide.refreshBtn.click();
  69  | 
  70  |     await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
  71  |     await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
  72  |     await ide.explorerContent.locator('.node.folder-node:has-text("empty_dir")').click();
  73  | 
  74  |     const placeholder = ide.explorerContent.locator('div:has-text("(empty directory)")');
  75  |     await expect(placeholder).toBeVisible();
  76  |   });
  77  | 
  78  |   test('F2-B-TC02: Unicode Special Characters', async () => {
  79  |     const specialFile = '/projects/demo/src/cräsh_têst!#$.js';
  80  |     await ide.setVfsFile(specialFile, 'console.log("unicode success");');
  81  |     await ide.refreshBtn.click();
  82  | 
  83  |     await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
  84  |     await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
  85  |     
  86  |     const specialNode = ide.explorerContent.locator('.node.file-node:has-text("cräsh_têst!#$.js")');
  87  |     await expect(specialNode).toBeVisible();
  88  |     await specialNode.click();
  89  | 
  90  |     await expect(ide.textarea).toHaveValue('console.log("unicode success");');
  91  |   });
  92  | 
  93  |   test('F2-B-TC03: Deeply Nested Hierarchy', async () => {
  94  |     const deepPath = '/projects/demo/src/components/a/b/c/d/e/f/g/h/i/j/deep.js';
  95  |     await ide.setVfsFile(deepPath, 'console.log("deep");');
  96  |     await ide.refreshBtn.click();
  97  | 
  98  |     await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
  99  |     await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
  100 |     await ide.explorerContent.locator('.node.folder-node:has-text("components")').click();
  101 |     
  102 |     const aFolder = ide.explorerContent.locator('.node.folder-node:has-text("a")');
  103 |     await aFolder.click();
  104 |     const bFolder = ide.explorerContent.locator('.node.folder-node:has-text("b")');
  105 |     await bFolder.click();
  106 | 
  107 |     await ide.selectFile(deepPath);
  108 |     await expect(ide.textarea).toHaveValue('console.log("deep");');
  109 |   });
  110 | 
  111 |   test('F2-B-TC04: Large Directory Scaling', async () => {
  112 |     for (let i = 0; i < 150; i++) {
  113 |       await ide.setVfsFile(`/projects/demo/src/components/file_${i}.js`, `// file ${i}`);
  114 |     }
  115 |     await ide.refreshBtn.click();
  116 | 
> 117 |     await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
      |                                                                             ^ Error: locator.click: Test timeout of 30000ms exceeded.
  118 |     await ide.explorerContent.locator('.node.folder-node:has-text("src")').click();
  119 | 
  120 |     const t0 = Date.now();
  121 |     await ide.explorerContent.locator('.node.folder-node:has-text("components")').click();
  122 |     const duration = Date.now() - t0;
  123 |     
  124 |     expect(duration).toBeLessThan(500);
  125 |     await expect(ide.explorerContent.locator('div:has-text("more items")')).toBeVisible();
  126 |   });
  127 | 
  128 |   test('F2-B-TC05: Missing File Selection Grace', async () => {
  129 |     await ide.explorerContent.locator('.node.folder-node:has-text("demo")').click();
  130 |     
  131 |     const mainJsNode = ide.explorerContent.locator('.node.file-node:has-text("main.js")');
  132 |     await mainJsNode.click();
  133 | 
  134 |     await ide.deleteVfsFile('/projects/demo/src/main.js');
  135 |     await ide.refreshBtn.click();
  136 |     await ide.selectFile('/projects/demo/src/main.js');
  137 | 
  138 |     await expect(ide.loadErrorOverlay).toBeVisible();
  139 |   });
  140 | });
  141 | 
```