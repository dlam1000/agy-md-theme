---
创建时间: 2026-12-25 04:07:45
创建 AI Agent: Antigravity
最后修改时间: 2026-12-25 15:15:00
最后修改 AI Agent: Antigravity
---

# 自定义 CSS 主题指南

`agy-md-theme` 支持两种方式维护自定义主题：直接在预览界面点击主题按钮后选择「+ 克隆 / + 新建」并实时编辑保存，或直接把 `.css` 文件放进插件数据目录的 `themes/` 子文件夹（在界面底部可以一键复制该目录路径，放入后点击工具栏「刷新」即可识别）。

## 1. 文件命名与限制

- **文件名**：只允许使用 `.css` 后缀，主文件名（slug）需为 1～64 位字母、数字、`-` 或 `_`，且必须以字母或数字开头（例如 `warm-mint.css`）。
- **体积上限**：单个 `.css` 文件不超过 256 KiB（UTF-8）。
- **安全跳过**：软链接或不符合命名规则的文件会被自动忽略。

## 2. 可选头部元信息注释

可以在 `.css` 文件开头 2 KiB 内添加注释，用于控制主题菜单中显示的名称与说明：

```css
/* @name: 暖阳护眼 */
/* @description: 柔和米黄底色与低对比度标题 */
/* @base: auto */
```

- `@name`：菜单展示名（留空时默认使用文件名）。
- `@description`：可选的一句话说明。
- `@base`：可选值 `auto` / `light` / `dark`（默认为 `auto`；在外观模式为「自动」时按该值匹配浅色或深色界面，方便浅色或深色 Typora 主题自动对齐）。

## 3. 样式作用域与隔离原则

界面工具栏、目录栏、主题面板与 CSS 编辑抽屉统一使用 `--ui-*` 变量；Markdown 正文区域使用 `.md-article` 类名及 `--md-*`、`--hl-*` 变量。编写自定义主题时只改 `--md-*`、`--hl-*` 和 `.md-article` 下的规则，就不会误伤工具栏按钮或弹窗配色。

深色模式可通过 `html[data-color-mode="dark"]` 单独覆盖：

```css
:root {
  --md-bg: #fcfaf5;
  --md-fg: #2f2a24;
  --md-h1-fg: #0f766e;
  --md-h1-border: #99f6e4;
}

html[data-color-mode="dark"] {
  --md-bg: #171a1a;
  --md-fg: #e2e8e8;
  --md-h1-fg: #5eead4;
  --md-h1-border: #0f766e;
}
```

## 4. 常用 CSS 变量速查

| 变量名 | 用途 |
| --- | --- |
| `--md-bg` | 正文与页面背景色 |
| `--md-fg` | 正文文字颜色 |
| `--md-heading` | `h4–h6` 等次级标题颜色 |
| `--md-muted` | 弱化辅助文字颜色 |
| `--md-border` | 常规分割线与边框色 |
| `--md-border-strong` | 表格与强调边框色 |
| `--md-h1-fg` / `--md-h1-border` | 一级标题文字色 / 装饰边框色 |
| `--md-h2-fg` / `--md-h2-border` | 二级标题文字色 / 装饰边框色 |
| `--md-h3-fg` | 三级标题文字色 |
| `--md-strong-fg` | 加粗文字颜色 |
| `--md-inline-code-bg` / `--md-inline-code-fg` | 行内代码背景与文字色 |
| `--md-code-bg` / `--md-code-border` | 代码块背景与边框色 |
| `--md-link` | 链接文字颜色 |
| `--md-blockquote-bg` / `--md-blockquote-border` / `--md-blockquote-fg` | 引用块背景、左边框与文字色 |
| `--md-table-head-bg` / `--md-table-head-fg` / `--md-table-stripe` | 表头背景、文字色与隔行底色 |
| `--md-line-height` | 正文行高 |
| `--md-font-sans` / `--md-font-heading` / `--md-font-mono` | 正文、标题与等宽字体族 |
| `--hl-comment` / `--hl-keyword` / `--hl-string` / `--hl-number` / `--hl-title` / `--hl-attr` / `--hl-builtin` | 代码高亮 token 配色 |
| `--hl-deletion-bg` / `--hl-deletion-fg` / `--hl-addition-bg` / `--hl-addition-fg` | diff 增删行配色 |

## 5. 最小可用示例

```css
/* @name: Mint Reader */
/* @description: 清爽薄荷绿阅读主题 */

:root {
  --md-bg: #f7fbfa;
  --md-fg: #1f2937;
  --md-h1-fg: #047857;
  --md-h1-border: #6ee7b7;
  --md-h2-fg: #065f46;
  --md-h2-border: #34d399;
  --md-inline-code-bg: #ecfdf5;
  --md-inline-code-fg: #047857;
  --md-link: #059669;
  --md-blockquote-bg: #ecfdf5;
  --md-blockquote-border: #10b981;
}

.md-article h1 {
  border-bottom: 2px solid var(--md-h1-border);
  padding-bottom: 6px;
}

.md-article h2 {
  border-left: 4px solid var(--md-h2-border);
  padding-left: 10px;
}
```

## 6. 外部导入与 Typora 主题兼容

在主题面板点击「导入」，可通过两种方式导入外部样式：

1. **选择 `.css` 文件（支持多选）**：通过文件选择框一次上传一个或多个 `.css` 文件；若同时选中了互相引用的文件（如 `lapis.css` 与 `lapis-dark.css`），会自动在内存中内联 `@import`，也会回退查找已安装在 `themes/` 目录中的同名依赖文件。
2. **从路径导入**：直接粘贴单个 `.css` 文件路径或主题文件夹路径，插件会自动扫描该目录**顶层**的 `.css` 文件并批量导入（子目录中的辅助字体/样式文件不会被误当作独立主题导入）。

导入及预览时会自动做以下兼容处理：

- **递归内联本地 `@import`**：将同目录或子目录的本地相对 `@import` 合并进主题文件；远程 `http(s)` `@import` 会转为注释，避免沙箱拦截报错。
- **字体回退与元信息推断**：自动跳过沙箱无法加载的本地相对路径 `@font-face` 字体引用，并自动补充 `@name`、`@base`（识别 `light` / `dark` / `auto`）与 `@compat: typora` 注释。
- **作用域安全隔离**：检测到 Typora 风格样式（如 `#write`、`body`、裸标签选择器）时，渲染期会自动将选择器限定在 `#preview-content` / `#main-scroll` 内，保留 `@keyframes` 等规则，避免样式泄漏到工具栏或设置弹窗。
