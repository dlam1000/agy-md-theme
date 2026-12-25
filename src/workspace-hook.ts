import { existsSync, statSync } from "node:fs";
import { copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const MAX_RECENT = 20;

interface HookPayload {
  hookEventName?: string;
  invocationNum?: number;
  workspacePaths?: unknown;
  cwd?: unknown;
}

function getDataDir(): string {
  const fromEnv = process.env.PLUGIN_DATA?.trim();
  if (fromEnv && fromEnv !== "${PLUGIN_DATA}") {
    return path.resolve(fromEnv);
  }
  return path.join(os.homedir(), ".gemini", "antigravity", "plugin_data", "agy-md-theme");
}

function normKey(p: string): string {
  return process.platform === "win32" ? p.toLowerCase() : p;
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf-8");
}

async function atomicWriteUtf8(filePath: string, content: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  await writeFile(tmpPath, content, "utf-8");
  try {
    await rename(tmpPath, filePath);
  } catch {
    try {
      await copyFile(tmpPath, filePath);
    } finally {
      await rm(tmpPath, { force: true }).catch(() => {});
    }
  }
}

async function main() {
  const raw = await readStdin();
  let payload: HookPayload = {};
  if (raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        payload = parsed as HookPayload;
      }
    } catch {
      return;
    }
  }

  // Only run once per user turn on PreInvocation
  if (
    payload.hookEventName === "PreInvocation" &&
    typeof payload.invocationNum === "number" &&
    payload.invocationNum > 0
  ) {
    return;
  }

  const candidates: string[] = [];
  if (Array.isArray(payload.workspacePaths)) {
    for (const item of payload.workspacePaths) {
      if (typeof item === "string" && item.trim()) {
        candidates.push(item.trim());
      }
    }
  }
  if (typeof payload.cwd === "string" && payload.cwd.trim()) {
    candidates.push(payload.cwd.trim());
  }

  const incoming: string[] = [];
  const incomingKeys = new Set<string>();
  for (const rawPath of candidates) {
    try {
      const resolved = path.resolve(rawPath);
      const key = normKey(resolved);
      if (incomingKeys.has(key)) continue;
      if (!existsSync(resolved) || !statSync(resolved).isDirectory()) continue;
      incomingKeys.add(key);
      incoming.push(resolved);
    } catch {
      // ignore invalid path
    }
  }

  if (incoming.length === 0) return;

  const dataDir = getDataDir();
  const statePath = path.join(dataDir, "recent-workspaces.json");

  let existing: string[] = [];
  try {
    const content = await readFile(statePath, "utf-8");
    const parsed = JSON.parse(content.replace(/^\uFEFF/, ""));
    if (Array.isArray(parsed)) {
      existing = parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
    }
  } catch {
    existing = [];
  }

  // Fast-path no-op when incoming paths already sit at the front in exact order
  if (
    existing.length >= incoming.length &&
    incoming.every((p, idx) => normKey(existing[idx]) === normKey(p))
  ) {
    return;
  }

  const merged: string[] = [];
  const seen = new Set<string>();
  for (const p of [...incoming, ...existing]) {
    const key = normKey(p);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(p);
    if (merged.length >= MAX_RECENT) break;
  }

  await atomicWriteUtf8(statePath, `${JSON.stringify(merged, null, 2)}\n`);
}

main()
  .catch(() => {})
  .finally(() => {
    process.stdout.write("{}");
  });
