export type RawThemeId =
  | "follow"
  | "catppuccin-latte"
  | "rose-pine-dawn"
  | "tokyo-night-light"
  | "gruvbox-light"
  | "catppuccin-mocha"
  | "catppuccin-frappe"
  | "catppuccin-macchiato"
  | "rose-pine"
  | "rose-pine-moon"
  | "tokyo-night"
  | "tokyo-night-storm"
  | "gruvbox-dark"
  | "dracula"
  | "dracula-soft";

export interface RawThemeDefinition {
  id: Exclude<RawThemeId, "follow">;
  name: string;
  mode: "light" | "dark";
  tokens: Record<string, string>;
}

export const RAW_THEMES: RawThemeDefinition[] = [
  {
    "id": "catppuccin-latte",
    "name": "Catppuccin Latte",
    "mode": "light",
    "tokens": {
      "--raw-bg": "#eff1f5",
      "--raw-fg": "#4c4f69",
      "--raw-sel": "#7c7f934d",
      "--raw-muted": "#7c7f93",
      "--raw-h1": "#d20f39",
      "--raw-h2": "#fe640b",
      "--raw-h3": "#df8e1d",
      "--raw-strong": "#d20f39",
      "--raw-em": "#d20f39",
      "--raw-inline-code": "#40a02b",
      "--raw-inline-code-bg": "#e6e9ef",
      "--raw-link": "#1e66f5",
      "--raw-quote": "#ea76cb",
      "--raw-quote-border": "#dce0e8",
      "--raw-hl-comment": "#7c7f93",
      "--raw-hl-keyword": "#fe640b",
      "--raw-hl-string": "#40a02b",
      "--raw-hl-number": "#fe640b",
      "--raw-hl-title": "#1e66f5",
      "--raw-hl-attr": "#d20f39",
      "--raw-hl-builtin": "#1e66f5"
    }
  },
  {
    "id": "rose-pine-dawn",
    "name": "Rosé Pine Dawn",
    "mode": "light",
    "tokens": {
      "--raw-bg": "#faf4ed",
      "--raw-fg": "#575279",
      "--raw-sel": "#6e6a8614",
      "--raw-muted": "#9893a5",
      "--raw-h1": "#56949f",
      "--raw-h2": "#286983",
      "--raw-h3": "#56949f",
      "--raw-strong": "#d7827e",
      "--raw-em": "#286983",
      "--raw-inline-code": "#ea9d34",
      "--raw-inline-code-bg": "#fffaf3",
      "--raw-link": "#907aa9",
      "--raw-quote": "#9893a5",
      "--raw-quote-border": "#6e6a8614",
      "--raw-hl-comment": "#9893a5",
      "--raw-hl-keyword": "#286983",
      "--raw-hl-string": "#ea9d34",
      "--raw-hl-number": "#d7827e",
      "--raw-hl-title": "#56949f",
      "--raw-hl-attr": "#907aa9",
      "--raw-hl-builtin": "#b4637a"
    }
  },
  {
    "id": "tokyo-night-light",
    "name": "Tokyo Night Light",
    "mode": "light",
    "tokens": {
      "--raw-bg": "#e6e7ed",
      "--raw-fg": "#343b59",
      "--raw-sel": "#acb0bf40",
      "--raw-muted": "#888b94",
      "--raw-h1": "#006c86",
      "--raw-h2": "#006c86",
      "--raw-h3": "#33635c",
      "--raw-strong": "#343b58",
      "--raw-em": "#343b58",
      "--raw-inline-code": "#363c4d",
      "--raw-inline-code-bg": "#e6e7ed",
      "--raw-link": "#2959aa",
      "--raw-quote": "#888b94",
      "--raw-quote-border": "#2959aa",
      "--raw-hl-comment": "#888b94",
      "--raw-hl-keyword": "#6c6e75",
      "--raw-hl-string": "#888b94",
      "--raw-hl-number": "#965027",
      "--raw-hl-title": "#006c86",
      "--raw-hl-attr": "#385f0d",
      "--raw-hl-builtin": "#006c86"
    }
  },
  {
    "id": "gruvbox-light",
    "name": "Gruvbox Light",
    "mode": "light",
    "tokens": {
      "--raw-bg": "#fbf1c7",
      "--raw-fg": "#3c3836",
      "--raw-sel": "#689d6a40",
      "--raw-muted": "#928374",
      "--raw-h1": "#af3a03",
      "--raw-h2": "#af3a03",
      "--raw-h3": "#b57614",
      "--raw-strong": "#8f3f71",
      "--raw-em": "#9d0006",
      "--raw-inline-code": "#427b58",
      "--raw-inline-code-bg": "#ebdbb260",
      "--raw-link": "#076678",
      "--raw-quote": "#928374",
      "--raw-quote-border": "#076678",
      "--raw-hl-comment": "#928374",
      "--raw-hl-keyword": "#9d0006",
      "--raw-hl-string": "#79740e",
      "--raw-hl-number": "#8f3f71",
      "--raw-hl-title": "#b57614",
      "--raw-hl-attr": "#b57614",
      "--raw-hl-builtin": "#689d6a"
    }
  },
  {
    "id": "catppuccin-mocha",
    "name": "Catppuccin Mocha",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#1e1e2e",
      "--raw-fg": "#cdd6f4",
      "--raw-sel": "#9399b240",
      "--raw-muted": "#9399b2",
      "--raw-h1": "#f38ba8",
      "--raw-h2": "#fab387",
      "--raw-h3": "#f9e2af",
      "--raw-strong": "#f38ba8",
      "--raw-em": "#f38ba8",
      "--raw-inline-code": "#a6e3a1",
      "--raw-inline-code-bg": "#181825",
      "--raw-link": "#89b4fa",
      "--raw-quote": "#f5c2e7",
      "--raw-quote-border": "#11111b",
      "--raw-hl-comment": "#9399b2",
      "--raw-hl-keyword": "#fab387",
      "--raw-hl-string": "#a6e3a1",
      "--raw-hl-number": "#fab387",
      "--raw-hl-title": "#89b4fa",
      "--raw-hl-attr": "#f38ba8",
      "--raw-hl-builtin": "#89b4fa"
    }
  },
  {
    "id": "catppuccin-frappe",
    "name": "Catppuccin Frappé",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#303446",
      "--raw-fg": "#c6d0f5",
      "--raw-sel": "#949cbb40",
      "--raw-muted": "#949cbb",
      "--raw-h1": "#e78284",
      "--raw-h2": "#ef9f76",
      "--raw-h3": "#e5c890",
      "--raw-strong": "#e78284",
      "--raw-em": "#e78284",
      "--raw-inline-code": "#a6d189",
      "--raw-inline-code-bg": "#292c3c",
      "--raw-link": "#8caaee",
      "--raw-quote": "#f4b8e4",
      "--raw-quote-border": "#232634",
      "--raw-hl-comment": "#949cbb",
      "--raw-hl-keyword": "#ef9f76",
      "--raw-hl-string": "#a6d189",
      "--raw-hl-number": "#ef9f76",
      "--raw-hl-title": "#8caaee",
      "--raw-hl-attr": "#e78284",
      "--raw-hl-builtin": "#8caaee"
    }
  },
  {
    "id": "catppuccin-macchiato",
    "name": "Catppuccin Macchiato",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#24273a",
      "--raw-fg": "#cad3f5",
      "--raw-sel": "#939ab740",
      "--raw-muted": "#939ab7",
      "--raw-h1": "#ed8796",
      "--raw-h2": "#f5a97f",
      "--raw-h3": "#eed49f",
      "--raw-strong": "#ed8796",
      "--raw-em": "#ed8796",
      "--raw-inline-code": "#a6da95",
      "--raw-inline-code-bg": "#1e2030",
      "--raw-link": "#8aadf4",
      "--raw-quote": "#f5bde6",
      "--raw-quote-border": "#181926",
      "--raw-hl-comment": "#939ab7",
      "--raw-hl-keyword": "#f5a97f",
      "--raw-hl-string": "#a6da95",
      "--raw-hl-number": "#f5a97f",
      "--raw-hl-title": "#8aadf4",
      "--raw-hl-attr": "#ed8796",
      "--raw-hl-builtin": "#8aadf4"
    }
  },
  {
    "id": "rose-pine",
    "name": "Rosé Pine",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#191724",
      "--raw-fg": "#e0def4",
      "--raw-sel": "#6e6a8633",
      "--raw-muted": "#6e6a86",
      "--raw-h1": "#9ccfd8",
      "--raw-h2": "#31748f",
      "--raw-h3": "#9ccfd8",
      "--raw-strong": "#ebbcba",
      "--raw-em": "#31748f",
      "--raw-inline-code": "#f6c177",
      "--raw-inline-code-bg": "#1f1d2e",
      "--raw-link": "#c4a7e7",
      "--raw-quote": "#6e6a86",
      "--raw-quote-border": "#6e6a8633",
      "--raw-hl-comment": "#6e6a86",
      "--raw-hl-keyword": "#31748f",
      "--raw-hl-string": "#f6c177",
      "--raw-hl-number": "#ebbcba",
      "--raw-hl-title": "#9ccfd8",
      "--raw-hl-attr": "#c4a7e7",
      "--raw-hl-builtin": "#eb6f92"
    }
  },
  {
    "id": "rose-pine-moon",
    "name": "Rosé Pine Moon",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#232136",
      "--raw-fg": "#e0def4",
      "--raw-sel": "#817c9c26",
      "--raw-muted": "#6e6a86",
      "--raw-h1": "#9ccfd8",
      "--raw-h2": "#3e8fb0",
      "--raw-h3": "#9ccfd8",
      "--raw-strong": "#ea9a97",
      "--raw-em": "#3e8fb0",
      "--raw-inline-code": "#f6c177",
      "--raw-inline-code-bg": "#2a273f",
      "--raw-link": "#c4a7e7",
      "--raw-quote": "#6e6a86",
      "--raw-quote-border": "#817c9c26",
      "--raw-hl-comment": "#6e6a86",
      "--raw-hl-keyword": "#3e8fb0",
      "--raw-hl-string": "#f6c177",
      "--raw-hl-number": "#ea9a97",
      "--raw-hl-title": "#9ccfd8",
      "--raw-hl-attr": "#c4a7e7",
      "--raw-hl-builtin": "#eb6f92"
    }
  },
  {
    "id": "tokyo-night",
    "name": "Tokyo Night",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#1a1b26",
      "--raw-fg": "#a9b1d6",
      "--raw-sel": "#515c7e4d",
      "--raw-muted": "#51597d",
      "--raw-h1": "#0db9d7",
      "--raw-h2": "#0db9d7",
      "--raw-h3": "#73daca",
      "--raw-strong": "#c0caf5",
      "--raw-em": "#c0caf5",
      "--raw-inline-code": "#89ddff",
      "--raw-inline-code-bg": "#16161e",
      "--raw-link": "#6183bb",
      "--raw-quote": "#51597d",
      "--raw-quote-border": "#6183bb",
      "--raw-hl-comment": "#51597d",
      "--raw-hl-keyword": "#5a638c",
      "--raw-hl-string": "#51597d",
      "--raw-hl-number": "#ff9e64",
      "--raw-hl-title": "#0db9d7",
      "--raw-hl-attr": "#9ece6a",
      "--raw-hl-builtin": "#0db9d7"
    }
  },
  {
    "id": "tokyo-night-storm",
    "name": "Tokyo Night Storm",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#24283b",
      "--raw-fg": "#a9b1d6",
      "--raw-sel": "#6f7bb640",
      "--raw-muted": "#5f6996",
      "--raw-h1": "#2ac3de",
      "--raw-h2": "#2ac3de",
      "--raw-h3": "#73daca",
      "--raw-strong": "#c0caf5",
      "--raw-em": "#c0caf5",
      "--raw-inline-code": "#89ddff",
      "--raw-inline-code-bg": "#1f2335",
      "--raw-link": "#668ac4",
      "--raw-quote": "#5f6996",
      "--raw-quote-border": "#668ac4",
      "--raw-hl-comment": "#5f6996",
      "--raw-hl-keyword": "#6f7bb0",
      "--raw-hl-string": "#5f6996",
      "--raw-hl-number": "#ff9e64",
      "--raw-hl-title": "#2ac3de",
      "--raw-hl-attr": "#9ece6a",
      "--raw-hl-builtin": "#2ac3de"
    }
  },
  {
    "id": "gruvbox-dark",
    "name": "Gruvbox Dark",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#282828",
      "--raw-fg": "#ebdbb2",
      "--raw-sel": "#689d6a40",
      "--raw-muted": "#928374",
      "--raw-h1": "#fe8019",
      "--raw-h2": "#fe8019",
      "--raw-h3": "#fabd2f",
      "--raw-strong": "#d3869b",
      "--raw-em": "#fb4934",
      "--raw-inline-code": "#8ec07c",
      "--raw-inline-code-bg": "#3c383660",
      "--raw-link": "#83a598",
      "--raw-quote": "#928374",
      "--raw-quote-border": "#83a598",
      "--raw-hl-comment": "#928374",
      "--raw-hl-keyword": "#fb4934",
      "--raw-hl-string": "#b8bb26",
      "--raw-hl-number": "#d3869b",
      "--raw-hl-title": "#fabd2f",
      "--raw-hl-attr": "#fabd2f",
      "--raw-hl-builtin": "#689d6a"
    }
  },
  {
    "id": "dracula",
    "name": "Dracula",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#282A36",
      "--raw-fg": "#F8F8F2",
      "--raw-sel": "#44475A",
      "--raw-muted": "#6272A4",
      "--raw-h1": "#BD93F9",
      "--raw-h2": "#BD93F9",
      "--raw-h3": "#8BE9FD",
      "--raw-strong": "#FFB86C",
      "--raw-em": "#F1FA8C",
      "--raw-inline-code": "#50FA7B",
      "--raw-inline-code-bg": "rgba(255,255,255,0.08)",
      "--raw-link": "#8BE9FD",
      "--raw-quote": "#F1FA8C",
      "--raw-quote-border": "#8BE9FD",
      "--raw-hl-comment": "#6272A4",
      "--raw-hl-keyword": "#BD93F9",
      "--raw-hl-string": "#FF79C6",
      "--raw-hl-number": "#BD93F9",
      "--raw-hl-title": "#50FA7B",
      "--raw-hl-attr": "#FF79C6",
      "--raw-hl-builtin": "#50FA7B"
    }
  },
  {
    "id": "dracula-soft",
    "name": "Dracula Soft",
    "mode": "dark",
    "tokens": {
      "--raw-bg": "#282A36",
      "--raw-fg": "#f6f6f4",
      "--raw-sel": "#44475A",
      "--raw-muted": "#7b7f8b",
      "--raw-h1": "#bf9eee",
      "--raw-h2": "#bf9eee",
      "--raw-h3": "#97e1f1",
      "--raw-strong": "#FFB86C",
      "--raw-em": "#e7ee98",
      "--raw-inline-code": "#62e884",
      "--raw-inline-code-bg": "rgba(255,255,255,0.08)",
      "--raw-link": "#97e1f1",
      "--raw-quote": "#e7ee98",
      "--raw-quote-border": "#97e1f1",
      "--raw-hl-comment": "#7b7f8b",
      "--raw-hl-keyword": "#bf9eee",
      "--raw-hl-string": "#f286c4",
      "--raw-hl-number": "#bf9eee",
      "--raw-hl-title": "#62e884",
      "--raw-hl-attr": "#f286c4",
      "--raw-hl-builtin": "#62e884"
    }
  }
];

export const RAW_THEME_IDS: Set<string> = new Set([
  "follow",
  ...RAW_THEMES.map((t) => t.id),
]);

export function isValidRawThemeId(id: string): id is RawThemeId {
  return RAW_THEME_IDS.has(id);
}

export function buildRawThemesCss(): string {
  return RAW_THEMES.map((theme) => {
    const body = Object.entries(theme.tokens)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join("\n");
    return `#raw-wrap[data-raw-theme="${theme.id}"] {\n${body}\n}`;
  }).join("\n\n");
}
