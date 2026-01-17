# Material Notepad

A modern, fast, and beautiful text editor built with Electron, Vue 3, and Monaco Editor.

## Features

### 📝 Core Editing
- **Modern Material Design**: A sleek, dark-themed interface built for focus and aesthetics.
- **Tabbed Workspace**: Manage multiple open files simultaneously using the sidebar sidebar tabs.
- **Syntax Highlighting**: Powered by Monaco Editor (VS Code's engine) with support for JavaScript, TypeScript, HTML, CSS, JSON, and Markdown.

### 💾 Smart Persistence & File Management
- **Persistent Sessions**: Your workspace is saved automatically. Close the app and reopen it to find all your tabs and unsaved changes exactly where you left them.
- **Unsaved Changes Indicators**: Visual cues (●) in the sidebar and toolbar let you know which files have unsaved modifications.
- **Safe Closing**:
  - Click "New" to start a fresh text file (prompts to save if current work is dirty).
  - Individual "Close" buttons (×) for sidebar items with smart confirmation dialogs (Save / Don't Save / Cancel).

### 🛠️ Tools & Utilities
- **Markdown Preview**: Live, horizontal auto-fitting preview for Markdown documents.
- **Diff Tool**: Compare the current file against another text block side-by-side to spot differences.
- **Recent/Open Files Sidebar**: A dedicated "OPEN FILES" panel acts as a persistent vertical tab bar.

## Development

### Setup
```bash
npm install
```

### Dev Server
```bash
npm run electron:dev
```

### Build for Windows
```bash
npm run build:win
```
