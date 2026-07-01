import { test as base, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const mockScriptPath = path.resolve(__dirname, '../mocks/tauri-mock.js');

const test = base.extend({
  // Override page to auto-inject Tauri mock
  page: async ({ page }, use) => {
    try {
      let mockContent = '';
      if (fs.existsSync(mockScriptPath)) {
        mockContent = fs.readFileSync(mockScriptPath, 'utf8');
      } else {
        mockContent = `console.log("[Tauri Mock] Inline fallback mock initialized.");`;
      }
      await page.addInitScript(mockContent);
    } catch (e) {
      console.error('[Playwright Fixture] Failed to load Tauri mock script:', e);
    }
    await use(page);
  },

  // Event emitter helper for tests to talk to frontend
  tauriEmitter: async ({ page }, use) => {
    const emitter = {
      emit: async (event, payload) => {
        await page.evaluate(({ event, payload }) => {
          if (window.mockTauriEmit) {
            window.mockTauriEmit(event, payload);
          } else {
            console.error('[Test Emitter] window.mockTauriEmit is not defined.');
          }
        }, { event, payload });
      },
      selectFile: async (filePath) => {
        await page.evaluate((path) => {
          if (window.mockTauriEmit) {
            window.mockTauriEmit('file-selected', { filePath: path });
          }
        }, filePath);
      }
    };
    await use(emitter);
  }
});

export { test, expect };
