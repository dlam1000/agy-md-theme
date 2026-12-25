<div align="center">

<img src="assets/logo.svg" alt="AGY MD Theme" width="72" height="72" />

# AGY MD Theme

**Google Antigravity 侧栏 Markdown 主题增强插件**

![Version](https://img.shields.io/badge/Version-v1.0.0-3b82f6)
![License](https://img.shields.io/badge/License-MIT-4b5563)
![Antigravity](https://img.shields.io/badge/Antigravity-MCP%20App-1f2937)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-16a34a)
![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-475569)

**简体中文** | [English](README.en.md)

[功能](#功能) | [界面预览](#界面预览) | [安装与卸载](#安装与卸载) | [自定义主题指南](docs/CUSTOM_THEME.md) | [构建脚本](scripts/README.md) | [更新日志](CHANGELOG.md)

</div>

## 功能

- **预览区主题**：内置 5 套浅/深双模式主题（`Cobalt`、`Classic`、`Paper`、`Minimal`、`Docs`），支持克隆、新建、实时编辑及外部 `.css` / Typora 主题导入。
- **源码区配色**：内置 14 套 VS Code 配色（Catppuccin、Rosé Pine、Tokyo Night、Gruvbox、Dracula），带行号与轻量语法高亮，仅作用于源码模式。
- **阅读与协作**：预览/源码切换、实时刷新、`Ctrl+S` 保存、划词引用与评论（含本地路径与行号）、相对链接跳转、本地图片、目录大纲与代码复制。
- **排版与持久化**：支持中英文界面（默认跟随系统，可手动切换），主题、明暗模式、字号与正文宽度自动保存。

## 界面预览

![AGY MD Theme 界面预览](assets/preview.png)

## 安装与卸载

> 环境要求：Antigravity 桌面端、Node.js `>= 20`。

### 方式一：发给 Agent 自动安装（推荐）

将下面这段提示发给 Antigravity 或其他可执行本地命令的 Agent：

> 请帮我安装 AGY MD Theme（https://github.com/dlam1000/agy-md-theme）。优先下载最新 Release 压缩包解压到 `~/.gemini/config/plugins/agy-md-theme/`（或克隆源码执行 `npm install` 与 `node scripts/build.mjs` 部署），安装完成后提醒我手动重启 Antigravity。

### 方式二：手动安装

- **Release 压缩包**：下载最新 `agy-md-theme-v*.zip`，解压其内层文件到插件目录：
  - Windows：`%USERPROFILE%\.gemini\config\plugins\agy-md-theme\`
  - macOS / Linux：`~/.gemini/config/plugins/agy-md-theme/`
- **从源码构建**：
  ```bash
  npm install            # Windows PowerShell 请使用 npm.cmd install
  node scripts/build.mjs # 编译并部署到上述插件目录
  ```

重启 Antigravity 后打开任意 `.md` / `.markdown` 文件即可使用。

### 更新与卸载

- **更新**：用新版压缩包覆盖插件目录，或拉取源码后重跑 `node scripts/build.mjs`；配置与自定义主题会自动保留。
- **卸载**：在 **Customizations → Plugins** 中卸载 **AGY MD Theme**（或删除插件目录并重启）。如需同时清除设置与自定义主题，再删除 `~/.gemini/antigravity/plugin_data/agy-md-theme/`。

## 技术栈

TypeScript、MCP Apps SDK、`marked`、`highlight.js` 与 `esbuild`。

## 注意事项

- **避免入口冲突**：若已启用其他接管 `.md` 的查看器插件，请先停用或卸载。
- **本地路径能力**：相对链接、本地图片与文件路径复制需在目标工作区发一条消息后生效。

## 第三方组件与许可声明

| 配色来源 | 用途 | 开源许可 |
| --- | --- | --- |
| Catppuccin | 源码区配色（Latte / Frappé / Macchiato / Mocha） | MIT |
| Rosé Pine | 源码区配色（Dawn / Main / Moon） | MIT |
| Tokyo Night | 源码区配色（Light / Night / Storm） | MIT |
| Gruvbox | 源码区配色（Light / Dark） | MIT |
| Dracula | 源码区配色（Classic / Soft） | MIT |
