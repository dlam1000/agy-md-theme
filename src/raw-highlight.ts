const MAX_HIGHLIGHT_CHARS = 200_000;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function wrapSpan(cls: string, content: string): string {
  return `<span class="${cls}">${content}</span>`;
}

function splitHighlightedHtmlByLine(html: string): string[] {
  const rawLines = html.split("\n");
  const openTags: string[] = [];
  const out: string[] = [];
  const tagRe = /<(\/?)span\b[^>]*>/gi;

  for (const line of rawLines) {
    const prefix = openTags.join("");
    let match: RegExpExecArray | null;
    tagRe.lastIndex = 0;
    while ((match = tagRe.exec(line)) !== null) {
      if (match[1] === "/") {
        openTags.pop();
      } else {
        openTags.push(match[0]);
      }
    }
    const suffix = openTags.map(() => "</span>").join("");
    out.push(`${prefix}${line}${suffix}`);
  }
  return out;
}

function formatNumberedLines(lines: string[]): string {
  return lines
    .map(
      (content, idx) =>
        `<div class="md-src-line" data-line="${idx + 1}">${content || "&#8203;"}</div>`,
    )
    .join("");
}

function highlightInline(escapedLine: string): string {
  // Single-pass token scanner so inline rules never corrupt generated HTML tags.
  // Note: input is already HTML-escaped (& < >), so character length matches display layout.
  const tokenRe =
    /`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|(?<!\*)\*[^*\s][^*\n]*?\*(?!\*)|!?\[[^\]\n]*\]\([^)\n]*\)|\|/g;

  let out = "";
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(escapedLine)) !== null) {
    if (match.index > lastIndex) {
      out += escapedLine.slice(lastIndex, match.index);
    }
    const token = match[0];
    if (token.startsWith("`")) {
      out += wrapSpan("md-src-inline-code", token);
    } else if (token.startsWith("**") || token.startsWith("__")) {
      out += wrapSpan("md-src-strong", token);
    } else if (token.startsWith("~~")) {
      out += wrapSpan("md-src-del", token);
    } else if (token.startsWith("*")) {
      out += wrapSpan("md-src-em", token);
    } else if (token === "|") {
      out += wrapSpan("md-src-punct", token);
    } else {
      // Link or image: !?[label](url)
      const bang = token.startsWith("!") ? "!" : "";
      const rest = bang ? token.slice(1) : token;
      const splitIdx = rest.indexOf("](");
      if (splitIdx !== -1) {
        const label = rest.slice(1, splitIdx);
        const url = rest.slice(splitIdx + 2, -1);
        out +=
          wrapSpan("md-src-punct", `${bang}[`) +
          wrapSpan("md-src-link", label) +
          wrapSpan("md-src-punct", "](") +
          wrapSpan("md-src-url", url) +
          wrapSpan("md-src-punct", ")");
      } else {
        out += token;
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < escapedLine.length) {
    out += escapedLine.slice(lastIndex);
  }
  return out;
}

export function highlightMarkdownSource(
  raw: string,
  highlightCode?: (code: string, lang: string) => string | null,
): string {
  if (!raw) return formatNumberedLines([""]);
  if (raw.length > MAX_HIGHLIGHT_CHARS) {
    return formatNumberedLines(raw.split(/\r?\n/).map(escapeHtml));
  }

  const lines = raw.split(/\r?\n/);
  const result: string[] = [];

  let inFrontmatter = false;
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  let fenceLang = "";
  let fenceLines: string[] = [];

  const flushCodeFence = () => {
    if (fenceLines.length === 0) return;
    const codeText = fenceLines.join("\n");
    let highlighted: string | null = null;
    if (fenceLang && highlightCode) {
      try {
        highlighted = highlightCode(codeText, fenceLang);
      } catch {
        highlighted = null;
      }
    }
    if (highlighted !== null) {
      result.push(...splitHighlightedHtmlByLine(highlighted));
    } else {
      for (const l of fenceLines) {
        result.push(wrapSpan("md-src-codeblock", escapeHtml(l)));
      }
    }
    fenceLines = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // YAML Frontmatter (must start on line 0 with ---)
    if (i === 0 && /^---\s*$/.test(line.replace(/^\uFEFF/, ""))) {
      inFrontmatter = true;
      result.push(wrapSpan("md-src-fence", escapeHtml(line)));
      continue;
    }
    if (inFrontmatter) {
      if (/^---\s*$/.test(line)) {
        inFrontmatter = false;
        result.push(wrapSpan("md-src-fence", escapeHtml(line)));
        continue;
      }
      const kv = line.match(/^(\s*[^:#\s][^:]*?)(:)(\s*)(.*)$/);
      if (kv) {
        result.push(
          wrapSpan("md-src-attr", escapeHtml(kv[1])) +
            wrapSpan("md-src-punct", kv[2]) +
            escapeHtml(kv[3]) +
            (kv[4] ? wrapSpan("md-src-string", escapeHtml(kv[4])) : ""),
        );
      } else {
        result.push(wrapSpan("md-src-muted", escapeHtml(line)));
      }
      continue;
    }

    // Fenced code blocks (``` or ~~~)
    if (inFence) {
      const closeRe = new RegExp(`^\\s{0,3}${fenceChar}{${fenceLen},}\\s*$`);
      if (closeRe.test(line)) {
        flushCodeFence();
        inFence = false;
        fenceChar = "";
        fenceLen = 0;
        fenceLang = "";
        result.push(wrapSpan("md-src-fence", escapeHtml(line)));
      } else {
        fenceLines.push(line);
      }
      continue;
    }

    const openMatch = line.match(/^\s{0,3}(`{3,}|~{3,})([^`~]*)$/);
    if (openMatch) {
      inFence = true;
      fenceChar = openMatch[1][0];
      fenceLen = openMatch[1].length;
      fenceLang = openMatch[2].trim().split(/\s+/)[0].toLowerCase();
      fenceLines = [];
      result.push(wrapSpan("md-src-fence", escapeHtml(line)));
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(\s{0,3})(#{1,6})(\s+)(.*)$/);
    if (headingMatch) {
      const level = headingMatch[2].length;
      const cls =
        level === 1
          ? "md-src-h1"
          : level === 2
            ? "md-src-h2"
            : level === 3
              ? "md-src-h3"
              : "md-src-heading";
      result.push(
        escapeHtml(headingMatch[1]) +
          wrapSpan("md-src-punct", headingMatch[2]) +
          escapeHtml(headingMatch[3]) +
          wrapSpan(cls, highlightInline(escapeHtml(headingMatch[4]))),
      );
      continue;
    }

    // Horizontal rules
    if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      result.push(wrapSpan("md-src-punct", escapeHtml(line)));
      continue;
    }

    // Blockquotes & GitHub Alerts
    const quoteMatch = line.match(/^(\s{0,3}(?:>\s*)+)(.*)$/);
    if (quoteMatch) {
      const rest = quoteMatch[2];
      const alertMatch = rest.match(/^(\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\])(.*)$/i);
      if (alertMatch) {
        result.push(
          wrapSpan("md-src-quote-mark", escapeHtml(quoteMatch[1])) +
            wrapSpan("md-src-alert", escapeHtml(alertMatch[1])) +
            wrapSpan("md-src-quote", highlightInline(escapeHtml(alertMatch[2]))),
        );
      } else {
        result.push(
          wrapSpan("md-src-quote-mark", escapeHtml(quoteMatch[1])) +
            wrapSpan("md-src-quote", highlightInline(escapeHtml(rest))),
        );
      }
      continue;
    }

    // Lists & Task Lists
    const listMatch = line.match(/^(\s*(?:[-*+]|\d+\.)\s+)(\[[ xX]\]\s+)?(.*)$/);
    if (listMatch) {
      const marker = listMatch[1] + (listMatch[2] ?? "");
      result.push(
        wrapSpan("md-src-list-mark", escapeHtml(marker)) +
          highlightInline(escapeHtml(listMatch[3])),
      );
      continue;
    }

    // Default paragraph / table line
    result.push(highlightInline(escapeHtml(line)));
  }

  // Unclosed code fence at EOF
  if (inFence) {
    flushCodeFence();
  }

  return formatNumberedLines(result);
}
