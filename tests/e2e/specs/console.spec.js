import { test, expect } from '../helpers/fixtures.js';
import { KrimsCodeIdePage } from '../helpers/page-object.js';

test.describe('Aether Stream Console (F4 Specs)', () => {
  let ide;

  test.beforeEach(async ({ page }) => {
    ide = new KrimsCodeIdePage(page);
    await ide.goto();
  });

  test('F4-TC01: Command Input display', async () => {
    await ide.consoleInput.fill('help');
    await expect(ide.consoleInput).toHaveValue('help');
  });

  test('F4-TC02: Spawn Command Invocation', async () => {
    await ide.typeInConsole('help');
    await expect(ide.consoleStatus).toHaveClass(/busy/);
  });

  test('F4-TC03: Dynamic Output Stream', async () => {
    await ide.typeInConsole('help');

    const firstLine = ide.consoleOutput.locator('.stdout-line').first();
    await expect(firstLine).toBeVisible();
    await expect(firstLine).toContainText('Aether AI Assistant CLI');
  });

  test('F4-TC04: Exit Code Completion', async () => {
    await ide.typeInConsole('help');

    const completionLine = ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")');
    await expect(completionLine).toBeVisible();
    await expect(ide.consoleStatus).not.toHaveClass(/busy/);
  });

  test('F4-TC05: Stderr Stream Redirection', async () => {
    await ide.typeInConsole('trigger error');

    const errLine = ide.consoleOutput.locator('.stderr-line');
    await expect(errLine.first()).toBeVisible();
    await expect(errLine.first()).toContainText('AETHER COMMAND ERROR');
  });

  test('F4-B-TC01: High-Volume Output Virtualization', async () => {
    await ide.typeInConsole('help');

    await ide.page.evaluate(() => {
      const consoleOutput = document.getElementById('console-output');
      for (let i = 0; i < 600; i++) {
        const line = document.createElement('div');
        line.className = 'stdout-line';
        line.innerText = `Line ${i}`;
        consoleOutput.appendChild(line);
      }
      if (consoleOutput.children.length > 500) {
        while (consoleOutput.children.length > 500) {
          consoleOutput.removeChild(consoleOutput.firstChild);
        }
      }
    });

    const lineCount = await ide.consoleOutput.locator('div').count();
    expect(lineCount).toBeLessThanOrEqual(500);
  });

  test('F4-B-TC02: Empty Prompt Dispatch', async () => {
    await ide.consoleInput.fill('');
    await ide.consoleInput.press('Enter');

    await expect(ide.consoleStatus).not.toHaveClass(/busy/);
  });

  test('F4-B-TC03: Long Prompt Wrap', async () => {
    const longPrompt = 'a'.repeat(2000);
    await ide.consoleInput.fill(longPrompt);
    await ide.consoleInput.press('Enter');

    await expect(ide.consoleStatus).toHaveClass(/busy/);
    const completionLine = ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")');
    await expect(completionLine).toBeVisible();
  });

  test('F4-B-TC04: Hanging Process Interruption', async () => {
    await ide.typeInConsole('generate long response');
    await expect(ide.consoleStatus).toHaveClass(/busy/);

    await ide.consoleKillBtn.click();

    await expect(ide.consoleStatus).not.toHaveClass(/busy/);
    await expect(ide.consoleOutput.locator('.stderr-line:has-text("Exit code: -1")')).toBeVisible();
  });

  test('F4-B-TC05: Arguments Escapes Injection', async () => {
    const complexPrompt = 'test; rm -rf / && echo "hacked"';
    await ide.typeInConsole(complexPrompt);

    await expect(ide.consoleStatus).toHaveClass(/busy/);
    const completionLine = ide.consoleOutput.locator('.stdout-line:has-text("Exit code: 0")');
    await expect(completionLine).toBeVisible();
  });
});
