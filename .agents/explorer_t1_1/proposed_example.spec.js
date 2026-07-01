const { test, expect } = require('@playwright/test');
const path = require('path');

test.describe('Aether AI Desktop IDE - E2E Test Suite Example', () => {
  test.beforeEach(async ({ page }) => {
    // Inject the Tauri Mock before the app starts loading
    await page.addInitScript({
      path: path.join(__dirname, '../helpers/tauri-mock.js')
    });
    
    // Navigate to the app (Vite dev server)
    await page.goto('/');
  });

  // --- Tier 1: UI Layout & Cyberpunk Theme Tests ---
  
  test('T1.UI.1: Main structure should display Left, Center, and Right panels', async ({ page }) => {
    // Verify the panel layout exists
    const leftPanel = page.locator('#left-panel-explorer');
    const centerPanel = page.locator('#center-panel-editor');
    const rightPanel = page.locator('#right-panel-console');
    
    await expect(leftPanel).toBeVisible();
    await expect(centerPanel).toBeVisible();
    await expect(rightPanel).toBeVisible();
  });

  test('T1.UI.2: Theme colors must match cyberpunk specification', async ({ page }) => {
    const appContainer = page.locator('#app-root');
    
    // Evaluate actual CSS styles computed by browser
    const styles = await appContainer.evaluate((el) => {
      const computed = window.getComputedStyle(el);
      return {
        bg: computed.backgroundColor,
        accent: computed.getPropertyValue('--accent-color').trim() || computed.borderColor
      };
    });
    
    // Assert against spec hex: #060608 (rgb(6, 6, 8)) and #00ffcc (rgb(0, 255, 204))
    expect(styles.bg).toContain('rgb(6, 6, 8)');
    expect(styles.accent).toContain('rgb(0, 255, 204)');
  });

  // --- Tier 1: File Explorer Tests ---

  test('T1.EXP.1: Should read mock filesystem and list directory contents', async ({ page }) => {
    const explorer = page.locator('#left-panel-explorer');
    
    // Check files render based on __MOCK_FS__ init values
    await expect(explorer.locator('text=package.json')).toBeVisible();
    await expect(explorer.locator('text=src')).toBeVisible();
    await expect(explorer.locator('text=README.md')).toBeVisible();
  });

  test('T1.EXP.2: Selecting a file triggers Monaco loading via events', async ({ page }) => {
    // Click on main.js in src folder
    await page.locator('text=src').click(); // Expand folder
    await page.locator('text=main.js').click(); // Select file
    
    // Verify selection styling is applied
    const selectedItem = page.locator('.file-item.selected');
    await expect(selectedItem).toContainText('main.js');
    
    // Monaco editor container should display the file contents
    const editor = page.locator('#center-panel-editor');
    await expect(editor).toContainText('Welcome to Aether AI IDE shell!');
  });

  // --- Tier 1: Aether Stream Console Tests ---

  test('T1.CON.1: Submit prompts and display streamed stdout response', async ({ page }) => {
    const consoleInput = page.locator('#console-input-field');
    const submitBtn = page.locator('#console-submit-btn');
    const consoleOutput = page.locator('#console-output-container');
    
    // Submit prompt
    await consoleInput.fill('Please refactor this config');
    await submitBtn.click();
    
    // Wait for the mock outputs to stream in
    await expect(consoleOutput).toContainText('Processing instructions');
    await expect(consoleOutput).toContainText('AI Response: I have successfully analyzed the cyberpunk configuration.');
  });
  
  // --- Tier 2: Boundary/Corner Cases ---

  test('T2.CON.1: Submitting empty prompts should be blocked by frontend validation', async ({ page }) => {
    const consoleInput = page.locator('#console-input-field');
    const submitBtn = page.locator('#console-submit-btn');
    
    await consoleInput.fill('   '); // whitespace only
    await expect(submitBtn).toBeDisabled(); // Button should be disabled or action ignored
  });

  test('T2.EXP.3: Special characters in file names are handled safely', async ({ page }) => {
    // Inject a special file name into mock FS before actions
    await page.evaluate(() => {
      window.__MOCK_FS__['/workspace/src/test-🎉.json'] = '{"emoji": true}';
      // Force directory re-read/reload trigger
      window.dispatchEvent(new CustomEvent('mock-refresh-explorer'));
    });

    await page.locator('text=src').click();
    const emojiFile = page.locator('text=test-🎉.json');
    await expect(emojiFile).toBeVisible();
    await emojiFile.click();
    
    const editor = page.locator('#center-panel-editor');
    await expect(editor).toContainText('"emoji": true');
  });

  // --- Tier 3: Pairwise Interactions ---

  test('T3.1: Edit file in Monaco, save it, and verify modified fs state on subsequent select', async ({ page }) => {
    // 1. Open package.json
    await page.locator('text=package.json').click();
    
    // 2. Mock editing in Monaco Editor (opaque representation)
    const editorTextarea = page.locator('.monaco-editor textarea');
    await editorTextarea.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('{"modified": true}');
    
    // 3. Trigger Ctrl+S save event
    await page.keyboard.press('Control+S');
    
    // 4. Verify mock fs state directly
    const fsState = await page.evaluate(() => window.__MOCK_FS__['/workspace/package.json']);
    expect(JSON.parse(fsState).modified).toBe(true);
  });
});
