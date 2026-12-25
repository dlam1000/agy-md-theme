import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import go from "highlight.js/lib/languages/go";
import ini from "highlight.js/lib/languages/ini";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import php from "highlight.js/lib/languages/php";
import powershell from "highlight.js/lib/languages/powershell";
import python from "highlight.js/lib/languages/python";
import rust from "highlight.js/lib/languages/rust";
import scss from "highlight.js/lib/languages/scss";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import { Marked } from "marked";
import { z } from "zod";
import {
  BUILTIN_THEMES,
  buildBuiltinThemesCss,
  generateCustomThemeTemplate,
  getBuiltinTheme,
  isBuiltinThemeId,
} from "./themes";
import { isTyporaStyleCss, scopeCustomCssForPreview } from "./css-compat";
import { highlightMarkdownSource } from "./raw-highlight";
import {
  RAW_THEMES,
  buildRawThemesCss,
  isValidRawThemeId,
} from "./raw-themes";
import {
  type LocaleSetting,
  type MessageKey,
  type ResolvedLocale,
  isValidLocaleSetting,
  resolveLocale,
  t,
} from "./i18n";

declare const __APP_VERSION__: string;

const APP_VERSION =
  typeof __APP_VERSION__ === "string" && __APP_VERSION__.trim()
    ? __APP_VERSION__.trim()
    : "1.0.0";
const REPO_URL = "https://github.com/dlam1000/agy-md-theme";

hljs.registerLanguage("bash", bash);
hljs.registerLanguage("sh", bash);
hljs.registerLanguage("shell", bash);
hljs.registerLanguage("c", c);
hljs.registerLanguage("cpp", cpp);
hljs.registerLanguage("cc", cpp);
hljs.registerLanguage("csharp", csharp);
hljs.registerLanguage("cs", csharp);
hljs.registerLanguage("css", css);
hljs.registerLanguage("diff", diff);
hljs.registerLanguage("dockerfile", dockerfile);
hljs.registerLanguage("docker", dockerfile);
hljs.registerLanguage("go", go);
hljs.registerLanguage("ini", ini);
hljs.registerLanguage("toml", ini);
hljs.registerLanguage("java", java);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("js", javascript);
hljs.registerLanguage("mjs", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("markdown", markdown);
hljs.registerLanguage("md", markdown);
hljs.registerLanguage("php", php);
hljs.registerLanguage("powershell", powershell);
hljs.registerLanguage("ps1", powershell);
hljs.registerLanguage("python", python);
hljs.registerLanguage("py", python);
hljs.registerLanguage("rust", rust);
hljs.registerLanguage("rs", rust);
hljs.registerLanguage("scss", scss);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("ts", typescript);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("html", xml);
hljs.registerLanguage("svg", xml);
hljs.registerLanguage("yaml", yaml);
hljs.registerLanguage("yml", yaml);

const ReadResourceResultSchema = z
  .object({
    contents: z.array(
      z
        .object({
          uri: z.string().optional(),
          mimeType: z.string().optional(),
          text: z.string().optional(),
          blob: z.string().optional(),
        })
        .passthrough(),
    ),
  })
  .passthrough();

const WriteResourceResultSchema = z.object({}).passthrough();

const ResourceUpdatedParamsSchema = z
  .object({ uri: z.string().optional() })
  .passthrough();

const EmptyResultSchema = z.object({}).passthrough();

const ToggleAuxPaneResultSchema = z
  .object({ isError: z.boolean().optional() })
  .passthrough();

type ColorMode = "auto" | "light" | "dark";
type ContentWidth = "narrow" | "normal" | "wide" | "full";

interface FilePayload {
  name?: string;
  resourceUri?: string;
  uri?: string;
  path?: string;
}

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
  base: "auto" | "light" | "dark";
  compat?: "typora";
  css: string;
  updatedAt: string;
}

const FONT_MIN = 12;
const FONT_MAX = 22;
const FILE_SYNC_INTERVAL_MS = 1200;
const SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

const WIDTH_MAP: Record<ContentWidth, string> = {
  narrow: "720px",
  normal: "860px",
  wide: "1080px",
  full: "100%",
};

const ALERT_DEFS: Record<string, { label: string; cls: string; icon: string }> = {
  NOTE: {
    label: "Note",
    cls: "md-alert-note",
    icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>',
  },
  TIP: {
    label: "Tip",
    cls: "md-alert-tip",
    icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .984.424 1.625.984 2.304l.214.253c.223.264.47.556.673.848.284.411.537.896.621 1.49a.75.75 0 0 1-1.484.211c-.04-.282-.163-.547-.37-.847a8.456 8.456 0 0 0-.542-.68c-.084-.1-.173-.205-.268-.32C3.201 7.75 2.5 6.766 2.5 5.25 2.5 2.31 4.863 0 8 0s5.5 2.31 5.5 5.25c0 1.516-.701 2.5-1.328 3.259-.095.115-.184.22-.268.319-.207.245-.383.453-.541.681-.208.3-.33.565-.37.847a.751.751 0 0 1-1.485-.212c.084-.593.337-1.078.621-1.489.203-.292.45-.584.673-.848.075-.088.147-.173.213-.253.561-.679.985-1.32.985-2.304 0-2.06-1.637-3.75-4-3.75ZM5.75 12h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1 0-1.5ZM6 15.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Z"/></svg>',
  },
  IMPORTANT: {
    label: "Important",
    cls: "md-alert-important",
    icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H8.06l-2.573 2.573A1.458 1.458 0 0 1 3 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h6.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm7 2.25v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>',
  },
  WARNING: {
    label: "Warning",
    cls: "md-alert-warning",
    icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>',
  },
  CAUTION: {
    label: "Caution",
    cls: "md-alert-caution",
    icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>',
  },
};

// State
let currentFile: FilePayload | null = null;
let loadedUri: string | null = null;
let originalText = "";
let currentMode: "preview" | "raw" = "preview";
let canWrite = false;
let isDirty = false;
let hostTheme: "light" | "dark" = "light";
let hostLocale: string | null = null;
let settings: ThemeSettings = {
  themeId: "cobalt",
  rawThemeId: "follow",
  locale: "auto",
  colorMode: "auto",
  fontSize: 15,
  contentWidth: "normal",
};
let customThemes: CustomThemeEntry[] = [];
let themesDir = "";
let serverVersion = APP_VERSION;
let toastTimer: number | undefined;
let fontSaveTimer: number | undefined;
let cssPreviewTimer: number | undefined;
let fileSyncTimer: number | undefined;
let isSyncingFile = false;
let subscribedUri: string | null = null;
let lastNotifiedExternalText: string | null = null;
interface PendingContextItem {
  kind: "quote" | "comment";
  fileName: string;
  filePath?: string | null;
  lineSuffix?: string;
  quote: string;
  comment?: string;
}

let drawerMode: "create" | "edit" | null = null;
let canUpdateContext = false;
let canSendMessage = false;
let pendingContexts: PendingContextItem[] = [];
let activeSelectionRange: Range | null = null;
let activeSelectionText = "";
let activeHighlightMarks: HTMLElement[] = [];
let selectionTimer: number | undefined;
let resolvedLocalPath: string | null = null;
let contextSelectedText = "";
let imageHydrateGen = 0;
const localImageCache = new Map<string, string>();
interface UpdateInfo {
  currentVersion: string;
  latestVersion: string | null;
  hasUpdate: boolean;
  releaseUrl: string;
  downloadUrl: string | null;
}
let updateInfo: UpdateInfo | null = null;
let isCheckingUpdate = false;
let isSendingUpdate = false;

// DOM refs
const elAppRoot = document.getElementById("app") as HTMLDivElement;
const elCustomStyle = document.getElementById("agy-custom-theme-style") as HTMLStyleElement;
const elFileName = document.getElementById("file-name") as HTMLSpanElement;
const elDirtyDot = document.getElementById("dirty-dot") as HTMLSpanElement;
const elBtnToc = document.getElementById("btn-toc") as HTMLButtonElement;
const elBtnPreview = document.getElementById("btn-preview") as HTMLButtonElement;
const elBtnRaw = document.getElementById("btn-raw") as HTMLButtonElement;
const elBtnSave = document.getElementById("btn-save") as HTMLButtonElement;
const elBtnClearQuotes = document.getElementById("btn-clear-quotes") as HTMLButtonElement;
const elBtnTheme = document.getElementById("btn-theme") as HTMLButtonElement;
const elBtnThemeDot = document.getElementById("btn-theme-dot") as HTMLSpanElement;
const elBtnThemeLabel = document.getElementById("btn-theme-label") as HTMLSpanElement;
const elBtnRefresh = document.getElementById("btn-refresh") as HTMLButtonElement;
const elTocDrawer = document.getElementById("toc-drawer") as HTMLElement;
const elTocList = document.getElementById("toc-list") as HTMLElement;
const elMainScroll = document.getElementById("main-scroll") as HTMLElement;
const elStateBox = document.getElementById("state-box") as HTMLDivElement;
const elPreviewWrap = document.getElementById("preview-wrap") as HTMLDivElement;
const elFrontmatterBox = document.getElementById("frontmatter-box") as HTMLDetailsElement;
const elFrontmatterContent = document.getElementById("frontmatter-content") as HTMLPreElement;
const elPreviewContent = document.getElementById("preview-content") as HTMLElement;
const elRawWrap = document.getElementById("raw-wrap") as HTMLDivElement;
const elRawHighlight = document.getElementById("raw-highlight") as HTMLPreElement;
const elRawEditor = document.getElementById("raw-editor") as HTMLTextAreaElement;
const elPopover = document.getElementById("theme-popover") as HTMLElement;
const elBtnLocale = document.getElementById("btn-locale") as HTMLButtonElement;
const elBtnColorMode = document.getElementById("btn-color-mode") as HTMLButtonElement;
const elBtnPopoverClose = document.getElementById("btn-popover-close") as HTMLButtonElement;
const elBtnFontDec = document.getElementById("btn-font-dec") as HTMLButtonElement;
const elBtnFontInc = document.getElementById("btn-font-inc") as HTMLButtonElement;
const elFontReadout = document.getElementById("font-readout") as HTMLSpanElement;
const elBuiltinGrid = document.getElementById("builtin-theme-grid") as HTMLDivElement;
const elCustomThemeSelect = document.getElementById("custom-theme-select") as HTMLSelectElement;
const elPreviewThemeHint = document.getElementById("preview-theme-hint") as HTMLSpanElement;
const elBtnEditCustom = document.getElementById("btn-edit-custom") as HTMLButtonElement;
const elBtnDeleteCustom = document.getElementById("btn-delete-custom") as HTMLButtonElement;
const elRawThemeSelect = document.getElementById("raw-theme-select") as HTMLSelectElement;
const elBtnCloneTheme = document.getElementById("btn-clone-theme") as HTMLButtonElement;
const elBtnNewTheme = document.getElementById("btn-new-theme") as HTMLButtonElement;
const elBtnImportToggle = document.getElementById("btn-import-toggle") as HTMLButtonElement;
const elImportBox = document.getElementById("import-box") as HTMLDivElement;
const elImportFileInput = document.getElementById("import-file-input") as HTMLInputElement;
const elBtnImportFiles = document.getElementById("btn-import-files") as HTMLButtonElement;
const elImportPathInput = document.getElementById("import-path-input") as HTMLInputElement;
const elBtnImportPath = document.getElementById("btn-import-path") as HTMLButtonElement;
const elBtnCopyDir = document.getElementById("btn-copy-dir") as HTMLButtonElement;
const elBtnPauseToggle = document.getElementById("btn-pause-toggle") as HTMLButtonElement;
const elPauseBox = document.getElementById("pause-box") as HTMLDivElement;
const elPauseText = document.getElementById("pause-text") as HTMLDivElement;
const elBtnPauseSend = document.getElementById("btn-pause-send") as HTMLButtonElement;
const elLinkGithub = document.getElementById("link-github") as HTMLAnchorElement;
const elBtnCheckUpdate = document.getElementById("btn-check-update") as HTMLButtonElement;
const elVersionReadout = document.getElementById("version-readout") as HTMLDivElement;
const elCssDrawer = document.getElementById("css-drawer") as HTMLElement;
const elCssDrawerTitle = document.getElementById("css-drawer-title") as HTMLSpanElement;
const elCssSlugInput = document.getElementById("css-slug-input") as HTMLInputElement;
const elCssEditor = document.getElementById("css-editor") as HTMLTextAreaElement;
const elBtnCssCancel = document.getElementById("btn-css-cancel") as HTMLButtonElement;
const elBtnCssSave = document.getElementById("btn-css-save") as HTMLButtonElement;
const elSelectionBar = document.getElementById("selection-bar") as HTMLDivElement;
const elBtnSelComment = document.getElementById("btn-sel-comment") as HTMLButtonElement;
const elSelBarSep = document.getElementById("sel-bar-sep") as HTMLSpanElement;
const elBtnSelQuote = document.getElementById("btn-sel-quote") as HTMLButtonElement;
const elCommentPopover = document.getElementById("comment-popover") as HTMLElement;
const elCommentQuotePreview = document.getElementById("comment-quote-preview") as HTMLDivElement;
const elCommentInput = document.getElementById("comment-input") as HTMLTextAreaElement;
const elBtnCommentCancel = document.getElementById("btn-comment-cancel") as HTMLButtonElement;
const elBtnCommentAttach = document.getElementById("btn-comment-attach") as HTMLButtonElement;
const elBtnCommentSend = document.getElementById("btn-comment-send") as HTMLButtonElement;
const elContextMenu = document.getElementById("context-menu") as HTMLDivElement;
const elCtxCopy = document.getElementById("ctx-copy") as HTMLButtonElement;
const elCtxCopyPath = document.getElementById("ctx-copy-path") as HTMLButtonElement;
const elCtxCopyName = document.getElementById("ctx-copy-name") as HTMLButtonElement;
const elToast = document.getElementById("toast") as HTMLDivElement;

// Inject built-in themes between base.css and #agy-custom-theme-style
const builtinStyleEl = document.createElement("style");
builtinStyleEl.id = "agy-builtin-themes-style";
builtinStyleEl.textContent = buildBuiltinThemesCss();
elCustomStyle.parentNode?.insertBefore(builtinStyleEl, elCustomStyle);

const rawThemesStyleEl = document.createElement("style");
rawThemesStyleEl.id = "agy-raw-themes-style";
rawThemesStyleEl.textContent = buildRawThemesCss();
elCustomStyle.parentNode?.insertBefore(rawThemesStyleEl, elCustomStyle);

function getEffectiveLocale(): ResolvedLocale {
  const navLocale =
    typeof navigator !== "undefined"
      ? navigator.languages?.[0] || navigator.language || ""
      : "";
  return resolveLocale(
    isValidLocaleSetting(settings.locale) ? settings.locale : "auto",
    hostLocale,
    navLocale,
  );
}

function tr(key: MessageKey, vars?: Record<string, string | number>): string {
  return t(getEffectiveLocale(), key, vars);
}

function populateRawThemeSelect() {
  const prevValue = elRawThemeSelect.value;
  elRawThemeSelect.innerHTML = "";
  const followOpt = document.createElement("option");
  followOpt.value = "follow";
  followOpt.textContent = tr("rawThemeFollow");
  elRawThemeSelect.appendChild(followOpt);

  const lightGroup = document.createElement("optgroup");
  lightGroup.label = tr("rawGroupLight");
  const darkGroup = document.createElement("optgroup");
  darkGroup.label = tr("rawGroupDark");

  for (const theme of RAW_THEMES) {
    const opt = document.createElement("option");
    opt.value = theme.id;
    opt.textContent = theme.name;
    if (theme.mode === "light") {
      lightGroup.appendChild(opt);
    } else {
      darkGroup.appendChild(opt);
    }
  }
  elRawThemeSelect.appendChild(lightGroup);
  elRawThemeSelect.appendChild(darkGroup);
  if (prevValue) {
    elRawThemeSelect.value = prevValue;
  }
}

function applyLocaleToDom() {
  const locale = getEffectiveLocale();
  document.documentElement.lang = locale;

  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n as MessageKey;
    el.textContent = t(locale, key);
  });
  document.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => {
    const key = el.dataset.i18nTitle as MessageKey;
    el.title = t(locale, key);
  });
  document
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-i18n-placeholder]")
    .forEach((el) => {
      const key = el.dataset.i18nPlaceholder as MessageKey;
      el.placeholder = t(locale, key);
    });
  document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((el) => {
    const key = el.dataset.i18nAria as MessageKey;
    el.setAttribute("aria-label", t(locale, key));
  });

  // Pause guide with highlighted path
  elPauseText.textContent = "";
  elPauseText.appendChild(document.createTextNode(t(locale, "pauseGuideBefore")));
  const strong = document.createElement("strong");
  strong.textContent = "Customizations → Plugins → AGY MD Theme";
  elPauseText.appendChild(strong);
  elPauseText.appendChild(document.createTextNode(t(locale, "pauseGuideAfter")));

  // Locale toggle button
  const localeSetting = isValidLocaleSetting(settings.locale) ? settings.locale : "auto";
  if (localeSetting === "auto") {
    elBtnLocale.textContent = t(locale, "localeAuto");
  } else if (localeSetting === "zh-CN") {
    elBtnLocale.textContent = t(locale, "localeZh");
  } else {
    elBtnLocale.textContent = t(locale, "localeEn");
  }
  elBtnLocale.title = t(locale, "localeBtnTitle");

  // Color mode toggle button
  const modeLabels: Record<ColorMode, string> = {
    auto: t(locale, "colorModeAuto"),
    light: t(locale, "colorModeLight"),
    dark: t(locale, "colorModeDark"),
  };
  elBtnColorMode.textContent = modeLabels[settings.colorMode] ?? modeLabels.auto;
  elBtnColorMode.title = t(locale, "colorModeBtnTitle");

  // Dynamic UI labels
  populateRawThemeSelect();
  updateClearQuotesButton();
  if (drawerMode !== null) {
    elCssDrawerTitle.textContent =
      drawerMode === "edit"
        ? t(locale, "cssDrawerEditTitle")
        : t(locale, "cssDrawerCreateTitle");
  }
  elPreviewContent.querySelectorAll<HTMLButtonElement>(".md-copy-btn").forEach((btn) => {
    if (btn.dataset.copied !== "1") {
      btn.textContent = t(locale, "copyBtn");
    }
  });
  elTocList.querySelectorAll<HTMLElement>(".mp-toc-empty").forEach((el) => {
    el.textContent = t(locale, "tocEmpty");
  });
  renderUpdateUi();
}

function renderUpdateUi() {
  elVersionReadout.textContent = `v${serverVersion}`;
  if (isCheckingUpdate) {
    elBtnCheckUpdate.textContent = tr("checkingUpdate");
    elBtnCheckUpdate.disabled = true;
    elBtnCheckUpdate.classList.remove("mp-btn-primary");
    return;
  }
  if (isSendingUpdate) {
    elBtnCheckUpdate.textContent = tr("sendingBtn");
    elBtnCheckUpdate.disabled = true;
    return;
  }
  const shortCurrent = serverVersion.split("+")[0];
  const latest = updateInfo?.latestVersion ?? null;
  const hasUpdate = Boolean(
    updateInfo?.hasUpdate && latest && latest !== shortCurrent,
  );
  elBtnCheckUpdate.classList.toggle("mp-btn-primary", hasUpdate);
  elBtnCheckUpdate.disabled = false;
  elBtnCheckUpdate.textContent =
    hasUpdate && latest
      ? tr("updateToVersionBtn", { current: shortCurrent, latest })
      : tr("checkUpdateBtn");
  elBtnCheckUpdate.title = hasUpdate
    ? tr("updateToVersionTitle")
    : tr("checkUpdateTitle");
}

populateRawThemeSelect();

const marked = new Marked({
  gfm: true,
  breaks: false,
});

function showToast(message: string, durationMs = 2400) {
  elToast.textContent = message;
  elToast.classList.remove("hidden");
  if (toastTimer !== undefined) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    elToast.classList.add("hidden");
  }, durationMs);
}

function setStateMessage(message: string, isError = false) {
  elStateBox.textContent = message;
  elStateBox.classList.toggle("is-error", isError);
  elStateBox.classList.remove("hidden");
  elPreviewWrap.classList.add("hidden");
  elRawWrap.classList.add("hidden");
}

function getEffectiveColorMode(): "light" | "dark" {
  if (settings.colorMode === "light" || settings.colorMode === "dark") {
    return settings.colorMode;
  }
  const activeCustom = getActiveCustomTheme();
  if (activeCustom && (activeCustom.base === "light" || activeCustom.base === "dark")) {
    return activeCustom.base;
  }
  return hostTheme;
}

function getActiveCustomTheme(): CustomThemeEntry | null {
  if (!settings.themeId.startsWith("custom:")) return null;
  return customThemes.find((t) => t.id === settings.themeId) ?? null;
}

function getThemeDisplayInfo(): { label: string; accent: string } {
  const custom = getActiveCustomTheme();
  if (custom) {
    return { label: custom.name, accent: "var(--md-h1-fg)" };
  }
  const builtin = getBuiltinTheme(settings.themeId);
  const mode = getEffectiveColorMode();
  return { label: builtin.name, accent: builtin.swatches[mode][1] };
}

function applyThemeToDocument(overrideCustomCss?: string) {
  const mode = getEffectiveColorMode();
  const root = document.documentElement;
  root.setAttribute("data-color-mode", mode);
  root.style.setProperty("--md-font-size", `${settings.fontSize}px`);
  root.style.setProperty(
    "--md-content-max-width",
    WIDTH_MAP[settings.contentWidth] ?? WIDTH_MAP.normal,
  );

  if (overrideCustomCss !== undefined) {
    root.setAttribute("data-theme", "custom");
    if (isTyporaStyleCss(overrideCustomCss)) {
      root.setAttribute("data-custom-compat", "typora");
    } else {
      root.removeAttribute("data-custom-compat");
    }
    elCustomStyle.textContent = scopeCustomCssForPreview(overrideCustomCss);
  } else {
    const custom = getActiveCustomTheme();
    if (custom) {
      root.setAttribute("data-theme", "custom");
      if (custom.compat === "typora" || isTyporaStyleCss(custom.css)) {
        root.setAttribute("data-custom-compat", "typora");
      } else {
        root.removeAttribute("data-custom-compat");
      }
      elCustomStyle.textContent = scopeCustomCssForPreview(custom.css);
    } else {
      const id = isBuiltinThemeId(settings.themeId) ? settings.themeId : "cobalt";
      root.setAttribute("data-theme", id);
      root.removeAttribute("data-custom-compat");
      elCustomStyle.textContent = "";
    }
  }

  const rawThemeId = isValidRawThemeId(settings.rawThemeId)
    ? settings.rawThemeId
    : "follow";
  elRawWrap.setAttribute("data-raw-theme", rawThemeId);

  const info = getThemeDisplayInfo();
  elBtnThemeLabel.textContent = info.label;
  elBtnThemeDot.style.background = info.accent;
  elFontReadout.textContent = `${settings.fontSize}px`;

  applyLocaleToDom();
  elRawThemeSelect.value = rawThemeId;

  // Update active states in width buttons
  document.querySelectorAll<HTMLButtonElement>("[data-width]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.width === settings.contentWidth);
  });

  renderThemeLists();
}

function renderThemeLists() {
  const mode = getEffectiveColorMode();

  elBuiltinGrid.innerHTML = "";
  for (const theme of BUILTIN_THEMES) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "mp-theme-card";
    if (settings.themeId === theme.id) {
      card.classList.add("active");
    }

    const top = document.createElement("div");
    top.className = "mp-theme-card-top";

    const name = document.createElement("span");
    name.className = "mp-theme-card-name";
    name.textContent = theme.name;
    top.appendChild(name);

    const swatches = document.createElement("span");
    swatches.className = "mp-theme-swatches";
    for (const color of theme.swatches[mode]) {
      const dot = document.createElement("span");
      dot.className = "mp-swatch";
      dot.style.background = color;
      swatches.appendChild(dot);
    }
    top.appendChild(swatches);
    card.appendChild(top);

    const desc = document.createElement("span");
    desc.className = "mp-theme-card-desc";
    desc.textContent =
      getEffectiveLocale() === "en" ? theme.summaryEn : theme.summary;
    card.appendChild(desc);

    card.addEventListener("click", () => {
      updateSettings({ themeId: theme.id });
    });
    elBuiltinGrid.appendChild(card);
  }

  elCustomThemeSelect.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent =
    customThemes.length > 0
      ? tr("customThemePlaceholder", { count: customThemes.length })
      : tr("customThemeEmpty");
  elCustomThemeSelect.appendChild(placeholder);

  for (const theme of customThemes) {
    const opt = document.createElement("option");
    opt.value = theme.id;
    opt.textContent = theme.name;
    elCustomThemeSelect.appendChild(opt);
  }

  const activeCustom = getActiveCustomTheme();
  elCustomThemeSelect.value = activeCustom ? activeCustom.id : "";

  elBtnEditCustom.classList.toggle("hidden", activeCustom === null);
  elBtnDeleteCustom.classList.toggle("hidden", activeCustom === null);
  elPreviewThemeHint.textContent = activeCustom
    ? tr("previewThemeCustom", { fileName: activeCustom.fileName })
    : tr("previewThemeBuiltin");
}

function suggestUniqueSlug(base: string): string {
  const clean = base.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/^-+/, "") || "custom";
  const taken = new Set(customThemes.map((t) => t.slug.toLowerCase()));
  if (!taken.has(clean.toLowerCase())) return clean;
  for (let i = 2; i < 100; i++) {
    const candidate = `${clean}-${i}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
  return `${clean}-${Date.now()}`;
}

function openCssDrawer(mode: "create" | "edit", slug: string, css: string) {
  drawerMode = mode;
  elPopover.classList.add("hidden");
  elBtnTheme.setAttribute("aria-expanded", "false");
  elCssDrawerTitle.textContent =
    mode === "edit" ? tr("cssDrawerEditTitle") : tr("cssDrawerCreateTitle");
  elCssSlugInput.value = slug;
  elCssSlugInput.disabled = mode === "edit";
  elCssEditor.value = css;
  elCssDrawer.classList.remove("hidden");
  elAppRoot.classList.add("has-css-drawer");
  applyThemeToDocument(css);
  elCssEditor.focus();
}

function closeCssDrawer() {
  if (cssPreviewTimer !== undefined) {
    window.clearTimeout(cssPreviewTimer);
    cssPreviewTimer = undefined;
  }
  drawerMode = null;
  elCssDrawer.classList.add("hidden");
  elAppRoot.classList.remove("has-css-drawer");
  applyThemeToDocument();
}

function setPopoverOpen(open: boolean) {
  elPopover.classList.toggle("hidden", !open);
  elBtnTheme.setAttribute("aria-expanded", String(open));
}

function decodeBase64Utf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8").decode(bytes);
}

function extractFrontmatter(raw: string): { frontmatter: string | null; body: string } {
  const match = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return { frontmatter: null, body: raw };
  }
  return {
    frontmatter: match[1].trim(),
    body: raw.slice(match[0].length),
  };
}

function makeSlug(text: string, used: Map<string, number>): string {
  const base =
    text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "section";
  const count = used.get(base) ?? 0;
  used.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

function updateDirty(dirty: boolean) {
  isDirty = dirty;
  elDirtyDot.classList.toggle("hidden", !dirty);
  elBtnSave.disabled = !dirty;
}

function syncWriteControls() {
  elRawEditor.readOnly = !canWrite;
  const showSave = currentMode === "raw" && canWrite;
  elBtnSave.classList.toggle("hidden", !showSave);
  elBtnSave.disabled = !isDirty;
}

function highlightCodeSnippet(code: string, lang: string): string | null {
  if (!lang || !hljs.getLanguage(lang)) return null;
  return hljs.highlight(code, { language: lang }).value;
}

function syncRawHighlightScroll() {
  elRawHighlight.scrollTop = elRawEditor.scrollTop;
  elRawHighlight.scrollLeft = elRawEditor.scrollLeft;
}

function renderRawHighlight(text: string) {
  elRawHighlight.innerHTML = highlightMarkdownSource(text, highlightCodeSnippet);
  syncRawHighlightScroll();
}

function setMode(mode: "preview" | "raw") {
  currentMode = mode;
  const isPreview = mode === "preview";
  elBtnPreview.classList.toggle("active", isPreview);
  elBtnPreview.setAttribute("aria-selected", String(isPreview));
  elBtnRaw.classList.toggle("active", !isPreview);
  elBtnRaw.setAttribute("aria-selected", String(!isPreview));

  if (loadedUri !== null) {
    elStateBox.classList.add("hidden");
    elPreviewWrap.classList.toggle("hidden", !isPreview);
    elRawWrap.classList.toggle("hidden", isPreview);
    if (isPreview) {
      renderMarkdown(elRawEditor.value);
    } else {
      renderRawHighlight(elRawEditor.value);
    }
  }
  syncWriteControls();
}

function applyHostContext(ctx: Record<string, unknown> | undefined) {
  if (!ctx) return;
  const theme = ctx.theme === "dark" ? "dark" : ctx.theme === "light" ? "light" : null;
  if (theme) {
    hostTheme = theme;
    applyDocumentTheme(theme);
  }
  if (typeof ctx.locale === "string" && ctx.locale.trim()) {
    hostLocale = ctx.locale.trim();
  }
  const styles = ctx.styles as { variables?: Record<string, string | undefined> } | undefined;
  if (styles?.variables) {
    applyHostStyleVariables(
      styles.variables as Parameters<typeof applyHostStyleVariables>[0],
    );
  }
  const resMeta = ctx["com.google.antigravity/resources"] as { write?: boolean } | undefined;
  if (typeof resMeta?.write === "boolean") {
    canWrite = resMeta.write;
    syncWriteControls();
  }
  if (drawerMode === null) {
    applyThemeToDocument();
  }
}

function transformGithubAlerts() {
  const blockquotes = Array.from(elPreviewContent.querySelectorAll("blockquote"));
  for (const bq of blockquotes) {
    const firstP = bq.firstElementChild;
    if (!firstP || firstP.tagName !== "P") continue;
    const rawHtml = firstP.innerHTML;
    const match = rawHtml.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\s*<br\s*\/?>|\s*\n|\s*$)/i);
    if (!match) continue;
    const kind = match[1].toUpperCase();
    const def = ALERT_DEFS[kind];
    if (!def) continue;

    const restHtml = rawHtml.slice(match[0].length);
    const alertDiv = document.createElement("div");
    alertDiv.className = `md-alert ${def.cls}`;

    const title = document.createElement("p");
    title.className = "md-alert-title";
    title.innerHTML = `${def.icon}<span>${def.label}</span>`;
    alertDiv.appendChild(title);

    if (restHtml.trim()) {
      const p = document.createElement("p");
      p.innerHTML = restHtml;
      alertDiv.appendChild(p);
    }

    let next = firstP.nextElementSibling;
    while (next) {
      const clone = next.cloneNode(true);
      alertDiv.appendChild(clone);
      next = next.nextElementSibling;
    }

    bq.replaceWith(alertDiv);
  }
}

function buildTocAndIds() {
  elTocList.innerHTML = "";
  const headings = Array.from(
    elPreviewContent.querySelectorAll("h1, h2, h3, h4, h5, h6"),
  ) as HTMLHeadingElement[];

  if (headings.length === 0) {
    const empty = document.createElement("div");
    empty.className = "mp-toc-empty";
    empty.textContent = tr("tocEmpty");
    elTocList.appendChild(empty);
    return;
  }

  const used = new Map<string, number>();
  for (const h of headings) {
    const text = (h.textContent ?? "").trim();
    const id = makeSlug(text, used);
    h.id = id;
    const level = Number(h.tagName.slice(1));
    const link = document.createElement("a");
    link.href = `#${encodeURIComponent(id)}`;
    link.className = `mp-toc-item mp-toc-level-${level}`;
    link.textContent = text || tr("tocUntitled");
    link.title = text;
    link.addEventListener("click", (e) => {
      e.preventDefault();
      h.scrollIntoView({ behavior: "smooth", block: "start" });
      if (window.innerWidth <= 640) {
        elTocDrawer.classList.add("hidden");
        elBtnToc.classList.remove("active");
      }
    });
    elTocList.appendChild(link);
  }
}

function enhanceCodeBlocks() {
  const pres = Array.from(elPreviewContent.querySelectorAll("pre"));
  for (const pre of pres) {
    const code = pre.querySelector("code");
    if (code) {
      const langClass = Array.from(code.classList).find((c) => c.startsWith("language-"));
      const lang = langClass ? langClass.slice("language-".length).toLowerCase() : "";
      if (lang && hljs.getLanguage(lang)) {
        try {
          code.innerHTML = hljs.highlight(code.textContent ?? "", { language: lang }).value;
          code.classList.add("hljs");
        } catch {
          // leave unhighlighted
        }
      }
    }

    const wrapper = document.createElement("div");
    wrapper.className = "md-code-block";
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "md-copy-btn";
    btn.textContent = tr("copyBtn");
    btn.addEventListener("click", async () => {
      const text = code?.textContent ?? pre.textContent ?? "";
      const ok = await copyTextToClipboard(text);
      if (ok) {
        btn.dataset.copied = "1";
        btn.textContent = tr("copiedBtn");
        window.setTimeout(() => {
          delete btn.dataset.copied;
          btn.textContent = tr("copyBtn");
        }, 1500);
      } else {
        showToast(tr("toastClipboardError"));
      }
    });
    wrapper.appendChild(btn);
  }
}

function wrapTables() {
  const tables = Array.from(elPreviewContent.querySelectorAll("table"));
  for (const table of tables) {
    const parent = table.parentElement;
    if (parent?.classList.contains("md-table-wrap")) continue;
    const wrap = document.createElement("div");
    wrap.className = "md-table-wrap";
    table.parentNode?.insertBefore(wrap, table);
    wrap.appendChild(table);
  }
}

function wrapHeadingSpans() {
  const headings = Array.from(
    elPreviewContent.querySelectorAll("h1, h2, h3, h4, h5, h6"),
  ) as HTMLHeadingElement[];
  for (const h of headings) {
    if (
      h.childElementCount === 1 &&
      h.childNodes.length === 1 &&
      (h.firstElementChild?.tagName === "SPAN" || h.firstElementChild?.tagName === "A")
    ) {
      continue;
    }
    const span = document.createElement("span");
    while (h.firstChild) {
      span.appendChild(h.firstChild);
    }
    h.appendChild(span);
  }
}

function renderMarkdown(raw: string) {
  const { frontmatter, body } = extractFrontmatter(raw);

  if (frontmatter !== null) {
    elFrontmatterContent.textContent = frontmatter;
    elFrontmatterBox.classList.remove("hidden");
  } else {
    elFrontmatterBox.classList.add("hidden");
    elFrontmatterBox.open = false;
  }

  if (!body.trim() && frontmatter === null) {
    elPreviewContent.innerHTML = `<p style="color:var(--md-muted)">${tr("emptyFile")}</p>`;
    elTocList.innerHTML = `<div class="mp-toc-empty">${tr("tocEmpty")}</div>`;
    return;
  }

  const html = marked.parse(body) as string;
  const clean = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ["target"],
    ALLOWED_URI_REGEXP:
      /^(?:(?:https?|mailto|tel|file):|data:image\/|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  });
  elPreviewContent.innerHTML = clean;

  transformGithubAlerts();
  enhanceCodeBlocks();
  wrapTables();
  wrapHeadingSpans();
  buildTocAndIds();
  hydrateLocalImages();
}

function hydrateLocalImages() {
  const gen = ++imageHydrateGen;
  const imgs = Array.from(elPreviewContent.querySelectorAll<HTMLImageElement>("img[src]"));
  if (imgs.length === 0) return;

  const fileKey = resolvedLocalPath || currentFile?.uri || currentFile?.name || "";
  const normalized = originalText.replace(/\r\n/g, "\n");
  const pendingByKey = new Map<string, HTMLImageElement[]>();

  for (const img of imgs) {
    const rawSrc = img.getAttribute("src")?.trim() ?? "";
    if (!rawSrc || /^(?:https?:|data:|blob:|\/\/)/i.test(rawSrc)) {
      continue;
    }
    const cacheKey = `${fileKey}::${rawSrc}`;
    const cached = localImageCache.get(cacheKey);
    if (cached) {
      img.src = cached;
      continue;
    }
    const list = pendingByKey.get(cacheKey) ?? [];
    list.push(img);
    pendingByKey.set(cacheKey, list);
  }

  for (const [cacheKey, elements] of pendingByKey.entries()) {
    const rawSrc = elements[0]?.getAttribute("src")?.trim() ?? "";
    if (!rawSrc) continue;
    void (async () => {
      try {
        await connectPromise;
        const res = await app.callServerTool({
          name: "read_local_image",
          arguments: {
            src: rawSrc,
            currentFilePath: resolvedLocalPath ?? undefined,
            currentFileName: currentFile?.name,
            currentSample: normalized.slice(0, 512),
            currentLength: normalized.length,
          },
        });
        const sc = res.structuredContent as { dataUrl?: string | null } | undefined;
        const dataUrl = typeof sc?.dataUrl === "string" && sc.dataUrl ? sc.dataUrl : null;
        if (!dataUrl) return;
        localImageCache.set(cacheKey, dataUrl);
        if (gen !== imageHydrateGen) return;
        for (const el of elements) {
          if (el.isConnected) {
            el.src = dataUrl;
          }
        }
      } catch {
        // leave image unresolved if server tool fails
      }
    })();
  }
}

const app = new App({ name: "AGY MD Theme", version: APP_VERSION }, {});
let resolveConnected: () => void;
const connectPromise = new Promise<void>((resolve) => {
  resolveConnected = resolve;
});

async function persistSettings(patch: Partial<ThemeSettings>) {
  try {
    await connectPromise;
    const res = await app.callServerTool({
      name: "save_settings",
      arguments: patch,
    });
    const sc = res.structuredContent as { settings?: ThemeSettings } | undefined;
    if (sc?.settings) {
      settings = sc.settings;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast(tr("toastSaveSettingsFail", { msg }), 3200);
  }
}

function updateSettings(patch: Partial<ThemeSettings>, debounceMs = 0) {
  settings = { ...settings, ...patch };
  applyThemeToDocument();
  if (debounceMs > 0) {
    if (fontSaveTimer !== undefined) {
      window.clearTimeout(fontSaveTimer);
    }
    fontSaveTimer = window.setTimeout(() => {
      fontSaveTimer = undefined;
      void persistSettings(patch);
    }, debounceMs);
  } else {
    void persistSettings(patch);
  }
}

async function loadThemeState() {
  try {
    await connectPromise;
    const res = await app.callServerTool({
      name: "get_theme_state",
      arguments: {},
    });
    const sc = res.structuredContent as
      | {
          version?: string;
          settings?: ThemeSettings;
          customThemes?: CustomThemeEntry[];
          themesDir?: string;
        }
      | undefined;
    if (sc?.version) serverVersion = sc.version;
    if (sc?.themesDir) themesDir = sc.themesDir;
    if (Array.isArray(sc?.customThemes)) customThemes = sc.customThemes;
    if (sc?.settings) settings = sc.settings;
    if (drawerMode === null) {
      applyThemeToDocument();
    }
  } catch {
    applyThemeToDocument();
  }
}

async function saveCustomTheme() {
  const slug = elCssSlugInput.value.trim();
  const css = elCssEditor.value;
  if (!SLUG_RE.test(slug)) {
    showToast(tr("toastInvalidSlug"), 3200);
    elCssSlugInput.focus();
    return;
  }

  elBtnCssSave.disabled = true;
  elBtnCssSave.textContent = tr("savingBtn");
  try {
    await connectPromise;
    const res = await app.callServerTool({
      name: "save_custom_theme",
      arguments: { slug, css },
    });
    const sc = res.structuredContent as
      | { theme?: CustomThemeEntry | null; customThemes?: CustomThemeEntry[] }
      | undefined;
    if (Array.isArray(sc?.customThemes)) {
      customThemes = sc.customThemes;
    }
    const newId = `custom:${slug}`;
    settings = { ...settings, themeId: newId };
    await persistSettings({ themeId: newId });
    closeCssDrawer();
    showToast(tr("toastSavedCustomTheme", { slug }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast(tr("toastSaveCustomThemeFail", { msg }), 3600);
  } finally {
    elBtnCssSave.disabled = false;
    elBtnCssSave.textContent = tr("cssSaveBtn");
  }
}

async function deleteCustomTheme(theme: CustomThemeEntry) {
  if (
    !window.confirm(
      tr("confirmDeleteTheme", { name: theme.name, fileName: theme.fileName }),
    )
  ) {
    return;
  }
  try {
    await connectPromise;
    const res = await app.callServerTool({
      name: "delete_custom_theme",
      arguments: { slug: theme.slug },
    });
    const sc = res.structuredContent as
      | { settings?: ThemeSettings; customThemes?: CustomThemeEntry[] }
      | undefined;
    if (Array.isArray(sc?.customThemes)) customThemes = sc.customThemes;
    if (sc?.settings) settings = sc.settings;
    applyThemeToDocument();
    showToast(tr("toastDeletedTheme", { fileName: theme.fileName }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast(tr("toastDeleteThemeFail", { msg }), 3200);
  }
}

async function readResourceText(uri: string): Promise<string> {
  const result = await app.request(
    { method: "resources/read", params: { uri } },
    ReadResourceResultSchema,
  );
  const entry = result.contents?.[0];
  if (!entry) {
    throw new Error(tr("errEmptyResource"));
  }
  if (typeof entry.blob === "string") {
    return decodeBase64Utf8(entry.blob);
  }
  if (typeof entry.text === "string") {
    return entry.text;
  }
  throw new Error(tr("errInvalidResource"));
}

async function subscribeToResource(uri: string) {
  if (subscribedUri === uri) return;
  if (subscribedUri) {
    const prevUri = subscribedUri;
    try {
      await app.request(
        { method: "resources/unsubscribe", params: { uri: prevUri } },
        EmptyResultSchema,
      );
    } catch {
      // Host may not implement resource unsubscribe
    }
  }
  subscribedUri = uri;
  try {
    await app.request(
      { method: "resources/subscribe", params: { uri } },
      EmptyResultSchema,
    );
  } catch {
    // Host may not implement resource subscribe; polling covers updates
  }
}

async function syncCurrentFileSilently() {
  if (
    !currentFile?.resourceUri ||
    loadedUri !== currentFile.resourceUri ||
    isSyncingFile ||
    document.hidden
  ) {
    return;
  }
  const uri = currentFile.resourceUri;
  isSyncingFile = true;
  try {
    await connectPromise;
    const text = await readResourceText(uri);
    if (currentFile?.resourceUri !== uri) return;
    if (text === originalText) {
      lastNotifiedExternalText = null;
      return;
    }
    if (isDirty) {
      if (lastNotifiedExternalText !== text) {
        lastNotifiedExternalText = text;
        showToast(tr("toastExternalUpdated"), 3600);
      }
      return;
    }
    lastNotifiedExternalText = null;
    originalText = text;
    elRawEditor.value = text;
    if (currentMode === "preview") {
      const scrollTop = elMainScroll.scrollTop;
      renderMarkdown(text);
      elMainScroll.scrollTop = scrollTop;
    } else {
      renderRawHighlight(text);
    }
  } catch {
    // Ignore transient sync errors to avoid disrupting reading
  } finally {
    isSyncingFile = false;
  }
}

function ensureFileSyncLoop() {
  if (fileSyncTimer !== undefined) return;
  fileSyncTimer = window.setInterval(() => {
    void syncCurrentFileSilently();
  }, FILE_SYNC_INTERVAL_MS);
}

async function loadFile(file: FilePayload, force = false) {
  const uri = file.resourceUri;
  const name = file.name || "Markdown";
  elFileName.textContent = name;
  elFileName.title = name;
  currentFile = file;

  if (!uri) {
    setStateMessage(tr("stateNoResourceUri"), true);
    return;
  }
  if (!force && loadedUri === uri) {
    void syncCurrentFileSilently();
    return;
  }

  setStateMessage(tr("stateLoadingFile"));
  try {
    await connectPromise;
    const text = await readResourceText(uri);

    closeCommentPopover(true);
    hideSelectionBar();
    loadedUri = uri;
    originalText = text;
    lastNotifiedExternalText = null;
    resolvedLocalPath = null;
    if (
      currentFile?.path &&
      (/^[a-zA-Z]:[\\/]/.test(currentFile.path) || /^\/[^/]/.test(currentFile.path))
    ) {
      resolvedLocalPath = currentFile.path;
    } else if (currentFile?.uri && /^file:\/\//i.test(currentFile.uri)) {
      try {
        resolvedLocalPath = decodeURIComponent(new URL(currentFile.uri).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
      } catch {
        // ignore
      }
    }
    elRawEditor.value = text;
    renderRawHighlight(text);
    updateDirty(false);

    renderMarkdown(text);
    elStateBox.classList.add("hidden");
    elPreviewWrap.classList.toggle("hidden", currentMode !== "preview");
    elRawWrap.classList.toggle("hidden", currentMode !== "raw");
    syncWriteControls();
    ensureFileSyncLoop();
    void subscribeToResource(uri);
    if (!resolvedLocalPath && currentFile?.name) {
      void resolveCurrentFilePathOnServer(currentFile.name, text);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    setStateMessage(tr("stateReadError", { msg }), true);
  }
}

async function saveFile() {
  if (!canWrite || !currentFile?.resourceUri) return;
  const uri = currentFile.resourceUri;
  const text = elRawEditor.value;
  elBtnSave.disabled = true;
  elBtnSave.textContent = tr("savingBtn");
  try {
    await app.request(
      { method: "com.google.antigravity/resources/write", params: { uri, text } },
      WriteResourceResultSchema,
    );
    originalText = text;
    updateDirty(false);
    showToast(tr("toastSaved"));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast(tr("toastSaveFail", { msg }), 3500);
    elBtnSave.disabled = false;
  } finally {
    elBtnSave.textContent = tr("saveBtn");
  }
}

// Toolbar & Panel Events
elBtnToc.addEventListener("click", () => {
  const hidden = elTocDrawer.classList.toggle("hidden");
  elBtnToc.classList.toggle("active", !hidden);
});

elBtnPreview.addEventListener("click", () => setMode("preview"));
elBtnRaw.addEventListener("click", () => setMode("raw"));

elBtnSave.addEventListener("click", () => {
  void saveFile();
});

elBtnTheme.addEventListener("click", (e) => {
  e.stopPropagation();
  const willOpen = elPopover.classList.contains("hidden");
  setPopoverOpen(willOpen);
});

elBtnPopoverClose.addEventListener("click", () => setPopoverOpen(false));

document.addEventListener("click", (e) => {
  if (elPopover.classList.contains("hidden")) return;
  const target = e.target as Node | null;
  if (!target) return;
  if (elPopover.contains(target) || elBtnTheme.contains(target)) return;
  setPopoverOpen(false);
});

elBtnLocale.addEventListener("click", () => {
  const order: LocaleSetting[] = ["auto", "zh-CN", "en"];
  const current = isValidLocaleSetting(settings.locale) ? settings.locale : "auto";
  const idx = order.indexOf(current);
  const next = order[(idx + 1) % order.length];
  updateSettings({ locale: next });
});

elBtnColorMode.addEventListener("click", () => {
  const order: ColorMode[] = ["auto", "light", "dark"];
  const idx = order.indexOf(settings.colorMode);
  const next = order[(idx + 1) % order.length];
  updateSettings({ colorMode: next });
});

document.querySelectorAll<HTMLButtonElement>("[data-width]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const width = btn.dataset.width as ContentWidth;
    if (width === "narrow" || width === "normal" || width === "wide" || width === "full") {
      updateSettings({ contentWidth: width });
    }
  });
});

elCustomThemeSelect.addEventListener("change", () => {
  const nextId = elCustomThemeSelect.value;
  if (nextId) {
    updateSettings({ themeId: nextId });
  }
});

elBtnEditCustom.addEventListener("click", () => {
  const active = getActiveCustomTheme();
  if (active) {
    openCssDrawer("edit", active.slug, active.css);
  }
});

elBtnDeleteCustom.addEventListener("click", () => {
  const active = getActiveCustomTheme();
  if (active) {
    void deleteCustomTheme(active);
  }
});

elRawThemeSelect.addEventListener("change", () => {
  const nextId = elRawThemeSelect.value;
  if (isValidRawThemeId(nextId)) {
    updateSettings({ rawThemeId: nextId });
  }
});

elBtnFontDec.addEventListener("click", () => {
  const next = Math.max(FONT_MIN, settings.fontSize - 1);
  updateSettings({ fontSize: next }, 250);
});

elBtnFontInc.addEventListener("click", () => {
  const next = Math.min(FONT_MAX, settings.fontSize + 1);
  updateSettings({ fontSize: next }, 250);
});

elBtnCloneTheme.addEventListener("click", () => {
  const activeCustom = getActiveCustomTheme();
  if (activeCustom) {
    const slug = suggestUniqueSlug(`${activeCustom.slug}-copy`);
    const clonedCss = activeCustom.css.replace(
      /\/\*\s*@name\s*:\s*([^\r\n*]+?)\s*\*\//i,
      `/* @name: ${activeCustom.name} Copy */`,
    );
    openCssDrawer("create", slug, clonedCss);
    return;
  }
  const base = getBuiltinTheme(settings.themeId);
  const slug = suggestUniqueSlug(`my-${base.id}`);
  openCssDrawer(
    "create",
    slug,
    generateCustomThemeTemplate(base.id, `My ${base.name}`),
  );
});

elBtnNewTheme.addEventListener("click", () => {
  const slug = suggestUniqueSlug("custom-theme");
  openCssDrawer(
    "create",
    slug,
    generateCustomThemeTemplate(null, "My Custom Theme"),
  );
});

elBtnImportToggle.addEventListener("click", () => {
  elImportBox.classList.toggle("hidden");
  if (!elImportBox.classList.contains("hidden")) {
    elImportPathInput.focus();
  }
});

async function handleImportResult(res: { structuredContent?: unknown }) {
  const sc = res.structuredContent as
    | {
        imported?: Array<{ slug: string; name: string; fileName: string }>;
        skipped?: Array<{ fileName: string; reason: string }>;
        customThemes?: CustomThemeEntry[];
      }
    | undefined;
  const imported = Array.isArray(sc?.imported) ? sc.imported : [];
  const skipped = Array.isArray(sc?.skipped) ? sc.skipped : [];
  if (Array.isArray(sc?.customThemes)) {
    customThemes = sc.customThemes;
  }
  if (imported.length > 0) {
    const firstId = `custom:${imported[0].slug}`;
    settings = { ...settings, themeId: firstId };
    applyThemeToDocument();
    await persistSettings({ themeId: firstId });
    elImportPathInput.value = "";
    elImportBox.classList.add("hidden");
  } else {
    renderThemeLists();
  }
  const msgParts: string[] = [tr("toastImportedCount", { count: imported.length })];
  if (skipped.length > 0) {
    msgParts.push(tr("toastSkippedCount", { count: skipped.length }));
  }
  showToast(msgParts.join(getEffectiveLocale() === "en" ? ", " : "，"), 3200);
}

elBtnImportFiles.addEventListener("click", () => {
  elImportFileInput.value = "";
  elImportFileInput.click();
});

elImportFileInput.addEventListener("change", async () => {
  const files = Array.from(elImportFileInput.files ?? []);
  if (files.length === 0) return;
  elBtnImportFiles.disabled = true;
  elBtnImportFiles.textContent = tr("importingBtn");
  try {
    const payload = await Promise.all(
      files.map(async (f) => ({
        fileName: f.name,
        css: await f.text(),
      })),
    );
    await connectPromise;
    const res = await app.callServerTool({
      name: "import_theme_files",
      arguments: { files: payload },
    });
    await handleImportResult(res);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast(tr("toastImportFail", { msg }), 3600);
  } finally {
    elBtnImportFiles.disabled = false;
    elBtnImportFiles.textContent = tr("importFilesBtn");
  }
});

async function runImportFromPath() {
  const sourcePath = elImportPathInput.value.trim();
  if (!sourcePath) {
    showToast(tr("toastInputPathFirst"), 2600);
    elImportPathInput.focus();
    return;
  }
  elBtnImportPath.disabled = true;
  elBtnImportPath.textContent = tr("importingBtn");
  try {
    await connectPromise;
    const res = await app.callServerTool({
      name: "import_themes_from_path",
      arguments: { sourcePath },
    });
    await handleImportResult(res);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast(tr("toastImportFail", { msg }), 3600);
  } finally {
    elBtnImportPath.disabled = false;
    elBtnImportPath.textContent = tr("importPathBtn");
  }
}

elBtnImportPath.addEventListener("click", () => {
  void runImportFromPath();
});

elImportPathInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    void runImportFromPath();
  }
});

elBtnCopyDir.addEventListener("click", async () => {
  if (!themesDir) return;
  const ok = await copyTextToClipboard(themesDir);
  showToast(ok ? tr("toastCopiedDir") : tr("toastClipboardError"));
});

elLinkGithub.addEventListener("click", (e) => {
  e.preventDefault();
  void app.openLink({ url: REPO_URL }).catch(() => {
    showToast(tr("toastOpenLinkFail", { href: REPO_URL }));
  });
});

async function checkForUpdates() {
  if (isCheckingUpdate || isSendingUpdate) return;
  isCheckingUpdate = true;
  renderUpdateUi();
  try {
    await connectPromise;
    const res = await app.callServerTool({
      name: "check_for_updates",
      arguments: {},
    });
    const sc = res.structuredContent as
      | (UpdateInfo & { error?: string })
      | undefined;
    if (sc) {
      updateInfo = {
        currentVersion: sc.currentVersion || serverVersion,
        latestVersion: sc.latestVersion ?? null,
        hasUpdate: Boolean(sc.hasUpdate),
        releaseUrl: sc.releaseUrl || `${REPO_URL}/releases`,
        downloadUrl: sc.downloadUrl ?? null,
      };
    }
    isCheckingUpdate = false;
    renderUpdateUi();
    if (sc?.error) {
      showToast(tr("toastUpdateCheckFail"), 3200);
    } else if (sc?.hasUpdate && sc.latestVersion) {
      showToast(tr("toastUpdateFound", { latest: sc.latestVersion }), 3200);
    } else {
      showToast(tr("toastUpToDate", { version: serverVersion }), 2400);
    }
  } catch {
    isCheckingUpdate = false;
    renderUpdateUi();
    showToast(tr("toastUpdateCheckFail"), 3200);
  }
}

async function triggerAgentUpdate() {
  const latest = updateInfo?.latestVersion;
  if (!latest) return;
  const releaseUrl = updateInfo?.releaseUrl || `${REPO_URL}/releases`;
  const targetUrl = updateInfo?.downloadUrl || releaseUrl;
  if (!canSendMessage) {
    void app.openLink({ url: releaseUrl }).catch(() => {
      showToast(tr("toastOpenLinkFail", { href: releaseUrl }));
    });
    return;
  }
  isSendingUpdate = true;
  renderUpdateUi();
  try {
    await connectPromise;
    const res = await app.sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: tr("updateAgentMessage", { latest, url: targetUrl }),
        },
      ],
    });
    if (!res?.isError) {
      updateInfo = null;
      setPopoverOpen(false);
      showToast(tr("toastUpdateSent"), 3600);
    } else {
      void app.openLink({ url: releaseUrl }).catch(() => {});
      showToast(tr("toastUpdateSendFail"), 3600);
    }
  } catch {
    void app.openLink({ url: releaseUrl }).catch(() => {});
    showToast(tr("toastUpdateSendFail"), 3600);
  } finally {
    isSendingUpdate = false;
    renderUpdateUi();
  }
}

elBtnCheckUpdate.addEventListener("click", () => {
  const shortCurrent = serverVersion.split("+")[0];
  if (
    updateInfo?.hasUpdate &&
    updateInfo.latestVersion &&
    updateInfo.latestVersion !== shortCurrent
  ) {
    void triggerAgentUpdate();
    return;
  }
  void checkForUpdates();
});

elBtnPauseToggle.addEventListener("click", () => {
  elPauseBox.classList.toggle("hidden");
});

elBtnPauseSend.addEventListener("click", async () => {
  elBtnPauseSend.disabled = true;
  elBtnPauseSend.textContent = tr("sendingBtn");
  try {
    await connectPromise;
    const res = await app.sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: tr("pauseMessage"),
        },
      ],
    });
    if (!res?.isError) {
      elPauseBox.classList.add("hidden");
      setPopoverOpen(false);
      showToast(tr("toastPauseSent"), 3600);
    } else {
      showToast(tr("toastPauseManual"), 4000);
    }
  } catch {
    showToast(tr("toastPauseManual"), 4000);
  } finally {
    elBtnPauseSend.disabled = false;
    elBtnPauseSend.textContent = tr("pauseSendBtn");
  }
});

elBtnCssCancel.addEventListener("click", () => closeCssDrawer());
elBtnCssSave.addEventListener("click", () => {
  void saveCustomTheme();
});

elCssEditor.addEventListener("input", () => {
  if (cssPreviewTimer !== undefined) {
    window.clearTimeout(cssPreviewTimer);
  }
  cssPreviewTimer = window.setTimeout(() => {
    cssPreviewTimer = undefined;
    applyThemeToDocument(elCssEditor.value);
  }, 120);
});

elCssEditor.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const start = elCssEditor.selectionStart;
    const end = elCssEditor.selectionEnd;
    elCssEditor.value = `${elCssEditor.value.slice(0, start)}  ${elCssEditor.value.slice(end)}`;
    elCssEditor.selectionStart = elCssEditor.selectionEnd = start + 2;
    elCssEditor.dispatchEvent(new Event("input"));
  }
});

elBtnRefresh.addEventListener("click", () => {
  if (currentFile?.resourceUri && isDirty) {
    if (!window.confirm(tr("confirmRefreshDiscard"))) {
      return;
    }
  }
  const scrollTop = elMainScroll.scrollTop;
  localImageCache.clear();
  updateInfo = null;
  void loadThemeState().then(() => {
    if (!currentFile?.resourceUri) {
      showToast(tr("toastRefreshedThemes"), 1200);
      return;
    }
    return loadFile(currentFile, true).then(() => {
      elMainScroll.scrollTop = scrollTop;
      showToast(tr("toastRefreshedAll"), 1200);
    });
  });
});

elRawEditor.addEventListener("input", () => {
  renderRawHighlight(elRawEditor.value);
  if (!canWrite) return;
  updateDirty(elRawEditor.value !== originalText);
});

elRawEditor.addEventListener("scroll", () => {
  syncRawHighlightScroll();
});

elRawEditor.addEventListener("keydown", (e) => {
  if (e.key === "Tab" && canWrite) {
    e.preventDefault();
    const start = elRawEditor.selectionStart;
    const end = elRawEditor.selectionEnd;
    elRawEditor.value = `${elRawEditor.value.slice(0, start)}  ${elRawEditor.value.slice(end)}`;
    elRawEditor.selectionStart = elRawEditor.selectionEnd = start + 2;
    elRawEditor.dispatchEvent(new Event("input"));
  }
});

function wrapRangeWithMarks(
  range: Range,
  className: string,
  title?: string,
): HTMLElement[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(
    elPreviewContent,
    NodeFilter.SHOW_TEXT,
  );
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (!(node instanceof Text) || !node.nodeValue) continue;
    try {
      if (range.intersectsNode(node)) {
        nodes.push(node);
      }
    } catch {
      // ignore detached nodes
    }
  }

  const marks: HTMLElement[] = [];
  for (const textNode of nodes) {
    let target = textNode;
    const isStart = textNode === range.startContainer;
    const isEnd = textNode === range.endContainer;
    const startOffset = isStart ? range.startOffset : 0;
    const endOffset = isEnd ? range.endOffset : (textNode.nodeValue?.length ?? 0);
    if (startOffset >= endOffset) continue;

    if (isEnd && endOffset < (target.nodeValue?.length ?? 0)) {
      target.splitText(endOffset);
    }
    if (isStart && startOffset > 0) {
      target = target.splitText(startOffset);
    }
    if (!target.nodeValue || !target.nodeValue.trim() && nodes.length > 1) {
      continue;
    }

    const mark = document.createElement("mark");
    mark.className = className;
    if (title) mark.title = title;
    target.parentNode?.insertBefore(mark, target);
    mark.appendChild(target);
    marks.push(mark);
  }
  return marks;
}

function unwrapMarks(marks: HTMLElement[]) {
  for (const mark of marks) {
    const parent = mark.parentNode;
    if (!parent) continue;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
    parent.normalize();
  }
}

function hideSelectionBar() {
  elSelectionBar.classList.add("hidden");
}

function truncateLabel(text: string, maxLen = 28): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > maxLen ? `${flat.slice(0, maxLen)}…` : flat;
}

function updateClearQuotesButton() {
  const count = pendingContexts.length;
  elBtnClearQuotes.classList.toggle("hidden", count === 0);
  elBtnClearQuotes.textContent = tr("clearQuotesBtn", { count });
}

function stripMarkdownForMatch(line: string): string {
  return line
    .replace(/^\s*(?:>\s*)+/, "")
    .replace(/^\s*#{1,6}\s+/, "")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__|~~)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function findQuoteLineSuffix(sourceText: string, quote: string): string {
  const trimmedQuote = quote.replace(/\r\n/g, "\n").trim();
  if (!sourceText || !trimmedQuote) return "";
  const normalizedSource = sourceText.replace(/\r\n/g, "\n");

  const directIdx = normalizedSource.indexOf(trimmedQuote);
  if (directIdx !== -1) {
    let startLine = 1;
    for (let i = 0; i < directIdx; i++) {
      if (normalizedSource.charCodeAt(i) === 10) startLine++;
    }
    let extraLines = 0;
    for (let i = 0; i < trimmedQuote.length; i++) {
      if (trimmedQuote.charCodeAt(i) === 10) extraLines++;
    }
    const endLine = startLine + extraLines;
    return startLine === endLine ? `#L${startLine}` : `#L${startLine}-L${endLine}`;
  }

  const srcLines = normalizedSource.split("\n").map(stripMarkdownForMatch);
  const quoteLines = trimmedQuote
    .split("\n")
    .map(stripMarkdownForMatch)
    .filter(Boolean);
  if (quoteLines.length === 0) return "";

  const firstTarget = quoteLines[0];
  const firstShort = firstTarget.length > 24 ? firstTarget.slice(0, 24) : firstTarget;
  let startIdx = -1;
  for (let i = 0; i < srcLines.length; i++) {
    const s = srcLines[i];
    if (!s) continue;
    if (s.includes(firstTarget) || (firstShort.length >= 6 && s.includes(firstShort))) {
      startIdx = i;
      break;
    }
  }
  if (startIdx === -1) return "";

  let endIdx = startIdx;
  if (quoteLines.length > 1) {
    const lastTarget = quoteLines[quoteLines.length - 1];
    const lastShort = lastTarget.length > 24 ? lastTarget.slice(0, 24) : lastTarget;
    for (let i = startIdx; i < srcLines.length; i++) {
      const s = srcLines[i];
      if (!s) continue;
      if (s.includes(lastTarget) || (lastShort.length >= 6 && s.includes(lastShort))) {
        endIdx = i;
        break;
      }
    }
  }

  const startLine = startIdx + 1;
  const endLine = endIdx + 1;
  return startLine === endLine ? `#L${startLine}` : `#L${startLine}-L${endLine}`;
}

async function syncPendingContexts() {
  updateClearQuotesButton();
  if (!canUpdateContext) return;
  try {
    await connectPromise;
    const content = pendingContexts.map((item) => {
      const fileRef = item.filePath || item.fileName;
      const lineSuffix = item.lineSuffix ?? "";
      const loc = `${fileRef}${lineSuffix}`;
      const quotedBody = item.quote
        .split(/\r?\n/)
        .map((l) => `> ${l}`)
        .join("\n");
      if (item.kind === "comment") {
        const commentText = item.comment ?? "";
        return {
          type: "text" as const,
          text: `${tr("commentTextHeader", { loc })}\n${quotedBody}\n\n${tr("commentTextBody", { comment: commentText })}`,
          _meta: {
            "com.google.antigravity/ui": {
              label: tr("commentPillLabel", {
                file: item.fileName,
                line: lineSuffix,
                text: truncateLabel(commentText, 22),
              }),
              description: `${item.quote}\n\n${tr("commentTextBody", { comment: commentText })}`,
            },
          },
        };
      }
      return {
        type: "text" as const,
        text: `${tr("quoteTextHeader", { loc })}\n${quotedBody}`,
        _meta: {
          "com.google.antigravity/ui": {
            label: tr("quotePillLabel", {
              file: item.fileName,
              line: lineSuffix,
              text: truncateLabel(item.quote, 22),
            }),
            description: item.quote,
          },
        },
      };
    });
    await app.updateModelContext({
      content: content as Parameters<typeof app.updateModelContext>[0]["content"],
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast(tr("toastSyncQuoteFail", { msg }), 3200);
  }
}

function showSelectionBarForCurrentSelection() {
  if (
    currentMode !== "preview" ||
    !elCommentPopover.classList.contains("hidden") ||
    (!canUpdateContext && !canSendMessage)
  ) {
    hideSelectionBar();
    return;
  }
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
    hideSelectionBar();
    return;
  }
  const range = sel.getRangeAt(0);
  if (
    !elPreviewContent.contains(range.startContainer) ||
    !elPreviewContent.contains(range.endContainer)
  ) {
    hideSelectionBar();
    return;
  }
  const text = sel.toString().trim();
  if (!text) {
    hideSelectionBar();
    return;
  }
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    hideSelectionBar();
    return;
  }

  activeSelectionRange = range.cloneRange();
  activeSelectionText = text;

  elSelectionBar.classList.remove("hidden");
  const barW = elSelectionBar.offsetWidth || 168;
  const barH = elSelectionBar.offsetHeight || 32;
  let left = rect.left + rect.width / 2 - barW / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - barW - 8));
  let top = rect.bottom + 8;
  if (top + barH > window.innerHeight - 8) {
    top = Math.max(8, rect.top - barH - 8);
  }
  elSelectionBar.style.left = `${Math.round(left)}px`;
  elSelectionBar.style.top = `${Math.round(top)}px`;
}

function scheduleSelectionBarCheck() {
  if (selectionTimer !== undefined) {
    window.clearTimeout(selectionTimer);
  }
  selectionTimer = window.setTimeout(() => {
    selectionTimer = undefined;
    showSelectionBarForCurrentSelection();
  }, 40);
}

async function handleQuoteSelection() {
  if (!activeSelectionRange || !activeSelectionText || !canUpdateContext) return;
  const fileName = currentFile?.name || "Markdown";
  const quote = activeSelectionText;
  wrapRangeWithMarks(activeSelectionRange, "md-sel-highlight");
  hideSelectionBar();
  window.getSelection()?.removeAllRanges();
  activeSelectionRange = null;
  activeSelectionText = "";

  let filePath = resolvedLocalPath;
  if (!filePath && currentFile?.name) {
    filePath = await resolveCurrentFilePathOnServer(currentFile.name, originalText);
  }
  const lineSuffix = findQuoteLineSuffix(originalText, quote);

  pendingContexts.push({ kind: "quote", fileName, filePath, lineSuffix, quote });
  await syncPendingContexts();
  showToast(tr("toastQuoteAdded", { count: pendingContexts.length }), 2200);
}

function clearTransientSelectionHighlights() {
  const marks = Array.from(
    elPreviewContent.querySelectorAll<HTMLElement>("mark.md-sel-highlight"),
  );
  if (marks.length > 0) {
    unwrapMarks(marks);
  }
}

function closeCommentPopover(restoreMarks: boolean) {
  if (restoreMarks && activeHighlightMarks.length > 0) {
    unwrapMarks(activeHighlightMarks);
  }
  activeHighlightMarks = [];
  activeSelectionRange = null;
  activeSelectionText = "";
  elCommentInput.value = "";
  elCommentPopover.classList.add("hidden");
}

function openCommentPopover() {
  if (
    !activeSelectionRange ||
    !activeSelectionText ||
    (!canUpdateContext && !canSendMessage)
  ) {
    return;
  }
  const rect = activeSelectionRange.getBoundingClientRect();
  activeHighlightMarks = wrapRangeWithMarks(activeSelectionRange, "md-sel-highlight");
  hideSelectionBar();
  window.getSelection()?.removeAllRanges();

  elCommentQuotePreview.textContent = activeSelectionText;
  elCommentInput.value = "";
  elCommentPopover.classList.remove("hidden");

  const popW = elCommentPopover.offsetWidth || 320;
  const popH = elCommentPopover.offsetHeight || 180;
  let left = rect.left;
  left = Math.max(8, Math.min(left, window.innerWidth - popW - 8));
  let top = rect.bottom + 8;
  if (top + popH > window.innerHeight - 8) {
    top = Math.max(8, rect.top - popH - 8);
  }
  elCommentPopover.style.left = `${Math.round(left)}px`;
  elCommentPopover.style.top = `${Math.round(top)}px`;
  elCommentInput.focus();
}

async function submitComment(mode: "attach" | "send") {
  const comment = elCommentInput.value.trim();
  if (!comment) {
    showToast(tr("toastCommentEmpty"), 2000);
    elCommentInput.focus();
    return;
  }
  const fileName = currentFile?.name || "Markdown";
  const quote = activeSelectionText;
  let filePath = resolvedLocalPath;
  if (!filePath && currentFile?.name) {
    filePath = await resolveCurrentFilePathOnServer(currentFile.name, originalText);
  }
  const lineSuffix = findQuoteLineSuffix(originalText, quote);
  const loc = `${filePath || fileName}${lineSuffix}`;

  const finalizeMarks = () => {
    for (const mark of activeHighlightMarks) {
      mark.classList.remove("md-sel-highlight");
      mark.classList.add("md-sel-comment");
      mark.title = comment;
    }
    activeHighlightMarks = [];
  };

  if (mode === "attach") {
    finalizeMarks();
    pendingContexts.push({ kind: "comment", fileName, filePath, lineSuffix, quote, comment });
    await syncPendingContexts();
    closeCommentPopover(false);
    showToast(tr("toastCommentAdded", { count: pendingContexts.length }), 2400);
    return;
  }

  elBtnCommentSend.disabled = true;
  elBtnCommentSend.textContent = tr("sendingBtn");
  try {
    await connectPromise;
    const quotedBody = quote
      .split(/\r?\n/)
      .map((l) => `> ${l}`)
      .join("\n");
    const res = await app.sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: `${tr("commentTextHeader", { loc })}\n${quotedBody}\n\n${comment}`,
        },
      ],
    });
    if (!res?.isError) {
      finalizeMarks();
      closeCommentPopover(false);
      showToast(tr("toastCommentSent"), 2200);
    } else {
      showToast(tr("toastCommentSendFail"), 3200);
    }
  } catch {
    showToast(tr("toastCommentSendFail"), 3200);
  } finally {
    elBtnCommentSend.disabled = false;
    elBtnCommentSend.textContent = tr("commentSendBtn");
  }
}

elSelectionBar.addEventListener("mousedown", (e) => {
  e.preventDefault();
});
elBtnSelQuote.addEventListener("click", () => {
  void handleQuoteSelection();
});
elBtnSelComment.addEventListener("click", () => {
  openCommentPopover();
});
elBtnCommentCancel.addEventListener("click", () => {
  closeCommentPopover(true);
});
elBtnCommentAttach.addEventListener("click", () => {
  void submitComment("attach");
});
elBtnCommentSend.addEventListener("click", () => {
  void submitComment("send");
});
elBtnClearQuotes.addEventListener("click", async () => {
  pendingContexts = [];
  const marks = Array.from(
    elPreviewContent.querySelectorAll<HTMLElement>("mark.md-sel-highlight, mark.md-sel-comment"),
  );
  unwrapMarks(marks);
  await syncPendingContexts();
  showToast(tr("toastQuotesCleared"), 2000);
});
elPreviewContent.addEventListener("mouseup", scheduleSelectionBarCheck);
document.addEventListener("selectionchange", scheduleSelectionBarCheck);
async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

async function resolveCurrentFilePathOnServer(
  fileName: string,
  text: string,
): Promise<string | null> {
  try {
    await connectPromise;
    const normalized = text.replace(/\r\n/g, "\n");
    const res = await app.callServerTool({
      name: "resolve_current_file_path",
      arguments: {
        currentFileName: fileName,
        currentSample: normalized.slice(0, 512),
        currentLength: normalized.length,
      },
    });
    const sc = res.structuredContent as { path?: string | null } | undefined;
    if (sc?.path) {
      if (currentFile?.name === fileName) {
        resolvedLocalPath = sc.path;
      }
      return sc.path;
    }
    return null;
  } catch {
    return null;
  }
}

function hideContextMenu() {
  elContextMenu.classList.add("hidden");
}

elContextMenu.addEventListener("mousedown", (e) => {
  e.preventDefault();
});

elMainScroll.addEventListener("contextmenu", (e) => {
  if (loadedUri === null) return;
  e.preventDefault();
  hideSelectionBar();

  if (currentMode === "raw") {
    const start = elRawEditor.selectionStart;
    const end = elRawEditor.selectionEnd;
    contextSelectedText = end > start ? elRawEditor.value.slice(start, end) : "";
  } else {
    contextSelectedText = window.getSelection()?.toString() ?? "";
  }

  elCtxCopy.disabled = contextSelectedText.length === 0;
  elCtxCopyPath.disabled = !currentFile?.name;
  elCtxCopyName.disabled = !currentFile?.name;

  elContextMenu.classList.remove("hidden");
  const menuW = elContextMenu.offsetWidth || 160;
  const menuH = elContextMenu.offsetHeight || 110;
  const left = Math.max(8, Math.min(e.clientX, window.innerWidth - menuW - 8));
  const top = Math.max(8, Math.min(e.clientY, window.innerHeight - menuH - 8));
  elContextMenu.style.left = `${Math.round(left)}px`;
  elContextMenu.style.top = `${Math.round(top)}px`;
});

elCtxCopy.addEventListener("click", async () => {
  const text = contextSelectedText;
  hideContextMenu();
  if (!text) return;
  const ok = await copyTextToClipboard(text);
  showToast(ok ? tr("toastCopied") : tr("toastClipboardError"), 1600);
});

elCtxCopyPath.addEventListener("click", async () => {
  hideContextMenu();
  let filePath = resolvedLocalPath;
  if (!filePath && currentFile?.name) {
    filePath = await resolveCurrentFilePathOnServer(currentFile.name, originalText);
  }
  if (!filePath) {
    showToast(tr("toastNoFilePath"), 3200);
    return;
  }
  const ok = await copyTextToClipboard(filePath);
  showToast(ok ? tr("toastCopiedPath") : tr("toastClipboardError"), 1800);
});

elCtxCopyName.addEventListener("click", async () => {
  hideContextMenu();
  const name = currentFile?.name;
  if (!name) return;
  const ok = await copyTextToClipboard(name);
  showToast(ok ? tr("toastCopiedName") : tr("toastClipboardError"), 1600);
});

document.addEventListener("mousedown", (e) => {
  const target = e.target as Node | null;
  if (!elContextMenu.classList.contains("hidden")) {
    if (!target || !elContextMenu.contains(target)) {
      hideContextMenu();
    }
  }
  if (e.button === 0) {
    if (!elCommentPopover.classList.contains("hidden")) {
      if (!target || !elCommentPopover.contains(target)) {
        closeCommentPopover(true);
      }
    } else if (
      !target ||
      (!elSelectionBar.contains(target) &&
        !elCommentPopover.contains(target) &&
        !elContextMenu.contains(target))
    ) {
      clearTransientSelectionHighlights();
    }
  }
});

document.addEventListener("click", (e) => {
  if (elContextMenu.classList.contains("hidden")) return;
  const target = e.target as Node | null;
  if (target && elContextMenu.contains(target)) return;
  hideContextMenu();
});

window.addEventListener("blur", () => {
  hideContextMenu();
});

elMainScroll.addEventListener("scroll", () => {
  hideSelectionBar();
  hideContextMenu();
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !elContextMenu.classList.contains("hidden")) {
    e.preventDefault();
    hideContextMenu();
    return;
  }
  if (!elCommentPopover.classList.contains("hidden")) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeCommentPopover(true);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (canUpdateContext) {
        void submitComment("attach");
      } else if (canSendMessage) {
        void submitComment("send");
      }
      return;
    }
    return;
  }
  const activeTag = (document.activeElement?.tagName ?? "").toLowerCase();
  const isEditing =
    activeTag === "input" || activeTag === "textarea" || activeTag === "select";
  if (
    !isEditing &&
    currentMode === "preview" &&
    !elSelectionBar.classList.contains("hidden")
  ) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l" && canUpdateContext) {
      e.preventDefault();
      void handleQuoteSelection();
      return;
    }
    if (
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      e.key.toLowerCase() === "c" &&
      (canUpdateContext || canSendMessage)
    ) {
      e.preventDefault();
      openCommentPopover();
      return;
    }
  }
  if (e.key === "Escape") {
    if (drawerMode !== null) {
      closeCssDrawer();
      return;
    }
    if (!elPopover.classList.contains("hidden")) {
      setPopoverOpen(false);
      return;
    }
    if (currentMode === "preview") {
      clearTransientSelectionHighlights();
    }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    if (drawerMode !== null) {
      e.preventDefault();
      void saveCustomTheme();
      return;
    }
    if (currentMode === "raw" && canWrite) {
      e.preventDefault();
      if (isDirty) void saveFile();
    }
  }
});

function toFileBaseUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    if (/^[a-zA-Z]:[\\/]/.test(trimmed)) {
      return new URL(`file:///${encodeURI(trimmed.replace(/\\/g, "/"))}`);
    }
    if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
      return new URL(`file://${encodeURI(trimmed)}`);
    }
    const parsed = new URL(trimmed);
    if (parsed.protocol === "file:") {
      return parsed;
    }
    if (/^\/[a-zA-Z](?::|%3A)\//i.test(parsed.pathname)) {
      return new URL(`file://${parsed.pathname}`);
    }
    return null;
  } catch {
    return null;
  }
}

function resolveFileUri(href: string, file?: FilePayload | null): string | null {
  const trimmed = href.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z]:[\\/]/.test(trimmed)) {
    const cleanPath = trimmed.split(/[?#]/)[0].replace(/\\/g, "/");
    return `file:///${encodeURI(cleanPath)}`;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    const cleanPath = trimmed.split(/[?#]/)[0];
    return `file://${encodeURI(cleanPath)}`;
  }
  if (/^file:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      parsed.hash = "";
      parsed.search = "";
      return parsed.toString();
    } catch {
      return null;
    }
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return null;
  }
  const candidates = [file?.uri, file?.path, file?.resourceUri].filter(
    (v): v is string => typeof v === "string" && v.trim().length > 0,
  );
  for (const candidate of candidates) {
    const baseUrl = toFileBaseUrl(candidate);
    if (!baseUrl) continue;
    try {
      const resolved = new URL(trimmed, baseUrl);
      if (resolved.protocol !== "file:") continue;
      resolved.hash = "";
      resolved.search = "";
      return resolved.toString();
    } catch {
      continue;
    }
  }
  return null;
}

// Intercept links inside rendered Markdown
elPreviewContent.addEventListener("click", (e) => {
  const target = e.target as HTMLElement | null;
  const anchor = target?.closest("a") as HTMLAnchorElement | null;
  if (!anchor) return;
  const href = anchor.getAttribute("href") ?? "";
  if (!href) return;

  e.preventDefault();
  if (href.startsWith("#")) {
    const rawId = decodeURIComponent(href.slice(1));
    const el = document.getElementById(rawId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      showToast(tr("toastAnchorNotFound", { href }));
    }
    return;
  }
  if (/^https?:\/\//i.test(href)) {
    void app.openLink({ url: href }).catch(() => {
      showToast(tr("toastOpenLinkFail", { href }));
    });
    return;
  }
  const openInAuxPane = (fileUri: string) => {
    void app
      .request(
        {
          method: "com.google.antigravity/toggle-aux-pane",
          params: { tabType: "fileView", uri: fileUri },
        },
        ToggleAuxPaneResultSchema,
      )
      .then((res) => {
        if (res?.isError) {
          showToast(tr("toastOpenFileFail", { href, uri: fileUri }), 4200);
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(
          msg
            ? tr("toastOpenFileFailWithMsg", { href, uri: fileUri, msg })
            : tr("toastOpenFileFail", { href, uri: fileUri }),
          4200,
        );
      });
  };

  const fileUri = resolveFileUri(href, currentFile);
  if (fileUri) {
    openInAuxPane(fileUri);
    return;
  }

  const normalized = originalText.replace(/\r\n/g, "\n");
  void connectPromise
    .then(() =>
      app.callServerTool({
        name: "resolve_relative_link",
        arguments: {
          currentFileName: currentFile?.name,
          currentSample: normalized.slice(0, 512),
          currentLength: normalized.length,
          href,
        },
      }),
    )
    .then((res) => {
      const sc = res.structuredContent as { uri?: string | null } | undefined;
      if (sc?.uri) {
        openInAuxPane(sc.uri);
        return;
      }
      showToast(tr("toastOpenRelativeFail", { href }), 4800);
    })
    .catch(() => {
      showToast(tr("toastOpenRelativeFail", { href }), 4800);
    });
});

// Register MCP Apps lifecycle handlers BEFORE connect()
app.ontoolinput = (params) => {
  const args = (params.arguments ?? {}) as { file?: FilePayload };
  if (args.file?.resourceUri) {
    void loadFile(args.file, false);
  }
};

app.ontoolresult = (result) => {
  const sc = (result.structuredContent ?? {}) as { file?: FilePayload };
  if (sc.file?.resourceUri) {
    void loadFile(sc.file, false);
  }
};

app.onhostcontextchanged = (ctx) => {
  applyHostContext(ctx as unknown as Record<string, unknown>);
};

app.setNotificationHandler(
  "notifications/resources/updated",
  { params: ResourceUpdatedParamsSchema },
  (params) => {
    if (!currentFile?.resourceUri) return;
    if (!params.uri || params.uri === currentFile.resourceUri) {
      void syncCurrentFileSilently();
    }
  },
);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    void syncCurrentFileSilently();
  }
});

window.addEventListener("focus", () => {
  void syncCurrentFileSilently();
});

window.addEventListener("error", (event) => {
  if (loadedUri === null) {
    const msg = event.error instanceof Error ? event.error.message : event.message;
    setStateMessage(tr("stateScriptError", { msg }), true);
  }
});

window.addEventListener("unhandledrejection", (event) => {
  if (loadedUri === null) {
    const reason = event.reason;
    const msg = reason instanceof Error ? reason.message : String(reason);
    setStateMessage(tr("stateUnhandledError", { msg }), true);
  }
});

async function init() {
  applyThemeToDocument();
  try {
    await app.connect();
    resolveConnected();
    const caps = app.getHostCapabilities();
    canSendMessage = Boolean(caps?.message);
    canUpdateContext = Boolean(caps?.updateModelContext);
    elBtnPauseSend.classList.toggle("hidden", !canSendMessage);
    const showQuote = canUpdateContext;
    const showComment = canUpdateContext || canSendMessage;
    elBtnSelQuote.classList.toggle("hidden", !showQuote);
    elBtnSelComment.classList.toggle("hidden", !showComment);
    elSelBarSep.classList.toggle("hidden", !(showQuote && showComment));
    elBtnCommentAttach.classList.toggle("hidden", !canUpdateContext);
    elBtnCommentSend.classList.toggle("hidden", !canSendMessage);
    const ctx = app.getHostContext();
    applyHostContext(ctx as unknown as Record<string, unknown> | undefined);
    await loadThemeState();
    renderUpdateUi();
    if (!currentFile) {
      setStateMessage(tr("stateWaitingFile"));
    }
  } catch (err) {
    resolveConnected();
    const msg = err instanceof Error ? err.message : String(err);
    setStateMessage(tr("stateConnectError", { msg }), true);
  }
}

void init();
