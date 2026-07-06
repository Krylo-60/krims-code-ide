# Krims Code Desktop IDE Shell

This is the desktop IDE shell for Krims Code, implemented as a Tauri 2.0 desktop shell wrapping a Vite + Vanilla JS frontend.

## Workspace Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run in Development Mode**:
   ```bash
   npm run dev
   ```

3. **Build Frontend**:
   ```bash
   npm run build
   ```

4. **Tauri CLI**:
   ```bash
   npm run tauri -- dev
   ```

## E2E Testing

Headless E2E tests are implemented using Playwright.

To run the full E2E test suite:
```bash
npm run test:e2e
```
