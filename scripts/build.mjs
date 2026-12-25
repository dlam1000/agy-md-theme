import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const DEPLOY_DIR = path.join(
  os.homedir(),
  ".gemini",
  "config",
  "plugins",
  "agy-md-theme",
);
const MAX_HTML_BYTES = 10 * 1024 * 1024;

function pad2(n) {
  return String(n).padStart(2, "0");
}

function getLocalStamp() {
  const now = new Date();
  return (
    `${now.getFullYear()}` +
    `${pad2(now.getMonth() + 1)}` +
    `${pad2(now.getDate())}` +
    `${pad2(now.getHours())}` +
    `${pad2(now.getMinutes())}`
  );
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

async function main() {
  const isRelease = process.argv.includes("--release");
  const noDeploy = process.argv.includes("--no-deploy");

  const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf-8"));
  const baseVersion = String(pkg.version || "1.0.0").trim();
  const appVersion = isRelease
    ? baseVersion
    : `${baseVersion}+dev.${getLocalStamp()}`;

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  // 1. Bundle MCP stdio server
  const serverOut = path.join(DIST, "server.mjs");
  await esbuild.build({
    entryPoints: [path.join(ROOT, "src", "server.ts")],
    outfile: serverOut,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    banner: {
      js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
    },
    logLevel: "warning",
  });

  // 1b. Bundle workspace-tracking lifecycle hook
  const hookOut = path.join(DIST, "workspace-hook.mjs");
  await esbuild.build({
    entryPoints: [path.join(ROOT, "src", "workspace-hook.ts")],
    outfile: hookOut,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    logLevel: "warning",
  });

  // 2. Bundle browser app in memory
  const appBuild = await esbuild.build({
    entryPoints: [path.join(ROOT, "src", "app.ts")],
    bundle: true,
    platform: "browser",
    format: "iife",
    target: "es2022",
    minify: true,
    write: false,
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    logLevel: "warning",
  });
  const jsCode = appBuild.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  // Validate bundled JS syntax before inlining into HTML
  new vm.Script(jsCode, { filename: "dist/app.inline.js" });

  // 3. Inline CSS + JS into single self-contained HTML
  const template = await readFile(path.join(ROOT, "src", "template.html"), "utf-8");
  const css = await readFile(path.join(ROOT, "src", "base.css"), "utf-8");
  const html = template
    .replace("/*__INLINE_CSS__*/", () => css)
    .replace("/*__INLINE_JS__*/", () => jsCode);

  const appHtmlOut = path.join(DIST, "app.html");
  await writeFile(appHtmlOut, html, "utf-8");

  const [serverStat, hookStat, htmlStat] = await Promise.all([
    stat(serverOut),
    stat(hookOut),
    stat(appHtmlOut),
  ]);
  if (htmlStat.size >= MAX_HTML_BYTES) {
    throw new Error(`dist/app.html exceeds 10 MiB limit (${htmlStat.size} bytes)`);
  }

  console.log(`Version: v${appVersion}`);
  console.log(`Built dist/server.mjs (${formatKB(serverStat.size)})`);
  console.log(`Built dist/workspace-hook.mjs (${formatKB(hookStat.size)})`);
  console.log(`Built dist/app.html (${formatKB(htmlStat.size)})`);

  // 4. Deploy clean plugin bundle (never touches plugin_data)
  if (noDeploy) {
    console.log("Skipped deploy (--no-deploy).");
    return;
  }

  await mkdir(path.join(DEPLOY_DIR, "assets"), { recursive: true });
  await mkdir(path.join(DEPLOY_DIR, "dist"), { recursive: true });

  await Promise.all([
    cp(path.join(ROOT, "plugin.json"), path.join(DEPLOY_DIR, "plugin.json")),
    cp(path.join(ROOT, "mcp_config.json"), path.join(DEPLOY_DIR, "mcp_config.json")),
    cp(path.join(ROOT, "hooks.json"), path.join(DEPLOY_DIR, "hooks.json")),
    cp(path.join(ROOT, "README.md"), path.join(DEPLOY_DIR, "README.md")),
    cp(path.join(ROOT, "README.en.md"), path.join(DEPLOY_DIR, "README.en.md")),
    cp(path.join(ROOT, "LICENSE"), path.join(DEPLOY_DIR, "LICENSE")),
    cp(path.join(ROOT, "assets", "logo.svg"), path.join(DEPLOY_DIR, "assets", "logo.svg")),
    cp(path.join(ROOT, "assets", "preview.png"), path.join(DEPLOY_DIR, "assets", "preview.png")),
    cp(serverOut, path.join(DEPLOY_DIR, "dist", "server.mjs")),
    cp(hookOut, path.join(DEPLOY_DIR, "dist", "workspace-hook.mjs")),
    cp(appHtmlOut, path.join(DEPLOY_DIR, "dist", "app.html")),
  ]);

  console.log(`Deployed plugin to ${DEPLOY_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
