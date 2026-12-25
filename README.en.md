<div align="center">

<img src="assets/logo.svg" alt="AGY MD Theme" width="72" height="72" />

# AGY MD Theme

**Side-Panel Markdown Theme Plugin for Google Antigravity**

![Version](https://img.shields.io/badge/Version-v1.0.0-3b82f6)
![License](https://img.shields.io/badge/License-MIT-4b5563)
![Antigravity](https://img.shields.io/badge/Antigravity-MCP%20App-1f2937)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-16a34a)
![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-475569)

[简体中文](README.md) | **English**

[Features](#features) | [Preview](#preview) | [Installation & Uninstall](#installation--uninstall) | [Custom Themes](docs/CUSTOM_THEME.md) | [Build Script](scripts/README.md) | [Changelog](CHANGELOG.md)

</div>

## Features

- **Preview Themes**: 5 built-in light/dark themes (`Cobalt`, `Classic`, `Paper`, `Minimal`, `Docs`), plus cloning, live editing, and external `.css` / Typora theme import.
- **Raw Mode Color Schemes**: 14 built-in VS Code palettes (Catppuccin, Rosé Pine, Tokyo Night, Gruvbox, Dracula) with line numbers and lightweight syntax highlighting, applied only in raw mode.
- **Reading & Collaboration**: Preview/raw toggle, live sync, `Ctrl+S` save, selection quote & comment (with local path and line numbers), relative-link navigation, local images, table of contents, and code copy.
- **Typography & Persistence**: Bilingual Chinese/English UI (follows system by default with manual toggle); theme, color mode, font size, and content width persist across restarts.

## Preview

![AGY MD Theme Preview](assets/preview.png)

## Installation & Uninstall

> Requirements: Antigravity Desktop, Node.js `>= 20`.

### Option 1: Ask an Agent to Install (Recommended)

Send the following prompt to Antigravity or another agent with shell access:

> Please install AGY MD Theme (https://github.com/dlam1000/agy-md-theme). Prefer downloading the latest Release zip and extracting it to `~/.gemini/config/plugins/agy-md-theme/` (or clone the repository and run `npm install` and `node scripts/build.mjs` to deploy). When done, remind me to manually restart Antigravity.

### Option 2: Manual Installation

- **Release zip**: Download the latest `agy-md-theme-v*.zip` and extract its inner files to the plugin directory:
  - Windows: `%USERPROFILE%\.gemini\config\plugins\agy-md-theme\`
  - macOS / Linux: `~/.gemini/config/plugins/agy-md-theme/`
- **Build from source**:
  ```bash
  npm install            # On Windows PowerShell, use npm.cmd install
  node scripts/build.mjs # Compiles and deploys to the plugin directory above
  ```

Restart Antigravity and open any `.md` / `.markdown` file to use it.

### Update & Uninstall

- **Update**: Overwrite the plugin directory with a newer zip, or pull the latest source and re-run `node scripts/build.mjs`. Preferences and custom themes are preserved.
- **Uninstall**: Open **Customizations → Plugins** and uninstall **AGY MD Theme** (or delete the plugin directory and restart). To also remove settings and custom themes, delete `~/.gemini/antigravity/plugin_data/agy-md-theme/`.

## Tech Stack

TypeScript, MCP Apps SDK, `marked`, `highlight.js`, and `esbuild`.

## Notes

- **Avoid viewer conflicts**: If another plugin handles `.md` files, disable or uninstall it first.
- **Local path features**: Relative links, local images, and file path copying activate after sending one message in the target workspace.

## Third-Party Components & Licenses

| Palette Source | Purpose | License |
| --- | --- | --- |
| Catppuccin | Raw-mode schemes (Latte / Frappé / Macchiato / Mocha) | MIT |
| Rosé Pine | Raw-mode schemes (Dawn / Main / Moon) | MIT |
| Tokyo Night | Raw-mode schemes (Light / Night / Storm) | MIT |
| Gruvbox | Raw-mode schemes (Light / Dark) | MIT |
| Dracula | Raw-mode schemes (Classic / Soft) | MIT |
