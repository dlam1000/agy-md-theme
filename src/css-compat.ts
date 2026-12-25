export type ColorBase = "auto" | "light" | "dark";

const MAX_IMPORT_DEPTH = 5;

export function sanitizeSlug(rawName: string): string {
  const withoutExt = rawName.replace(/\.css$/i, "");
  let slug = withoutExt
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[^a-zA-Z0-9]+/, "")
    .replace(/-+$/, "");
  if (slug.length > 64) {
    slug = slug.slice(0, 64).replace(/-+$/, "");
  }
  return slug || "imported-theme";
}

export function prettifyThemeName(slug: string): string {
  return (
    slug
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ") || slug
  );
}

export function isTyporaStyleCss(css: string): boolean {
  if (/\/\*\s*@compat\s*:\s*typora\s*\*\//i.test(css)) {
    return true;
  }
  const hasTyporaMarkers =
    /#write\b/.test(css) ||
    /\.md-fences\b/.test(css) ||
    /\.cm-s-inner\b/.test(css) ||
    /(?:^|[\s,}])content\s*\{/m.test(css) ||
    /--bg-color\s*:/.test(css) ||
    /--text-color\s*:/.test(css) ||
    /(?:^|[\s,}])body\s*\{/m.test(css) ||
    /(?:^|[\s,}])h[1-6]\s*[,{]/m.test(css);

  if (!hasTyporaMarkers) return false;

  const hasNativeMarkers =
    /--md-bg\s*:/.test(css) || /\.md-article\b/.test(css);
  const hasWriteOrBare =
    /#write\b/.test(css) ||
    /(?:^|[\s,}])body\s*\{/m.test(css) ||
    /(?:^|[\s,}])h[1-6]\s*[,{]/m.test(css);

  if (hasNativeMarkers && !hasWriteOrBare) {
    return false;
  }
  return true;
}

function parseHexLuminance(hex: string): number | null {
  const clean = hex.trim().replace(/^#/, "");
  let r: number;
  let g: number;
  let b: number;
  if (clean.length === 3 || clean.length === 4) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length === 6 || clean.length === 8) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  } else {
    return null;
  }
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return null;
  }
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function detectColorBase(slug: string, css: string): ColorBase {
  const explicit = css.match(/\/\*\s*@base\s*:\s*(auto|light|dark)\s*\*\//i);
  if (explicit) {
    return explicit[1].toLowerCase() as ColorBase;
  }
  if (/html\[data-color-mode\s*=\s*["']dark["']\]/i.test(css)) {
    return "auto";
  }
  if (/(^|[-_])(dark|night|black|dracula|nord|monokai)($|[-_])/i.test(slug)) {
    return "dark";
  }

  // Prefer last --bg-color declaration (dark overrides often appear after @import)
  const bgVarMatches = [...css.matchAll(/--bg-color\s*:\s*(#[0-9a-fA-F]{3,8})/g)];
  if (bgVarMatches.length > 0) {
    const lum = parseHexLuminance(bgVarMatches[bgVarMatches.length - 1][1]);
    if (lum !== null) {
      return lum < 0.35 ? "dark" : "light";
    }
  }

  const blockBgMatch = css.match(
    /(?:^|[\s,}])(?:body|content|#write)\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,8})/im,
  );
  if (blockBgMatch) {
    const lum = parseHexLuminance(blockBgMatch[1]);
    if (lum !== null) {
      return lum < 0.35 ? "dark" : "light";
    }
  }

  // Fallback: inspect --text-color (dark text implies light theme, light text implies dark theme)
  const textVarMatches = [...css.matchAll(/--text-color\s*:\s*(#[0-9a-fA-F]{3,8})/g)];
  if (textVarMatches.length > 0) {
    const lum = parseHexLuminance(textVarMatches[textVarMatches.length - 1][1]);
    if (lum !== null) {
      if (lum < 0.45) return "light";
      if (lum > 0.65) return "dark";
    }
  }

  // Fallback: inspect --side-bar-bg-color
  const sidebarVarMatches = [
    ...css.matchAll(/--side-bar-bg-color\s*:\s*(#[0-9a-fA-F]{3,8})/g),
  ];
  if (sidebarVarMatches.length > 0) {
    const lum = parseHexLuminance(sidebarVarMatches[sidebarVarMatches.length - 1][1]);
    if (lum !== null) {
      return lum < 0.35 ? "dark" : "light";
    }
  }

  if (
    isTyporaStyleCss(css) &&
    /(?:^|[\s,}])(?:body|#write)\s*\{[^}]*color\s*:\s*(?:black|#0{3,6}|#[1-4][0-9a-fA-F]{2}|#[1-4][0-9a-fA-F]{5})\b/im.test(
      css,
    )
  ) {
    return "light";
  }

  return "auto";
}

function stripTyporaFontFaces(css: string): string {
  return css.replace(/@font-face\s*\{([^}]*)\}/gi, (full, body: string) => {
    const srcMatch = body.match(/src\s*:\s*([^;]+);?/i);
    if (!srcMatch) return full;
    const parts = srcMatch[1]
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const kept = parts.filter((part) => {
      const urlMatch = part.match(/url\(\s*(['"]?)([^'")]+)\1\s*\)/i);
      if (!urlMatch) return true; // local(...) or similar
      const target = urlMatch[2].trim();
      return /^data:/i.test(target);
    });
    if (kept.length === 0) {
      return "/* @font-face removed (external local font unavailable in sandbox) */";
    }
    const newSrc = `src: ${kept.join(", ")};`;
    return `@font-face {${body.replace(srcMatch[0], newSrc)}}`;
  });
}

function inlineImports(
  css: string,
  resolveImport: ((relPath: string) => string | null) | undefined,
  depth: number,
  visited: Set<string>,
): string {
  const importRe =
    /@import\s+(?:url\(\s*(['"]?)([^'")]+)\1\s*\)|(['"])([^'"]+)\3)\s*([^;]*);/gi;

  return css.replace(
    importRe,
    (_full, _q1, urlTarget: string | undefined, _q2, strTarget: string | undefined) => {
      const rawTarget = (urlTarget ?? strTarget ?? "").trim();
      if (!rawTarget) return "";
      if (/^(?:https?:|data:|\/\/)/i.test(rawTarget)) {
        return `/* @import skipped (remote): ${rawTarget} */`;
      }
      const normKey = rawTarget.replace(/\\/g, "/").toLowerCase();
      if (!resolveImport || depth >= MAX_IMPORT_DEPTH || visited.has(normKey)) {
        return `/* @import skipped: ${rawTarget} */`;
      }
      const resolved = resolveImport(rawTarget);
      if (resolved === null) {
        return `/* @import not found: ${rawTarget} */`;
      }
      const nextVisited = new Set(visited);
      nextVisited.add(normKey);
      const inlined = inlineImports(resolved, resolveImport, depth + 1, nextVisited);
      return `/* >>> inlined @import: ${rawTarget} */\n${inlined}\n/* <<< end @import: ${rawTarget} */`;
    },
  );
}

export function cleanExternalCssForSandbox(
  rawCss: string,
  slug: string,
  resolveImport?: (relPath: string) => string | null,
): string {
  let css = rawCss.replace(/^\uFEFF/, "");

  // Inline local @import statements recursively
  const initialVisited = new Set<string>([`${slug.toLowerCase()}.css`]);
  css = inlineImports(css, resolveImport, 0, initialVisited);

  // Remove Typora export-only directives
  css = css.replace(/@include-when-export\b[^;]*;/gi, "/* @include-when-export removed */");

  // Strip @font-face relative file URLs that cannot load in sandboxed iframe
  css = stripTyporaFontFaces(css);

  const headers: string[] = [];
  if (!/\/\*\s*@name\s*:/i.test(css.slice(0, 2048))) {
    headers.push(`/* @name: ${prettifyThemeName(slug)} */`);
  }
  if (!/\/\*\s*@base\s*:/i.test(css.slice(0, 2048))) {
    headers.push(`/* @base: ${detectColorBase(slug, css)} */`);
  }
  if (
    isTyporaStyleCss(css) &&
    !/\/\*\s*@compat\s*:/i.test(css.slice(0, 2048))
  ) {
    headers.push("/* @compat: typora */");
  }

  return headers.length > 0 ? `${headers.join("\n")}\n\n${css}` : css;
}

function splitTopLevelSelectors(selectorList: string): string[] {
  const result: string[] = [];
  let buf = "";
  let parenDepth = 0;
  let bracketDepth = 0;
  let quote: string | null = null;

  for (let i = 0; i < selectorList.length; i++) {
    const ch = selectorList[i];
    if (quote) {
      buf += ch;
      if (ch === "\\" && i + 1 < selectorList.length) {
        buf += selectorList[++i];
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
      continue;
    }
    if (ch === "(") parenDepth++;
    else if (ch === ")") parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === "[") bracketDepth++;
    else if (ch === "]") bracketDepth = Math.max(0, bracketDepth - 1);

    if (ch === "," && parenDepth === 0 && bracketDepth === 0) {
      const trimmed = buf.trim();
      if (trimmed) result.push(trimmed);
      buf = "";
      continue;
    }
    buf += ch;
  }
  const last = buf.trim();
  if (last) result.push(last);
  return result;
}

function scopeSingleSelector(rawSel: string): string {
  const sel = rawSel.trim();
  if (!sel) return sel;
  if (sel === ":root" || /^html\[data-color-mode/i.test(sel)) {
    return sel;
  }
  if (/^html\s*,\s*body$/i.test(sel)) {
    return "#main-scroll";
  }

  let out = sel;

  // Typora's `#write + p` idiom
  out = out.replace(/#write\s*\+\s*p\b/gi, "#preview-content p");
  out = out.replace(/#write\b/gi, "#preview-content");

  // Remap bare html/body/content roots
  if (/^(?:html|body|content)$/i.test(out)) {
    return "#main-scroll";
  }
  out = out.replace(/^body\s*>/i, "#preview-content >");
  out = out.replace(/^content\s*>/i, "#preview-content >");
  out = out.replace(/^body\s+/i, "#preview-content ");
  out = out.replace(/^content\s+/i, "#preview-content ");
  out = out.replace(/^html\s+/i, "#main-scroll ");

  if (
    out.includes("#preview-content") ||
    out.includes("#main-scroll") ||
    out.includes(".md-article") ||
    out.startsWith(":root") ||
    /^html\[/i.test(out)
  ) {
    return out;
  }

  return `#preview-content ${out}`;
}

function scopeSelectorList(selectorList: string): string {
  return splitTopLevelSelectors(selectorList)
    .map(scopeSingleSelector)
    .filter(Boolean)
    .join(", ");
}

function scopeCssBlock(css: string): string {
  let out = "";
  let i = 0;
  const n = css.length;

  while (i < n) {
    // Skip whitespace
    while (i < n && /\s/.test(css[i])) {
      out += css[i++];
    }
    if (i >= n) break;

    // Copy comments verbatim
    if (css[i] === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      if (end === -1) {
        out += css.slice(i);
        break;
      }
      out += css.slice(i, end + 2);
      i = end + 2;
      continue;
    }

    // Read prelude up to '{' or ';'
    let prelude = "";
    let quote: string | null = null;
    while (i < n) {
      const ch = css[i];
      if (quote) {
        prelude += ch;
        if (ch === "\\" && i + 1 < n) {
          prelude += css[++i];
        } else if (ch === quote) {
          quote = null;
        }
        i++;
        continue;
      }
      if (ch === "/" && css[i + 1] === "*") {
        const end = css.indexOf("*/", i + 2);
        if (end === -1) {
          prelude += css.slice(i);
          i = n;
          break;
        }
        prelude += css.slice(i, end + 2);
        i = end + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        prelude += ch;
        i++;
        continue;
      }
      if (ch === "{" || ch === ";") {
        break;
      }
      prelude += ch;
      i++;
    }

    if (i >= n) {
      out += prelude;
      break;
    }

    if (css[i] === ";") {
      // Top-level at-rule statement like @charset or @import
      out += `${prelude};`;
      i++;
      continue;
    }

    // css[i] === '{' -> find matching '}'
    const blockStart = i + 1;
    let depth = 1;
    i++;
    quote = null;
    while (i < n && depth > 0) {
      const ch = css[i];
      if (quote) {
        if (ch === "\\" && i + 1 < n) {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
        i++;
        continue;
      }
      if (ch === "/" && css[i + 1] === "*") {
        const end = css.indexOf("*/", i + 2);
        i = end === -1 ? n : end + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        i++;
        continue;
      }
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      i++;
    }

    const bodyEnd = depth === 0 ? i - 1 : n;
    const body = css.slice(blockStart, bodyEnd);
    const trimmedPrelude = prelude.trim();

    if (trimmedPrelude.startsWith("@")) {
      const atName = trimmedPrelude.slice(1).split(/[\s(]/)[0].toLowerCase();
      if (
        atName === "media" ||
        atName === "supports" ||
        atName === "layer" ||
        atName === "container"
      ) {
        out += `${trimmedPrelude} {\n${scopeCssBlock(body)}\n}`;
      } else {
        // Preserve @keyframes, @font-face, @page verbatim
        out += `${trimmedPrelude} {${body}}`;
      }
    } else {
      const scoped = scopeSelectorList(trimmedPrelude);
      out += `${scoped} {${body}}`;
    }
  }

  return out;
}

export function scopeCustomCssForPreview(css: string): string {
  if (!isTyporaStyleCss(css)) {
    return css;
  }
  return scopeCssBlock(css);
}
