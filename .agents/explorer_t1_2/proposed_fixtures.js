/**
 * proposed_fixtures.js
 * 
 * Custom Playwright test fixture to automatically inject the Tauri IPC mocks
 * into every page load, eliminating boilerplate in spec files.
 */

const { test: base, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Read the mock script content. In a real project setup, this resolves relative to this file.
// For the E2E tests, it loads the 'tauri-mock.js' file in the mocks folder.
const mockScriptPath = path.resolve(__dirname, '../mocks/tauri-mock.js');

const test = base.extend({
  // Override the default page fixture
  page: async ({ page }, use) => {
    try {
      let mockContent = '';
      if (fs.existsSync(mockScriptPath)) {
        mockContent = fs.readFileSync(mockScriptPath, 'utf8');
      } else {
        // Fallback for demonstration/scaffolding phases
        mockContent = `console.log("[Tauri Mock] Inline fallback mock initialized.");`;
      }
      
      // Inject the script before any application code runs
      await page.addInitScript(mockContent);
    } catch (e) {
      console.error('[Playwright Fixture] Failed to load Tauri mock script:', e);
    }

    // Pass the prepared page object to the test
    await use(page);
  },

  // Helper fixture to emit events from the test runner to the frontend
  tauriEmitter: async ({ page }, use) => {
    const emitter = {
      emit: async (event, payload) => {
        await page.evaluate(({ event, payload }) => {
          if (window.mockTauriEmit) {
            window.mockTauriEmit(event, payload);
          } else {
            console.error('[Test Emitter] window.mockTauriEmit is not defined on the page.');
          }
        }, { event, payload });
      },
      // Utility to trigger file selection events
      selectFile: async (filePath) => {
        await page.evaluate((path) => {
          window.mockTauriEmit('file-selected', { filePath: path });
        }, filePath);
      }
    };
    await use(emitter);
  }
});

module.exports = { test, expect };
