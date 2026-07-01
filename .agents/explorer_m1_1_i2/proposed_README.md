# Aether AI Desktop IDE

A desktop IDE wrapper and AI companion for Aether CLI, powered by Tauri, Vite, and Monaco Editor.

## Features

- **File Explorer**: Browse and manage project structures.
- **Monaco Editor**: High-performance editor with syntax highlighting, auto-saving, and error indicators.
- **Aether Stream Console**: Interactive CLI interface to talk to the Aether AI assistant.

## Prerequisites

- Node.js (v18+)
- Rust & Cargo (for Tauri backend)

## Getting Started

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run in Development Mode**:
   ```bash
   npm run dev
   ```

3. **Build the Desktop App**:
   ```bash
   npm run tauri build
   ```

## E2E Testing

End-to-End tests are managed by Playwright.

To run the E2E tests:
```bash
npm run test:e2e
```
