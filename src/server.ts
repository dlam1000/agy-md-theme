import { existsSync, lstatSync, readFileSync } from "node:fs";
import {
  copyFile,
  lstat,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { cleanExternalCssForSandbox, sanitizeSlug } from "./css-compat.js";
import { isValidRawThemeId } from "./raw-themes.js";

declare const __APP_VERSION__: string;

const APP_VERSION =
  typeof __APP_VERSION__ === "string" && __APP_VERSION__.trim()
    ? __APP_VERSION__.trim()
    : "1.0.0";

const APP_URI = "ui://agy-md-theme/app.html";
const REPO_URL = "https://github.com/dlam1000/agy-md-theme";
const LATEST_RELEASE_API =
  "https://api.github.com/repos/dlam1000/agy-md-theme/releases/latest";
const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_HTML_PATH = path.resolve(SERVER_DIR, "app.html");

const BUILTIN_THEME_IDS = new Set([
  "cobalt",
  "classic",
  "paper",
  "minimal",
  "docs",
]);
const COLOR_MODES = new Set(["auto", "light", "dark"]);
const LOCALES = new Set(["auto", "zh-CN", "en"]);
const CONTENT_WIDTHS = new Set(["narrow", "normal", "wide", "full"]);
const SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const IMAGE_MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".bmp": "image/bmp",
  ".avif": "image/avif",
};
const MAX_LOCAL_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_CSS_BYTES = 256 * 1024;
const META_SCAN_BYTES = 2048;

type ColorMode = "auto" | "light" | "dark";
type LocaleSetting = "auto" | "zh-CN" | "en";
type ContentWidth = "narrow" | "normal" | "wide" | "full";
type BaseMode = "auto" | "light" | "dark";

interface ThemeSettings {
  themeId: string;
  rawThemeId: string;
  locale: LocaleSetting;
  colorMode: ColorMode;
  fontSize: number;
  contentWidth: ContentWidth;
}

interface CustomThemeEntry {
  id: string;
  slug: string;
  fileName: string;
  name: string;
  description: string;
  base: BaseMode;
  compat?: "typora";
  css: string;
  updatedAt: string;
}

const DEFAULT_SETTINGS: ThemeSettings = {
  themeId: "cobalt",
  rawThemeId: "follow",
  locale: "auto",
  colorMode: "auto",
  fontSize: 15,
  contentWidth: "normal",
};

function resolveDataDir(argv: string[]): string {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--data-dir=")) {
      const value = arg.slice("--data-dir=".length).trim();
      if (value && value !== "${PLUGIN_DATA}") {
        return path.resolve(value);
      }
    } else if (arg === "--data-dir") {
      const next = argv[i + 1]?.trim();
      if (next && next !== "${PLUGIN_DATA}") {
        return path.resolve(next);
      }
    }
  }
  return path.resolve(SERVER_DIR, "..", "data");
}

const DATA_DIR = resolveDataDir(process.argv.slice(2));
const SETTINGS_PATH = path.join(DATA_DIR, "settings.json");
const THEMES_DIR = path.join(DATA_DIR, "themes");

function parseSemver(raw: string): {
  core: [number, number, number];
  pre: string[];
} | null {
  const cleaned = raw.trim().replace(/^v/i, "").split("+")[0];
  const dashIdx = cleaned.indexOf("-");
  const coreStr = dashIdx === -1 ? cleaned : cleaned.slice(0, dashIdx);
  const preStr = dashIdx === -1 ? "" : cleaned.slice(dashIdx + 1);
  const parts = coreStr.split(".");
  if (parts.length !== 3) return null;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0)) return null;
  const pre = preStr ? preStr.split(".").filter(Boolean) : [];
  return { core: [nums[0], nums[1], nums[2]], pre };
}

function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i++) {
    if (pa.core[i] !== pb.core[i]) {
      return pa.core[i] > pb.core[i] ? 1 : -1;
    }
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i++) {
    const idA = pa.pre[i];
    const idB = pb.pre[i];
    if (idA === undefined) return -1;
    if (idB === undefined) return 1;
    const numA = /^\d+$/.test(idA) ? Number(idA) : null;
    const numB = /^\d+$/.test(idB) ? Number(idB) : null;
    if (numA !== null && numB !== null) {
      if (numA !== numB) return numA > numB ? 1 : -1;
    } else if (numA !== null) {
      return -1;
    } else if (numB !== null) {
      return 1;
    } else if (idA !== idB) {
      return idA > idB ? 1 : -1;
    }
  }
  return 0;
}

let writeSeq = 0;

function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug);
}

function isValidThemeId(themeId: string): boolean {
  if (BUILTIN_THEME_IDS.has(themeId)) return true;
  if (themeId.startsWith("custom:")) {
    return isValidSlug(themeId.slice("custom:".length));
  }
  return false;
}

function clampFontSize(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_SETTINGS.fontSize;
  }
  return Math.min(22, Math.max(12, Math.round(value)));
}

function normalizeSettings(raw: unknown): ThemeSettings {
  const input =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const themeId =
    typeof input.themeId === "string" && isValidThemeId(input.themeId)
      ? input.themeId
      : DEFAULT_SETTINGS.themeId;
  const rawThemeId =
    typeof input.rawThemeId === "string" && isValidRawThemeId(input.rawThemeId)
      ? input.rawThemeId
      : DEFAULT_SETTINGS.rawThemeId;
  const locale =
    typeof input.locale === "string" && LOCALES.has(input.locale)
      ? (input.locale as LocaleSetting)
      : DEFAULT_SETTINGS.locale;
  const colorMode =
    typeof input.colorMode === "string" && COLOR_MODES.has(input.colorMode)
      ? (input.colorMode as ColorMode)
      : DEFAULT_SETTINGS.colorMode;
  const fontSize = clampFontSize(input.fontSize);
  const contentWidth =
    typeof input.contentWidth === "string" &&
    CONTENT_WIDTHS.has(input.contentWidth)
      ? (input.contentWidth as ContentWidth)
      : DEFAULT_SETTINGS.contentWidth;
  return { themeId, rawThemeId, locale, colorMode, fontSize, contentWidth };
}

function parseThemeMeta(
  slug: string,
  css: string,
): { name: string; description: string; base: BaseMode; compat?: "typora" } {
  const head = css.slice(0, META_SCAN_BYTES);
  const nameMatch = head.match(/\/\*\s*@name\s*:\s*([^\r\n*]+?)\s*\*\//i);
  const descMatch = head.match(/\/\*\s*@description\s*:\s*([^\r\n*]+?)\s*\*\//i);
  const baseMatch = head.match(/\/\*\s*@base\s*:\s*(auto|light|dark)\s*\*\//i);
  const compatMatch = head.match(/\/\*\s*@compat\s*:\s*(typora)\s*\*\//i);
  const name = nameMatch?.[1]?.trim() || slug;
  const description = descMatch?.[1]?.trim() || "";
  const rawBase = baseMatch?.[1]?.toLowerCase();
  const base: BaseMode =
    rawBase === "light" || rawBase === "dark" ? rawBase : "auto";
  const compat = compatMatch ? "typora" : undefined;
  return { name, description, base, compat };
}

async function atomicWriteUtf8(filePath: string, content: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}.${++writeSeq}`;
  await writeFile(tmpPath, content, "utf-8");
  try {
    await rename(tmpPath, filePath);
  } catch {
    try {
      await copyFile(tmpPath, filePath);
    } finally {
      await rm(tmpPath, { force: true }).catch(() => {});
    }
    return;
  }
}

async function readSettings(): Promise<ThemeSettings> {
  try {
    const raw = await readFile(SETTINGS_PATH, "utf-8");
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
    return normalizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function writeSettings(settings: ThemeSettings): Promise<void> {
  await atomicWriteUtf8(
    SETTINGS_PATH,
    `${JSON.stringify(settings, null, 2)}\n`,
  );
}

async function listCustomThemes(): Promise<CustomThemeEntry[]> {
  let entries: string[];
  try {
    entries = await readdir(THEMES_DIR);
  } catch {
    return [];
  }

  const themes: CustomThemeEntry[] = [];
  for (const fileName of entries) {
    if (!fileName.toLowerCase().endsWith(".css")) continue;
    const slug = fileName.slice(0, -4);
    if (!isValidSlug(slug)) continue;

    const fullPath = path.join(THEMES_DIR, fileName);
    let st;
    try {
      st = await lstat(fullPath);
    } catch {
      continue;
    }
    if (st.isSymbolicLink() || !st.isFile() || st.size > MAX_CSS_BYTES) {
      continue;
    }

    let css: string;
    try {
      css = await readFile(fullPath, "utf-8");
    } catch {
      continue;
    }
    if (Buffer.byteLength(css, "utf8") > MAX_CSS_BYTES) continue;

    const meta = parseThemeMeta(slug, css);
    themes.push({
      id: `custom:${slug}`,
      slug,
      fileName,
      name: meta.name,
      description: meta.description,
      base: meta.base,
      ...(meta.compat ? { compat: meta.compat } : {}),
      css,
      updatedAt: st.mtime.toISOString(),
    });
  }

  themes.sort((a, b) => a.slug.localeCompare(b.slug));
  return themes;
}

function ensureActiveThemeExists(
  settings: ThemeSettings,
  customThemes: CustomThemeEntry[],
): ThemeSettings {
  if (!settings.themeId.startsWith("custom:")) {
    return settings;
  }
  const exists = customThemes.some((t) => t.id === settings.themeId);
  if (exists) return settings;
  return { ...settings, themeId: DEFAULT_SETTINGS.themeId };
}

function assertValidSlug(raw: unknown): string {
  if (typeof raw !== "string" || !isValidSlug(raw.trim())) {
    throw new Error(
      "Invalid theme slug. Use 1-64 characters: letters, digits, hyphens, or underscores (must start with a letter or digit).",
    );
  }
  return raw.trim();
}

const WORKSPACE_SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  ".temp",
  "releases",
]);

async function collectWorkspaceRoots(): Promise<string[]> {
  const rootDirs: string[] = [];
  const seenRoots = new Set<string>();
  const addRoot = (dir: string) => {
    try {
      const resolved = path.resolve(dir);
      const key = process.platform === "win32" ? resolved.toLowerCase() : resolved;
      if (seenRoots.has(key)) return;
      if (!existsSync(resolved) || !lstatSync(resolved).isDirectory()) return;
      seenRoots.add(key);
      rootDirs.push(resolved);
    } catch {
      // ignore invalid root
    }
  };

  // Priority 1: MCP roots/list (if advertised by host)
  const clientCaps = server.getClientCapabilities();
  if (clientCaps?.roots) {
    try {
      const rootsResp = await server.listRoots();
      for (const r of rootsResp.roots ?? []) {
        if (typeof r.uri === "string" && /^file:\/\//i.test(r.uri)) {
          try {
            addRoot(fileURLToPath(r.uri));
          } catch {
            // ignore invalid URI
          }
        }
      }
    } catch {
      // ignore listRoots error and fall back to hook-tracked workspaces
    }
  }

  // Priority 2: Hook-tracked recent workspaces stored in PLUGIN_DATA
  try {
    const recentPath = path.join(DATA_DIR, "recent-workspaces.json");
    const rawRecent = await readFile(recentPath, "utf-8");
    const parsed = JSON.parse(rawRecent.replace(/^\uFEFF/, ""));
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === "string" && item.trim()) {
          addRoot(item.trim());
        }
      }
    }
  } catch {
    // no recent-workspaces.json yet
  }

  return rootDirs;
}

async function matchesFileContentSample(
  filePath: string,
  currentSample: string,
  currentLength: number | null,
): Promise<boolean> {
  if (!currentSample) return false;
  try {
    const diskText = (await readFile(filePath, "utf-8")).replace(/\r\n/g, "\n");
    if (!diskText.startsWith(currentSample)) return false;
    if (currentLength !== null && Math.abs(diskText.length - currentLength) > 256) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function findCurrentFileOnDisk(
  currentFileName: string,
  currentSample: string,
  currentLength: number | null,
  rootDirs: string[],
): Promise<{ filePath: string; rootDir: string } | null> {
  if (!currentFileName) return null;
  let fallback: { filePath: string; rootDir: string } | null = null;

  for (const rootDir of rootDirs) {
    const rootCandidate = path.join(rootDir, currentFileName);
    try {
      const st = await lstat(rootCandidate);
      if (st.isFile()) {
        if (
          currentSample &&
          (await matchesFileContentSample(rootCandidate, currentSample, currentLength))
        ) {
          return { filePath: rootCandidate, rootDir };
        }
        if (!fallback) fallback = { filePath: rootCandidate, rootDir };
      }
    } catch {
      // not at root
    }

    const queue: Array<{ dir: string; depth: number }> = [{ dir: rootDir, depth: 0 }];
    let visited = 0;
    while (queue.length > 0 && visited < 400) {
      const current = queue.shift()!;
      visited++;
      if (current.depth > 0) {
        const candidate = path.join(current.dir, currentFileName);
        try {
          const st = await lstat(candidate);
          if (st.isFile()) {
            if (
              currentSample &&
              (await matchesFileContentSample(candidate, currentSample, currentLength))
            ) {
              return { filePath: candidate, rootDir };
            }
            if (!fallback) fallback = { filePath: candidate, rootDir };
          }
        } catch {
          // not in this directory
        }
      }
      if (current.depth >= 4) continue;
      let entries;
      try {
        entries = await readdir(current.dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
        if (WORKSPACE_SKIP_DIRS.has(entry.name)) continue;
        queue.push({ dir: path.join(current.dir, entry.name), depth: current.depth + 1 });
      }
    }
  }

  return fallback;
}

const server = new Server(
  {
    name: "agy-md-theme",
    version: APP_VERSION,
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "view_markdown",
        title: "MD Theme Viewer",
        description:
          "Render Markdown files in the Antigravity side panel with switchable built-in themes and custom CSS theme support.",
        inputSchema: {
          type: "object",
          properties: {
            file: {
              type: "object",
              properties: {
                name: { type: "string" },
                resourceUri: { type: "string" },
              },
            },
          },
        },
        _meta: {
          ui: {
            resourceUri: APP_URI,
          },
          "com.google.antigravity/ui": {
            entrypoints: [
              {
                type: "file",
                title: "MD Theme Viewer",
                extensions: [".md", ".markdown"],
              },
            ],
          },
        },
      },
      {
        name: "get_theme_state",
        title: "Get theme state",
        description:
          "Read persisted viewer settings and discovered custom CSS themes.",
        inputSchema: {
          type: "object",
          properties: {},
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "save_settings",
        title: "Save theme settings",
        description: "Persist active theme, color mode, font size, and width.",
        inputSchema: {
          type: "object",
          properties: {
            themeId: { type: "string" },
            rawThemeId: { type: "string" },
            locale: { type: "string", enum: ["auto", "zh-CN", "en"] },
            colorMode: { type: "string", enum: ["auto", "light", "dark"] },
            fontSize: { type: "number" },
            contentWidth: {
              type: "string",
              enum: ["narrow", "normal", "wide", "full"],
            },
          },
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "save_custom_theme",
        title: "Save custom CSS theme",
        description: "Create or update a custom CSS theme file.",
        inputSchema: {
          type: "object",
          properties: {
            slug: { type: "string" },
            css: { type: "string" },
          },
          required: ["slug", "css"],
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "delete_custom_theme",
        title: "Delete custom CSS theme",
        description: "Delete a custom CSS theme file.",
        inputSchema: {
          type: "object",
          properties: {
            slug: { type: "string" },
          },
          required: ["slug"],
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "import_themes_from_path",
        title: "Import CSS themes from path",
        description:
          "Import a single CSS theme file or all top-level CSS files from a local directory, with Typora @import inlining.",
        inputSchema: {
          type: "object",
          properties: {
            sourcePath: { type: "string" },
          },
          required: ["sourcePath"],
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "import_theme_files",
        title: "Import uploaded CSS theme files",
        description:
          "Import one or more uploaded CSS theme files with in-memory @import resolution.",
        inputSchema: {
          type: "object",
          properties: {
            files: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  fileName: { type: "string" },
                  css: { type: "string" },
                },
                required: ["fileName", "css"],
              },
            },
          },
          required: ["files"],
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "resolve_relative_link",
        title: "Resolve relative Markdown link",
        description:
          "Resolve a relative Markdown link against MCP workspace roots or recent hook-tracked workspaces when the host provides an opaque file URI.",
        inputSchema: {
          type: "object",
          properties: {
            currentFileName: { type: "string" },
            currentSample: { type: "string" },
            currentLength: { type: "number" },
            href: { type: "string" },
          },
          required: ["href"],
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "resolve_current_file_path",
        title: "Resolve current file path",
        description:
          "Resolve the real local filesystem path of the currently opened Markdown file using workspace roots and content fingerprint.",
        inputSchema: {
          type: "object",
          properties: {
            currentFileName: { type: "string" },
            currentSample: { type: "string" },
            currentLength: { type: "number" },
          },
          required: ["currentFileName"],
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "read_local_image",
        title: "Read local image",
        description:
          "Read a local relative or file:// image referenced by the current Markdown document and return it as a data URL.",
        inputSchema: {
          type: "object",
          properties: {
            src: { type: "string" },
            currentFilePath: { type: "string" },
            currentFileName: { type: "string" },
            currentSample: { type: "string" },
            currentLength: { type: "number" },
          },
          required: ["src"],
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
      {
        name: "check_for_updates",
        title: "Check for updates",
        description:
          "Check GitHub Releases on demand for a newer version of AGY MD Theme.",
        inputSchema: {
          type: "object",
          properties: {},
        },
        _meta: {
          ui: {
            visibility: ["app"],
          },
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name } = request.params;
  const args = (request.params.arguments ?? {}) as Record<string, unknown>;

  if (name === "view_markdown") {
    const file = (args.file ?? {}) as { name?: string; resourceUri?: string };
    const label = file.name || "Markdown file";
    return {
      content: [{ type: "text", text: `Opened ${label} in MD Theme Viewer.` }],
      structuredContent: { file },
    };
  }

  if (name === "get_theme_state") {
    await mkdir(THEMES_DIR, { recursive: true });
    const [rawSettings, customThemes] = await Promise.all([
      readSettings(),
      listCustomThemes(),
    ]);
    const settings = ensureActiveThemeExists(rawSettings, customThemes);
    if (settings.themeId !== rawSettings.themeId) {
      await writeSettings(settings);
    }
    return {
      content: [{ type: "text", text: "Loaded theme state." }],
      structuredContent: {
        version: APP_VERSION,
        settings,
        customThemes,
        themesDir: THEMES_DIR,
      },
    };
  }

  if (name === "save_settings") {
    const [current, customThemes] = await Promise.all([
      readSettings(),
      listCustomThemes(),
    ]);
    const merged: Record<string, unknown> = { ...current };
    if (typeof args.themeId === "string" && isValidThemeId(args.themeId)) {
      merged.themeId = args.themeId;
    }
    if (typeof args.rawThemeId === "string" && isValidRawThemeId(args.rawThemeId)) {
      merged.rawThemeId = args.rawThemeId;
    }
    if (typeof args.locale === "string" && LOCALES.has(args.locale)) {
      merged.locale = args.locale;
    }
    if (typeof args.colorMode === "string" && COLOR_MODES.has(args.colorMode)) {
      merged.colorMode = args.colorMode;
    }
    if (typeof args.fontSize === "number" && Number.isFinite(args.fontSize)) {
      merged.fontSize = args.fontSize;
    }
    if (
      typeof args.contentWidth === "string" &&
      CONTENT_WIDTHS.has(args.contentWidth)
    ) {
      merged.contentWidth = args.contentWidth;
    }
    const settings = ensureActiveThemeExists(
      normalizeSettings(merged),
      customThemes,
    );
    await writeSettings(settings);
    return {
      content: [{ type: "text", text: "Saved viewer settings." }],
      structuredContent: { settings },
    };
  }

  if (name === "save_custom_theme") {
    const slug = assertValidSlug(args.slug);
    if (typeof args.css !== "string") {
      throw new Error("Custom theme CSS must be a string.");
    }
    const bytes = Buffer.byteLength(args.css, "utf8");
    if (bytes > MAX_CSS_BYTES) {
      throw new Error(
        `Custom theme CSS exceeds 256 KiB limit (${bytes} bytes).`,
      );
    }
    const targetPath = path.join(THEMES_DIR, `${slug}.css`);
    await atomicWriteUtf8(targetPath, args.css);
    const customThemes = await listCustomThemes();
    const theme = customThemes.find((t) => t.slug === slug) ?? null;
    return {
      content: [{ type: "text", text: `Saved custom theme ${slug}.css.` }],
      structuredContent: { theme, customThemes },
    };
  }

  if (name === "delete_custom_theme") {
    const slug = assertValidSlug(args.slug);
    const targetPath = path.join(THEMES_DIR, `${slug}.css`);
    await rm(targetPath, { force: true });
    const [current, customThemes] = await Promise.all([
      readSettings(),
      listCustomThemes(),
    ]);
    const settings =
      current.themeId === `custom:${slug}`
        ? { ...current, themeId: DEFAULT_SETTINGS.themeId }
        : ensureActiveThemeExists(current, customThemes);
    if (settings.themeId !== current.themeId) {
      await writeSettings(settings);
    }
    return {
      content: [{ type: "text", text: `Deleted custom theme ${slug}.css.` }],
      structuredContent: { settings, customThemes },
    };
  }

  if (name === "import_themes_from_path") {
    const rawPath = typeof args.sourcePath === "string" ? args.sourcePath.trim() : "";
    const cleanedPath = rawPath.replace(/^["']|["']$/g, "").trim();
    if (!cleanedPath) {
      throw new Error("请提供有效的 .css 文件或主题文件夹路径。");
    }
    const resolvedPath = path.resolve(cleanedPath);
    let st;
    try {
      st = await lstat(resolvedPath);
    } catch {
      throw new Error(`路径不存在或无法访问：${resolvedPath}`);
    }
    if (st.isSymbolicLink()) {
      throw new Error(`不支持导入符号链接路径：${resolvedPath}`);
    }

    const baseDir = st.isDirectory() ? resolvedPath : path.dirname(resolvedPath);
    const resolvedBaseLower = path.resolve(baseDir).toLowerCase();
    const basePrefix = resolvedBaseLower.endsWith(path.sep)
      ? resolvedBaseLower
      : `${resolvedBaseLower}${path.sep}`;

    const resolveImportFromDisk = (relPath: string): string | null => {
      try {
        const candidate = path.resolve(baseDir, relPath);
        const candLower = candidate.toLowerCase();
        if (candLower !== resolvedBaseLower && !candLower.startsWith(basePrefix)) {
          return null;
        }
        if (!existsSync(candidate)) return null;
        const cst = lstatSync(candidate);
        if (cst.isSymbolicLink() || !cst.isFile() || cst.size > MAX_CSS_BYTES) {
          return null;
        }
        return readFileSync(candidate, "utf-8");
      } catch {
        return null;
      }
    };

    const targetFiles: string[] = [];
    if (st.isFile()) {
      if (!resolvedPath.toLowerCase().endsWith(".css")) {
        throw new Error("仅支持导入 .css 文件或包含 .css 文件的文件夹。");
      }
      targetFiles.push(path.basename(resolvedPath));
    } else if (st.isDirectory()) {
      const entries = await readdir(baseDir);
      for (const entry of entries) {
        if (!entry.toLowerCase().endsWith(".css")) continue;
        const full = path.join(baseDir, entry);
        try {
          const est = await lstat(full);
          if (est.isSymbolicLink() || !est.isFile()) continue;
          targetFiles.push(entry);
        } catch {
          // ignore unreadable entry
        }
      }
      targetFiles.sort((a, b) => a.localeCompare(b));
    } else {
      throw new Error("仅支持导入普通 .css 文件或文件夹。");
    }

    if (targetFiles.length === 0) {
      throw new Error("未在指定目录顶层找到可导入的 .css 文件。");
    }

    await mkdir(THEMES_DIR, { recursive: true });
    const imported: Array<{ slug: string; name: string; fileName: string }> = [];
    const skipped: Array<{ fileName: string; reason: string }> = [];

    for (const fileName of targetFiles) {
      const fullPath = path.join(baseDir, fileName);
      let rawCss: string;
      try {
        rawCss = await readFile(fullPath, "utf-8");
      } catch {
        skipped.push({ fileName, reason: "读取失败" });
        continue;
      }
      const slug = sanitizeSlug(fileName);
      const cleanedCss = cleanExternalCssForSandbox(
        rawCss,
        slug,
        resolveImportFromDisk,
      );
      const bytes = Buffer.byteLength(cleanedCss, "utf8");
      if (bytes > MAX_CSS_BYTES) {
        skipped.push({
          fileName,
          reason: `处理后超过 256 KiB 上限（${Math.ceil(bytes / 1024)} KiB）`,
        });
        continue;
      }
      const outPath = path.join(THEMES_DIR, `${slug}.css`);
      await atomicWriteUtf8(outPath, cleanedCss);
      const meta = parseThemeMeta(slug, cleanedCss);
      imported.push({ slug, name: meta.name, fileName: `${slug}.css` });
    }

    const customThemes = await listCustomThemes();
    return {
      content: [
        {
          type: "text",
          text: `Imported ${imported.length} theme(s), skipped ${skipped.length}.`,
        },
      ],
      structuredContent: { imported, skipped, customThemes },
    };
  }

  if (name === "import_theme_files") {
    const rawFiles = Array.isArray(args.files) ? args.files : [];
    const validFiles = rawFiles.filter(
      (f): f is { fileName: string; css: string } =>
        Boolean(f) &&
        typeof f === "object" &&
        typeof (f as Record<string, unknown>).fileName === "string" &&
        typeof (f as Record<string, unknown>).css === "string",
    );
    if (validFiles.length === 0) {
      throw new Error("未收到可导入的 .css 文件。");
    }

    const byBaseLower = new Map<string, string>();
    for (const f of validFiles) {
      const baseName = path.basename(f.fileName).toLowerCase();
      byBaseLower.set(baseName, f.css);
    }

    const resolveImportInMemory = (relPath: string): string | null => {
      const norm = path.basename(relPath.replace(/\\/g, "/")).toLowerCase();
      const fromUpload = byBaseLower.get(norm);
      if (fromUpload !== undefined) return fromUpload;
      try {
        const installedPath = path.join(THEMES_DIR, `${sanitizeSlug(norm)}.css`);
        if (!existsSync(installedPath)) return null;
        const st = lstatSync(installedPath);
        if (st.isSymbolicLink() || !st.isFile() || st.size > MAX_CSS_BYTES) {
          return null;
        }
        return readFileSync(installedPath, "utf-8");
      } catch {
        return null;
      }
    };

    await mkdir(THEMES_DIR, { recursive: true });
    const imported: Array<{ slug: string; name: string; fileName: string }> = [];
    const skipped: Array<{ fileName: string; reason: string }> = [];

    for (const f of validFiles) {
      const baseName = path.basename(f.fileName);
      if (!baseName.toLowerCase().endsWith(".css")) {
        skipped.push({ fileName: baseName, reason: "仅支持 .css 文件" });
        continue;
      }
      const slug = sanitizeSlug(baseName);
      const cleanedCss = cleanExternalCssForSandbox(
        f.css,
        slug,
        resolveImportInMemory,
      );
      const bytes = Buffer.byteLength(cleanedCss, "utf8");
      if (bytes > MAX_CSS_BYTES) {
        skipped.push({
          fileName: baseName,
          reason: `处理后超过 256 KiB 上限（${Math.ceil(bytes / 1024)} KiB）`,
        });
        continue;
      }
      const outPath = path.join(THEMES_DIR, `${slug}.css`);
      await atomicWriteUtf8(outPath, cleanedCss);
      const meta = parseThemeMeta(slug, cleanedCss);
      imported.push({ slug, name: meta.name, fileName: `${slug}.css` });
    }

    const customThemes = await listCustomThemes();
    return {
      content: [
        {
          type: "text",
          text: `Imported ${imported.length} theme(s), skipped ${skipped.length}.`,
        },
      ],
      structuredContent: { imported, skipped, customThemes },
    };
  }

  if (name === "resolve_current_file_path") {
    const currentFileName =
      typeof args.currentFileName === "string"
        ? path.basename(args.currentFileName.trim())
        : "";
    const currentSample =
      typeof args.currentSample === "string" ? args.currentSample : "";
    const currentLength =
      typeof args.currentLength === "number" && Number.isFinite(args.currentLength)
        ? args.currentLength
        : null;
    if (!currentFileName) {
      return {
        content: [{ type: "text", text: "Missing currentFileName." }],
        structuredContent: { path: null },
      };
    }
    const rootDirs = await collectWorkspaceRoots();
    if (rootDirs.length === 0) {
      return {
        content: [{ type: "text", text: "No local workspace roots available." }],
        structuredContent: { path: null },
      };
    }
    const found = await findCurrentFileOnDisk(
      currentFileName,
      currentSample,
      currentLength,
      rootDirs,
    );
    return {
      content: [
        {
          type: "text",
          text: found ? `Resolved ${found.filePath}.` : "File path not found.",
        },
      ],
      structuredContent: { path: found?.filePath ?? null },
    };
  }

  if (name === "resolve_relative_link") {
    const rawHref = typeof args.href === "string" ? args.href.trim() : "";
    const currentFileName =
      typeof args.currentFileName === "string"
        ? path.basename(args.currentFileName.trim())
        : "";
    const currentSample =
      typeof args.currentSample === "string" ? args.currentSample : "";
    const currentLength =
      typeof args.currentLength === "number" && Number.isFinite(args.currentLength)
        ? args.currentLength
        : null;
    const cleanHref = rawHref.split(/[?#]/)[0].trim();
    if (!cleanHref) {
      return {
        content: [{ type: "text", text: "Empty link href." }],
        structuredContent: { uri: null, reason: "empty_href" },
      };
    }

    const rootDirs = await collectWorkspaceRoots();
    if (rootDirs.length === 0) {
      return {
        content: [{ type: "text", text: "No local workspace roots available." }],
        structuredContent: { uri: null, reason: "no_workspace_roots" },
      };
    }

    const isInsideRoot = (candidate: string, rootDir: string): boolean => {
      const rootLower = rootDir.toLowerCase();
      const candLower = candidate.toLowerCase();
      const prefix = rootLower.endsWith(path.sep) ? rootLower : `${rootLower}${path.sep}`;
      return candLower === rootLower || candLower.startsWith(prefix);
    };

    const tryResolveFromBase = async (baseDir: string, rootDir: string): Promise<string | null> => {
      let decodedHref = cleanHref;
      try {
        decodedHref = decodeURIComponent(cleanHref);
      } catch {
        // keep raw
      }
      const target = path.resolve(baseDir, decodedHref);
      if (!isInsideRoot(target, rootDir)) return null;
      try {
        const st = await lstat(target);
        if (st.isFile()) {
          return pathToFileURL(target).href;
        }
      } catch {
        // not found
      }
      return null;
    };

    if (currentFileName) {
      const found = await findCurrentFileOnDisk(
        currentFileName,
        currentSample,
        currentLength,
        rootDirs,
      );
      if (found) {
        const resolved = await tryResolveFromBase(path.dirname(found.filePath), found.rootDir);
        if (resolved) {
          return {
            content: [{ type: "text", text: `Resolved ${cleanHref}.` }],
            structuredContent: { uri: resolved },
          };
        }
      }
    }

    for (const rootDir of rootDirs) {
      const directUri = await tryResolveFromBase(rootDir, rootDir);
      if (directUri) {
        return {
          content: [{ type: "text", text: `Resolved ${cleanHref}.` }],
          structuredContent: { uri: directUri },
        };
      }
    }

    return {
      content: [{ type: "text", text: `Could not resolve ${cleanHref}.` }],
      structuredContent: { uri: null, reason: "not_found" },
    };
  }

  if (name === "read_local_image") {
    const rawSrc = typeof args.src === "string" ? args.src.trim() : "";
    const currentFilePathArg =
      typeof args.currentFilePath === "string" ? args.currentFilePath.trim() : "";
    const currentFileName =
      typeof args.currentFileName === "string"
        ? path.basename(args.currentFileName.trim())
        : "";
    const currentSample =
      typeof args.currentSample === "string" ? args.currentSample : "";
    const currentLength =
      typeof args.currentLength === "number" && Number.isFinite(args.currentLength)
        ? args.currentLength
        : null;

    const cleanSrc = rawSrc.split(/[?#]/)[0].trim();
    if (
      !cleanSrc ||
      /^(?:https?:|data:|blob:|\/\/)/i.test(cleanSrc)
    ) {
      return {
        content: [{ type: "text", text: "Skipped non-local or empty image src." }],
        structuredContent: { dataUrl: null },
      };
    }

    const rootDirs = await collectWorkspaceRoots();

    const isInsideRoot = (candidate: string, rootDir: string): boolean => {
      const rootLower = path.resolve(rootDir).toLowerCase();
      const candLower = path.resolve(candidate).toLowerCase();
      const prefix = rootLower.endsWith(path.sep) ? rootLower : `${rootLower}${path.sep}`;
      return candLower === rootLower || candLower.startsWith(prefix);
    };

    const tryReadImageFile = async (
      targetPath: string,
      allowedRoots: string[],
    ): Promise<string | null> => {
      const resolved = path.resolve(targetPath);
      const ext = path.extname(resolved).toLowerCase();
      const mime = IMAGE_MIME_BY_EXT[ext];
      if (!mime) return null;
      if (allowedRoots.length === 0 || !allowedRoots.some((r) => isInsideRoot(resolved, r))) {
        return null;
      }
      try {
        const st = await lstat(resolved);
        if (!st.isFile() || st.size > MAX_LOCAL_IMAGE_BYTES) return null;
        const buf = await readFile(resolved);
        return `data:${mime};base64,${buf.toString("base64")}`;
      } catch {
        return null;
      }
    };

    let decodedSrc = cleanSrc;
    try {
      decodedSrc = decodeURIComponent(cleanSrc);
    } catch {
      // keep raw
    }

    const allowedForCurrent = (): string[] => {
      const list = [...rootDirs];
      if (currentFilePathArg) {
        const currentDir = path.dirname(path.resolve(currentFilePathArg));
        list.unshift(currentDir);
      }
      return list;
    };

    // 1. file:// URL
    if (/^file:\/\//i.test(cleanSrc)) {
      try {
        const target = fileURLToPath(cleanSrc);
        const dataUrl = await tryReadImageFile(target, allowedForCurrent());
        return {
          content: [{ type: "text", text: dataUrl ? "Loaded local image." : "Image not found." }],
          structuredContent: { dataUrl },
        };
      } catch {
        return {
          content: [{ type: "text", text: "Invalid file URI." }],
          structuredContent: { dataUrl: null },
        };
      }
    }

    // 2. Relative to explicitly provided currentFilePath
    if (currentFilePathArg) {
      const currentDir = path.dirname(path.resolve(currentFilePathArg));
      const candidate = path.resolve(currentDir, decodedSrc);
      const dataUrl = await tryReadImageFile(candidate, [currentDir, ...rootDirs]);
      if (dataUrl) {
        return {
          content: [{ type: "text", text: "Loaded local image." }],
          structuredContent: { dataUrl },
        };
      }
    }

    // 3. Relative to current file discovered via workspace roots + content fingerprint
    if (currentFileName && rootDirs.length > 0) {
      const found = await findCurrentFileOnDisk(
        currentFileName,
        currentSample,
        currentLength,
        rootDirs,
      );
      if (found) {
        const candidate = path.resolve(path.dirname(found.filePath), decodedSrc);
        const dataUrl = await tryReadImageFile(candidate, [found.rootDir]);
        if (dataUrl) {
          return {
            content: [{ type: "text", text: "Loaded local image." }],
            structuredContent: { dataUrl },
          };
        }
      }
    }

    // 4. Fallback: relative to workspace roots
    for (const rootDir of rootDirs) {
      const candidate = path.resolve(rootDir, decodedSrc);
      const dataUrl = await tryReadImageFile(candidate, [rootDir]);
      if (dataUrl) {
        return {
          content: [{ type: "text", text: "Loaded local image." }],
          structuredContent: { dataUrl },
        };
      }
    }

    return {
      content: [{ type: "text", text: `Could not load image ${cleanSrc}.` }],
      structuredContent: { dataUrl: null },
    };
  }

  if (name === "check_for_updates") {
    try {
      const resp = await fetch(LATEST_RELEASE_API, {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "agy-md-theme",
        },
        signal: AbortSignal.timeout(5000),
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as {
        tag_name?: unknown;
        html_url?: unknown;
        assets?: unknown;
      };
      const tagRaw = typeof data.tag_name === "string" ? data.tag_name.trim() : "";
      const latestVersion = tagRaw.replace(/^v/i, "");
      if (!latestVersion) {
        throw new Error("Missing tag_name");
      }
      const releaseUrl =
        typeof data.html_url === "string" && data.html_url.trim()
          ? data.html_url.trim()
          : `${REPO_URL}/releases`;
      let downloadUrl: string | null = null;
      if (Array.isArray(data.assets)) {
        const zipAsset = data.assets.find(
          (a) =>
            a &&
            typeof a === "object" &&
            typeof (a as { name?: unknown }).name === "string" &&
            (a as { name: string }).name.toLowerCase().endsWith(".zip") &&
            typeof (a as { browser_download_url?: unknown }).browser_download_url ===
              "string",
        ) as { browser_download_url: string } | undefined;
        downloadUrl = zipAsset?.browser_download_url ?? null;
      }

      const hasUpdate = compareSemver(latestVersion, APP_VERSION) > 0;
      return {
        content: [
          {
            type: "text",
            text: hasUpdate
              ? `Update available: v${latestVersion}`
              : `Up to date: v${APP_VERSION}`,
          },
        ],
        structuredContent: {
          currentVersion: APP_VERSION,
          latestVersion,
          hasUpdate,
          releaseUrl,
          downloadUrl,
        },
      };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      return {
        content: [{ type: "text", text: `Update check failed: ${error}` }],
        structuredContent: {
          currentVersion: APP_VERSION,
          latestVersion: null,
          hasUpdate: false,
          releaseUrl: `${REPO_URL}/releases`,
          downloadUrl: null,
          error,
        },
      };
    }
  }

  throw new Error(`Unknown tool: ${name}`);
});

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: APP_URI,
        name: "AGY MD Theme Viewer",
        mimeType: "text/html;profile=mcp-app",
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_URI) {
    throw new Error(`Unknown resource: ${request.params.uri}`);
  }
  const html = await readFile(APP_HTML_PATH, "utf-8");
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: "text/html;profile=mcp-app",
        text: html,
        _meta: {
          ui: {
            prefersBorder: false,
            csp: {
              resourceDomains: [
                "https://img.shields.io",
                "https://badgen.net",
                "https://badge.fury.io",
                "https://github.com",
                "https://*.githubusercontent.com",
                "https://*.githubassets.com",
                "https://*.jsdelivr.net",
                "https://unpkg.com",
              ],
            },
          },
        },
      },
    ],
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("[agy-md-theme] Fatal error:", err);
  process.exit(1);
});
