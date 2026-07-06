import { expect } from '@playwright/test';

export class KrimsCodeIdePage {
  constructor(page) {
    this.page = page;
    
    // Panels
    this.explorerPanel = page.locator('#explorer-panel');
    this.editorPanel = page.locator('#editor-panel');
    this.consolePanel = page.locator('#console-panel');
    this.appContainer = page.locator('#app-container');

    // Explorer
    this.explorerContent = page.locator('#explorer-content');
    this.newFileBtn = page.locator('#explorer-new-file');
    this.refreshBtn = page.locator('#explorer-refresh');
    this.explorerCollapseBtn = page.locator('#explorer-collapse');

    // Editor
    this.tabHeader = page.locator('#editor-tab-header');
    this.activeTab = page.locator('#editor-tab-header .tab.active');
    this.dirtyDot = page.locator('#editor-tab-header .tab.active .dirty-dot');
    this.textarea = page.locator('#monaco-textarea');
    this.renderer = page.locator('#monaco-renderer');
    this.binaryWarning = page.locator('#binary-warning');
    this.loadErrorOverlay = page.locator('#load-error-overlay');
    this.loadErrorMsg = page.locator('#load-error-msg');
    this.loadErrorRetry = page.locator('#load-error-retry');
    this.writeErrorBanner = page.locator('#write-error-banner');

    // Console
    this.consoleOutput = page.locator('#console-output');
    this.consoleInput = page.locator('#console-input');
    this.consoleClearBtn = page.locator('#console-clear');
    this.consoleKillBtn = page.locator('#console-kill');
    this.consoleAutoClear = page.locator('#console-auto-clear');
    this.consoleStatus = page.locator('#console-status');
    this.consoleCollapseBtn = page.locator('#console-collapse');

    // Modal
    this.unsavedModal = page.locator('#unsaved-modal');
    this.modalSaveBtn = page.locator('#unsaved-save');
    this.modalDiscardBtn = page.locator('#unsaved-discard');
    this.modalCancelBtn = page.locator('#unsaved-cancel');

    // Resizers
    this.leftResizer = page.locator('#left-resizer');
    this.rightResizer = page.locator('#right-resizer');
  }

  async goto() {
    await this.page.goto('/');
  }

  async clickFile(fileName) {
    await this.page.locator(`.node.file-node:has-text("${fileName}")`).click();
  }

  async clickFolder(folderName) {
    await this.page.locator(`.node.folder-node:has-text("${folderName}")`).click();
  }

  async selectFile(filePath) {
    await this.page.evaluate((path) => {
      window.mockTauriEmit('file-selected', { filePath: path });
    }, filePath);
  }

  async typeInConsole(command) {
    await this.consoleInput.fill(command);
    await this.consoleInput.press('Enter');
  }

  async getVfsFile(path) {
    return await this.page.evaluate((p) => {
      return window.__E2E_FS_MOCK__.getFile(p);
    }, path);
  }

  async setVfsFile(path, content) {
    await this.page.evaluate(({ p, c }) => {
      window.__E2E_FS_MOCK__.setFile(p, c);
    }, { p: path, c: content });
  }

  async deleteVfsFile(path) {
    await this.page.evaluate((p) => {
      window.__E2E_FS_MOCK__.deleteFile(p);
    }, path);
  }

  async setVfsDir(path) {
    await this.page.evaluate((p) => {
      window.__E2E_FS_MOCK__.setDirectory(p);
    }, path);
  }
}
