export type BuiltinThemeId =
  | "cobalt"
  | "classic"
  | "paper"
  | "minimal"
  | "docs";

export interface ThemeTokens {
  "--md-bg": string;
  "--md-fg": string;
  "--md-heading": string;
  "--md-muted": string;
  "--md-border": string;
  "--md-border-strong": string;
  "--md-h1-fg": string;
  "--md-h1-border": string;
  "--md-h2-fg": string;
  "--md-h2-border": string;
  "--md-h3-fg": string;
  "--md-strong-fg": string;
  "--md-inline-code-bg": string;
  "--md-inline-code-fg": string;
  "--md-code-bg": string;
  "--md-code-border": string;
  "--md-link": string;
  "--md-blockquote-bg": string;
  "--md-blockquote-border": string;
  "--md-blockquote-fg": string;
  "--md-table-head-bg": string;
  "--md-table-head-fg": string;
  "--md-table-stripe": string;
  "--md-line-height"?: string;
  "--md-font-sans"?: string;
  "--md-font-heading"?: string;
  "--hl-comment": string;
  "--hl-keyword": string;
  "--hl-string": string;
  "--hl-number": string;
  "--hl-title": string;
  "--hl-attr": string;
  "--hl-builtin": string;
  "--hl-deletion-bg": string;
  "--hl-deletion-fg": string;
  "--hl-addition-bg": string;
  "--hl-addition-fg": string;
}

export interface BuiltinThemeDefinition {
  id: BuiltinThemeId;
  name: string;
  summary: string;
  summaryEn: string;
  swatches: {
    light: [string, string, string];
    dark: [string, string, string];
  };
  light: ThemeTokens;
  dark: ThemeTokens;
  extraCss?: (scope: string) => string;
}

const SANS_DEFAULT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", sans-serif';
const SERIF_EDITORIAL =
  'Georgia, "Songti SC", "STSong", "Noto Serif SC", "Microsoft YaHei", serif';

export const BUILTIN_THEMES: BuiltinThemeDefinition[] = [
  {
    id: "cobalt",
    name: "Cobalt",
    summary: "分层高亮标题与琥珀加粗",
    summaryEn: "Layered accent headings & amber bold",
    swatches: {
      light: ["#ffffff", "#1e40af", "#be185d"],
      dark: ["#18181b", "#38bdf8", "#f472b6"],
    },
    light: {
      "--md-bg": "#ffffff",
      "--md-fg": "#24292f",
      "--md-heading": "#111827",
      "--md-muted": "#57606a",
      "--md-border": "#e5e7eb",
      "--md-border-strong": "#d0d7de",
      "--md-h1-fg": "#1e40af",
      "--md-h1-border": "#93c5fd",
      "--md-h2-fg": "#0369a1",
      "--md-h2-border": "#38bdf8",
      "--md-h3-fg": "#0f766e",
      "--md-strong-fg": "#b45309",
      "--md-inline-code-bg": "#fdf2f8",
      "--md-inline-code-fg": "#be185d",
      "--md-code-bg": "#f6f8fa",
      "--md-code-border": "#e5e7eb",
      "--md-link": "#0969da",
      "--md-blockquote-bg": "#f0f9ff",
      "--md-blockquote-border": "#3b82f6",
      "--md-blockquote-fg": "#334155",
      "--md-table-head-bg": "#eff6ff",
      "--md-table-head-fg": "#1e3a8a",
      "--md-table-stripe": "#fafbfc",
      "--md-line-height": "1.75",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SANS_DEFAULT,
      "--hl-comment": "#6e7781",
      "--hl-keyword": "#cf222e",
      "--hl-string": "#0a3069",
      "--hl-number": "#0550ae",
      "--hl-title": "#8250df",
      "--hl-attr": "#116329",
      "--hl-builtin": "#953800",
      "--hl-deletion-bg": "#ffebe9",
      "--hl-deletion-fg": "#82071e",
      "--hl-addition-bg": "#dafbe1",
      "--hl-addition-fg": "#116329",
    },
    dark: {
      "--md-bg": "#18181b",
      "--md-fg": "#e4e4e7",
      "--md-heading": "#f4f4f5",
      "--md-muted": "#a1a1aa",
      "--md-border": "#2e2e34",
      "--md-border-strong": "#3f3f46",
      "--md-h1-fg": "#93c5fd",
      "--md-h1-border": "#2563eb",
      "--md-h2-fg": "#38bdf8",
      "--md-h2-border": "#0284c7",
      "--md-h3-fg": "#2dd4bf",
      "--md-strong-fg": "#fbbf24",
      "--md-inline-code-bg": "rgba(244, 114, 182, 0.14)",
      "--md-inline-code-fg": "#f472b6",
      "--md-code-bg": "#202024",
      "--md-code-border": "#2e2e34",
      "--md-link": "#60a5fa",
      "--md-blockquote-bg": "rgba(59, 130, 246, 0.12)",
      "--md-blockquote-border": "#3b82f6",
      "--md-blockquote-fg": "#cbd5e1",
      "--md-table-head-bg": "#1e293b",
      "--md-table-head-fg": "#93c5fd",
      "--md-table-stripe": "#1c1c20",
      "--md-line-height": "1.75",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SANS_DEFAULT,
      "--hl-comment": "#8b949e",
      "--hl-keyword": "#ff7b72",
      "--hl-string": "#a5d6ff",
      "--hl-number": "#79c0ff",
      "--hl-title": "#d2a8ff",
      "--hl-attr": "#7ee787",
      "--hl-builtin": "#ffa657",
      "--hl-deletion-bg": "rgba(248, 81, 73, 0.16)",
      "--hl-deletion-fg": "#ffdcd7",
      "--hl-addition-bg": "rgba(46, 160, 67, 0.16)",
      "--hl-addition-fg": "#aff5b4",
    },
    extraCss: (scope) => `
${scope} .md-article h1 {
  border-bottom: 2px solid var(--md-h1-border);
  padding-bottom: 6px;
}
${scope} .md-article h2 {
  border-left: 4px solid var(--md-h2-border);
  padding-left: 10px;
  border-bottom: none;
}
`,
  },
  {
    id: "classic",
    name: "Classic",
    summary: "经典清爽通用文档风",
    summaryEn: "Clean general-purpose documentation style",
    swatches: {
      light: ["#ffffff", "#0969da", "#57606a"],
      dark: ["#0d1117", "#58a6ff", "#8b949e"],
    },
    light: {
      "--md-bg": "#ffffff",
      "--md-fg": "#1f2328",
      "--md-heading": "#1f2328",
      "--md-muted": "#59636e",
      "--md-border": "#d1d9e0",
      "--md-border-strong": "#d1d9e0",
      "--md-h1-fg": "#1f2328",
      "--md-h1-border": "#d1d9e0",
      "--md-h2-fg": "#1f2328",
      "--md-h2-border": "#d1d9e0",
      "--md-h3-fg": "#1f2328",
      "--md-strong-fg": "#1f2328",
      "--md-inline-code-bg": "rgba(129, 139, 152, 0.12)",
      "--md-inline-code-fg": "#1f2328",
      "--md-code-bg": "#f6f8fa",
      "--md-code-border": "#d1d9e0",
      "--md-link": "#0969da",
      "--md-blockquote-bg": "transparent",
      "--md-blockquote-border": "#d1d9e0",
      "--md-blockquote-fg": "#59636e",
      "--md-table-head-bg": "#f6f8fa",
      "--md-table-head-fg": "#1f2328",
      "--md-table-stripe": "#f6f8fa",
      "--md-line-height": "1.65",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SANS_DEFAULT,
      "--hl-comment": "#59636e",
      "--hl-keyword": "#cf222e",
      "--hl-string": "#0a3069",
      "--hl-number": "#0550ae",
      "--hl-title": "#8250df",
      "--hl-attr": "#116329",
      "--hl-builtin": "#953800",
      "--hl-deletion-bg": "#ffebe9",
      "--hl-deletion-fg": "#82071e",
      "--hl-addition-bg": "#dafbe1",
      "--hl-addition-fg": "#116329",
    },
    dark: {
      "--md-bg": "#0d1117",
      "--md-fg": "#e6edf3",
      "--md-heading": "#e6edf3",
      "--md-muted": "#9198a1",
      "--md-border": "#30363d",
      "--md-border-strong": "#3d444d",
      "--md-h1-fg": "#e6edf3",
      "--md-h1-border": "#30363d",
      "--md-h2-fg": "#e6edf3",
      "--md-h2-border": "#30363d",
      "--md-h3-fg": "#e6edf3",
      "--md-strong-fg": "#e6edf3",
      "--md-inline-code-bg": "rgba(110, 118, 129, 0.4)",
      "--md-inline-code-fg": "#e6edf3",
      "--md-code-bg": "#161b22",
      "--md-code-border": "#30363d",
      "--md-link": "#58a6ff",
      "--md-blockquote-bg": "transparent",
      "--md-blockquote-border": "#3d444d",
      "--md-blockquote-fg": "#9198a1",
      "--md-table-head-bg": "#161b22",
      "--md-table-head-fg": "#e6edf3",
      "--md-table-stripe": "#151b23",
      "--md-line-height": "1.65",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SANS_DEFAULT,
      "--hl-comment": "#8b949e",
      "--hl-keyword": "#ff7b72",
      "--hl-string": "#a5d6ff",
      "--hl-number": "#79c0ff",
      "--hl-title": "#d2a8ff",
      "--hl-attr": "#7ee787",
      "--hl-builtin": "#ffa657",
      "--hl-deletion-bg": "rgba(248, 81, 73, 0.16)",
      "--hl-deletion-fg": "#ffdcd7",
      "--hl-addition-bg": "rgba(46, 160, 67, 0.16)",
      "--hl-addition-fg": "#aff5b4",
    },
    extraCss: (scope) => `
${scope} .md-article h1,
${scope} .md-article h2 {
  border-bottom: 1px solid var(--md-h1-border);
  padding-bottom: 0.3em;
}
${scope} .md-article blockquote {
  border-radius: 0;
}
`,
  },
  {
    id: "paper",
    name: "Paper",
    summary: "暖纸衬线书卷，适合长文",
    summaryEn: "Warm serif book style for long reading",
    swatches: {
      light: ["#faf6ee", "#9a3412", "#44403c"],
      dark: ["#1c1917", "#f59e0b", "#d6d3d1"],
    },
    light: {
      "--md-bg": "#faf6ee",
      "--md-fg": "#37302a",
      "--md-heading": "#1c1917",
      "--md-muted": "#78716c",
      "--md-border": "#e7dfd1",
      "--md-border-strong": "#d6cab5",
      "--md-h1-fg": "#7c2d12",
      "--md-h1-border": "#e2ccb1",
      "--md-h2-fg": "#292524",
      "--md-h2-border": "#d6cab5",
      "--md-h3-fg": "#44403c",
      "--md-strong-fg": "#1c1917",
      "--md-inline-code-bg": "#efe8d8",
      "--md-inline-code-fg": "#9a3412",
      "--md-code-bg": "#f2ece0",
      "--md-code-border": "#e2d9c8",
      "--md-link": "#b45309",
      "--md-blockquote-bg": "#f3ede2",
      "--md-blockquote-border": "#b45309",
      "--md-blockquote-fg": "#57534e",
      "--md-table-head-bg": "#efe8d8",
      "--md-table-head-fg": "#292524",
      "--md-table-stripe": "#f6f1e6",
      "--md-line-height": "1.82",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SERIF_EDITORIAL,
      "--hl-comment": "#78716c",
      "--hl-keyword": "#9a3412",
      "--hl-string": "#3f6212",
      "--hl-number": "#b45309",
      "--hl-title": "#7e22ce",
      "--hl-attr": "#115e59",
      "--hl-builtin": "#92400e",
      "--hl-deletion-bg": "#fee2e2",
      "--hl-deletion-fg": "#991b1b",
      "--hl-addition-bg": "#ecfccb",
      "--hl-addition-fg": "#3f6212",
    },
    dark: {
      "--md-bg": "#1c1917",
      "--md-fg": "#e7e5e4",
      "--md-heading": "#f5f5f4",
      "--md-muted": "#a8a29e",
      "--md-border": "#332e2a",
      "--md-border-strong": "#44403c",
      "--md-h1-fg": "#fcd34d",
      "--md-h1-border": "#57534e",
      "--md-h2-fg": "#f5f5f4",
      "--md-h2-border": "#44403c",
      "--md-h3-fg": "#e7e5e4",
      "--md-strong-fg": "#fde68a",
      "--md-inline-code-bg": "rgba(245, 158, 11, 0.14)",
      "--md-inline-code-fg": "#fbbf24",
      "--md-code-bg": "#24201d",
      "--md-code-border": "#38322d",
      "--md-link": "#f59e0b",
      "--md-blockquote-bg": "rgba(245, 158, 11, 0.08)",
      "--md-blockquote-border": "#d97706",
      "--md-blockquote-fg": "#d6d3d1",
      "--md-table-head-bg": "#292524",
      "--md-table-head-fg": "#f5f5f4",
      "--md-table-stripe": "#221e1b",
      "--md-line-height": "1.82",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SERIF_EDITORIAL,
      "--hl-comment": "#a8a29e",
      "--hl-keyword": "#fdba74",
      "--hl-string": "#bef264",
      "--hl-number": "#fcd34d",
      "--hl-title": "#d8b4fe",
      "--hl-attr": "#5eead4",
      "--hl-builtin": "#fb923c",
      "--hl-deletion-bg": "rgba(239, 68, 68, 0.18)",
      "--hl-deletion-fg": "#fecaca",
      "--hl-addition-bg": "rgba(132, 204, 22, 0.16)",
      "--hl-addition-fg": "#d9f99d",
    },
    extraCss: (scope) => `
${scope} .md-article h1,
${scope} .md-article h2,
${scope} .md-article h3 {
  font-family: var(--md-font-heading);
  letter-spacing: 0.01em;
}
${scope} .md-article h1 {
  border-bottom: 1px solid var(--md-h1-border);
  padding-bottom: 8px;
}
${scope} .md-article blockquote {
  font-style: italic;
}
`,
  },
  {
    id: "minimal",
    name: "Minimal",
    summary: "克制灰阶留白与现代极简",
    summaryEn: "Restrained grayscale & modern minimalism",
    swatches: {
      light: ["#ffffff", "#eb5757", "#37352f"],
      dark: ["#191919", "#ff7369", "#d4d4d4"],
    },
    light: {
      "--md-bg": "#ffffff",
      "--md-fg": "#37352f",
      "--md-heading": "#2f2d28",
      "--md-muted": "#787774",
      "--md-border": "#e9e9e7",
      "--md-border-strong": "#d3d1cb",
      "--md-h1-fg": "#2f2d28",
      "--md-h1-border": "#e9e9e7",
      "--md-h2-fg": "#2f2d28",
      "--md-h2-border": "#e9e9e7",
      "--md-h3-fg": "#37352f",
      "--md-strong-fg": "#2f2d28",
      "--md-inline-code-bg": "rgba(135, 131, 120, 0.15)",
      "--md-inline-code-fg": "#eb5757",
      "--md-code-bg": "#f7f6f3",
      "--md-code-border": "#eceae4",
      "--md-link": "#5f5e5b",
      "--md-blockquote-bg": "#f7f6f3",
      "--md-blockquote-border": "#37352f",
      "--md-blockquote-fg": "#37352f",
      "--md-table-head-bg": "#f7f6f3",
      "--md-table-head-fg": "#37352f",
      "--md-table-stripe": "#fbfbfa",
      "--md-line-height": "1.72",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SANS_DEFAULT,
      "--hl-comment": "#787774",
      "--hl-keyword": "#c4554d",
      "--hl-string": "#448361",
      "--hl-number": "#337ea9",
      "--hl-title": "#9065b0",
      "--hl-attr": "#cb912f",
      "--hl-builtin": "#d9730d",
      "--hl-deletion-bg": "#fbe4e4",
      "--hl-deletion-fg": "#9f2f2d",
      "--hl-addition-bg": "#ddedea",
      "--hl-addition-fg": "#0f7b6c",
    },
    dark: {
      "--md-bg": "#191919",
      "--md-fg": "#d4d4d4",
      "--md-heading": "#f1f1ef",
      "--md-muted": "#9b9a97",
      "--md-border": "#2f2f2f",
      "--md-border-strong": "#3f3f3f",
      "--md-h1-fg": "#f1f1ef",
      "--md-h1-border": "#2f2f2f",
      "--md-h2-fg": "#f1f1ef",
      "--md-h2-border": "#2f2f2f",
      "--md-h3-fg": "#e5e5e3",
      "--md-strong-fg": "#ffffff",
      "--md-inline-code-bg": "rgba(135, 131, 120, 0.25)",
      "--md-inline-code-fg": "#ff7369",
      "--md-code-bg": "#232323",
      "--md-code-border": "#333333",
      "--md-link": "#b4b4b0",
      "--md-blockquote-bg": "#232323",
      "--md-blockquote-border": "#d4d4d4",
      "--md-blockquote-fg": "#d4d4d4",
      "--md-table-head-bg": "#232323",
      "--md-table-head-fg": "#f1f1ef",
      "--md-table-stripe": "#1e1e1e",
      "--md-line-height": "1.72",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SANS_DEFAULT,
      "--hl-comment": "#8c8b87",
      "--hl-keyword": "#ff7369",
      "--hl-string": "#66b38b",
      "--hl-number": "#68a8d8",
      "--hl-title": "#c099db",
      "--hl-attr": "#e2b254",
      "--hl-builtin": "#f0935b",
      "--hl-deletion-bg": "rgba(255, 115, 105, 0.16)",
      "--hl-deletion-fg": "#ffb4ad",
      "--hl-addition-bg": "rgba(77, 171, 154, 0.16)",
      "--hl-addition-fg": "#9fe3d4",
    },
    extraCss: (scope) => `
${scope} .md-article a {
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--md-border-strong);
}
${scope} .md-article blockquote {
  border-left-width: 3px;
  border-radius: 0 4px 4px 0;
}
`,
  },
  {
    id: "docs",
    name: "Docs",
    summary: "技术手册蓝靛风，高对比代码",
    summaryEn: "Indigo technical manual, high-contrast code",
    swatches: {
      light: ["#ffffff", "#4f46e5", "#0f172a"],
      dark: ["#0f172a", "#818cf8", "#e2e8f0"],
    },
    light: {
      "--md-bg": "#ffffff",
      "--md-fg": "#334155",
      "--md-heading": "#0f172a",
      "--md-muted": "#64748b",
      "--md-border": "#e2e8f0",
      "--md-border-strong": "#cbd5e1",
      "--md-h1-fg": "#0f172a",
      "--md-h1-border": "#4f46e5",
      "--md-h2-fg": "#1e293b",
      "--md-h2-border": "#c7d2fe",
      "--md-h3-fg": "#3730a3",
      "--md-strong-fg": "#0f172a",
      "--md-inline-code-bg": "#eef2ff",
      "--md-inline-code-fg": "#4338ca",
      "--md-code-bg": "#f8fafc",
      "--md-code-border": "#e2e8f0",
      "--md-link": "#4f46e5",
      "--md-blockquote-bg": "#f8fafc",
      "--md-blockquote-border": "#6366f1",
      "--md-blockquote-fg": "#475569",
      "--md-table-head-bg": "#f1f5f9",
      "--md-table-head-fg": "#0f172a",
      "--md-table-stripe": "#f8fafc",
      "--md-line-height": "1.7",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SANS_DEFAULT,
      "--hl-comment": "#64748b",
      "--hl-keyword": "#7c3aed",
      "--hl-string": "#059669",
      "--hl-number": "#d97706",
      "--hl-title": "#2563eb",
      "--hl-attr": "#0284c7",
      "--hl-builtin": "#db2777",
      "--hl-deletion-bg": "#fee2e2",
      "--hl-deletion-fg": "#991b1b",
      "--hl-addition-bg": "#dcfce7",
      "--hl-addition-fg": "#166534",
    },
    dark: {
      "--md-bg": "#0f172a",
      "--md-fg": "#cbd5e1",
      "--md-heading": "#f8fafc",
      "--md-muted": "#94a3b8",
      "--md-border": "#1e293b",
      "--md-border-strong": "#334155",
      "--md-h1-fg": "#f8fafc",
      "--md-h1-border": "#6366f1",
      "--md-h2-fg": "#e2e8f0",
      "--md-h2-border": "#334155",
      "--md-h3-fg": "#a5b4fc",
      "--md-strong-fg": "#f8fafc",
      "--md-inline-code-bg": "rgba(99, 102, 241, 0.2)",
      "--md-inline-code-fg": "#c7d2fe",
      "--md-code-bg": "#111c33",
      "--md-code-border": "#1e293b",
      "--md-link": "#818cf8",
      "--md-blockquote-bg": "rgba(99, 102, 241, 0.1)",
      "--md-blockquote-border": "#818cf8",
      "--md-blockquote-fg": "#cbd5e1",
      "--md-table-head-bg": "#1e293b",
      "--md-table-head-fg": "#f8fafc",
      "--md-table-stripe": "#141f36",
      "--md-line-height": "1.7",
      "--md-font-sans": SANS_DEFAULT,
      "--md-font-heading": SANS_DEFAULT,
      "--hl-comment": "#94a3b8",
      "--hl-keyword": "#c4b5fd",
      "--hl-string": "#6ee7b7",
      "--hl-number": "#fcd34d",
      "--hl-title": "#93c5fd",
      "--hl-attr": "#7dd3fc",
      "--hl-builtin": "#f9a8d4",
      "--hl-deletion-bg": "rgba(248, 113, 113, 0.16)",
      "--hl-deletion-fg": "#fecaca",
      "--hl-addition-bg": "rgba(52, 211, 153, 0.16)",
      "--hl-addition-fg": "#bbf7d0",
    },
    extraCss: (scope) => `
${scope} .md-article h1 {
  border-bottom: 2px solid var(--md-h1-border);
  padding-bottom: 6px;
}
${scope} .md-article h2 {
  border-bottom: 1px solid var(--md-h2-border);
  padding-bottom: 4px;
}
${scope} .md-article pre {
  box-shadow: inset 0 0 0 1px rgba(148, 163, 184, 0.08);
}
`,
  },
];

export function isBuiltinThemeId(id: string): id is BuiltinThemeId {
  return BUILTIN_THEMES.some((t) => t.id === id);
}

export function getBuiltinTheme(id: string): BuiltinThemeDefinition {
  return BUILTIN_THEMES.find((t) => t.id === id) ?? BUILTIN_THEMES[0];
}

function formatTokenBlock(tokens: ThemeTokens, indent = "  "): string {
  return Object.entries(tokens)
    .filter(([, value]) => typeof value === "string" && value.length > 0)
    .map(([key, value]) => `${indent}${key}: ${value};`)
    .join("\n");
}

export function buildBuiltinThemesCss(): string {
  const parts: string[] = [];
  for (const theme of BUILTIN_THEMES) {
    const lightScope = `html[data-theme="${theme.id}"][data-color-mode="light"]`;
    const darkScope = `html[data-theme="${theme.id}"][data-color-mode="dark"]`;
    parts.push(`${lightScope} {\n${formatTokenBlock(theme.light)}\n}`);
    parts.push(`${darkScope} {\n${formatTokenBlock(theme.dark)}\n}`);
    if (theme.extraCss) {
      parts.push(
        theme.extraCss(`html[data-theme="${theme.id}"]`).trim(),
      );
    }
  }
  return parts.join("\n\n");
}

export function generateCustomThemeTemplate(
  sourceThemeId: string | null,
  customName: string,
): string {
  const name = customName.trim() || "My Custom Theme";
  if (!sourceThemeId) {
    return `/* @name: ${name} */
/* @description: 自定义 Markdown 预览主题 */
/* @base: auto */

/* 浅色模式变量（也可直接修改任意 --md-* / --hl-* 变量） */
:root {
  --md-bg: #fefefe;
  --md-fg: #262626;
  --md-h1-fg: #0f766e;
  --md-h1-border: #5eead4;
  --md-h2-fg: #115e59;
  --md-inline-code-bg: #f0fdfa;
  --md-inline-code-fg: #0f766e;
  --md-link: #0d9488;
}

/* 深色模式变量 */
html[data-color-mode="dark"] {
  --md-bg: #141818;
  --md-fg: #e2e8e8;
  --md-h1-fg: #5eead4;
  --md-h1-border: #0f766e;
  --md-h2-fg: #99f6e4;
  --md-inline-code-bg: rgba(45, 212, 191, 0.14);
  --md-inline-code-fg: #5eead4;
  --md-link: #2dd4bf;
}

/* 自由编写 .md-article 样式，不影响顶部工具栏与主题面板 */
.md-article h1 {
  border-bottom: 2px solid var(--md-h1-border);
  padding-bottom: 6px;
}
`;
  }

  const base = getBuiltinTheme(sourceThemeId);
  return `/* @name: ${name} */
/* @description: 基于 ${base.name} 克隆的自定义主题 */
/* @base: auto */

/* 浅色模式变量 */
:root {
${formatTokenBlock(base.light)}
}

/* 深色模式变量 */
html[data-color-mode="dark"] {
${formatTokenBlock(base.dark)}
}

/* 进阶样式示例：可按需增删 */
.md-article h1 {
  border-bottom: 2px solid var(--md-h1-border);
  padding-bottom: 6px;
}
`;
}
