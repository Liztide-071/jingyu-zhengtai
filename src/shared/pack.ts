import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { allRoleNames, expectedAnimationNames, UPSTREAM, type Catalog, type CategorySpec, type MoveSpec } from "./catalog.js";
import { parseJsonc } from "./jsonc.js";
import { SLEEP_NAMES } from "./sleep.js";

export interface ResolvedPack {
  root: string;
  files: Map<string, string>;
  configPath: string | null;
  licensePath: string | null;
  logoPath: string | null;
}

export function candidatePackRoots(input: {
  argvPack?: string;
  envPack?: string;
  userData: string;
  resourcesPath: string;
  cwd: string;
}): string[] {
  const ordered = [
    input.argvPack,
    input.envPack,
    path.join(input.userData, "形象包"),
    path.join(input.resourcesPath, "形象包"),
    path.join(input.cwd, "形象包"),
    path.join(input.cwd, "pack"),
  ];
  const seen = new Set<string>();
  const roots: string[] = [];
  for (const entry of ordered) {
    if (!entry) continue;
    const resolved = path.resolve(entry);
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    roots.push(resolved);
  }
  return roots;
}

function walk(dir: string, out: string[]): void {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry);
    let info;
    try {
      info = statSync(full);
    } catch {
      continue;
    }
    if (info.isDirectory()) walk(full, out);
    else out.push(full);
  }
}

export function findWebmFiles(root: string): Map<string, string> {
  const files = new Map<string, string>();
  const found: string[] = [];
  walk(root, found);
  const preferred = found.filter((file) => file.includes(`${path.sep}assets${path.sep}webm${path.sep}`));
  const pool = preferred.length > 0 ? preferred : found;
  for (const file of pool) {
    if (!file.toLowerCase().endsWith(".webm")) continue;
    const name = path.basename(file, path.extname(file));
    if (!files.has(name)) files.set(name, file);
  }
  return files;
}

export function findFirst(root: string, names: string[]): string | null {
  const found: string[] = [];
  walk(root, found);
  for (const wanted of names) {
    const hit = found.find((file) => path.basename(file) === wanted);
    if (hit) return hit;
  }
  return null;
}

export function resolvePack(roots: string[]): ResolvedPack | null {
  for (const root of roots) {
    const files = findWebmFiles(root);
    if (files.size === 0) continue;
    return {
      root,
      files,
      configPath: findFirst(root, ["config.jsonc", "config.json"]),
      licensePath: findFirst(root, ["LICENSE", "LICENSE.txt", "license.txt"]),
      logoPath: findFirst(root, ["logo.png"]),
    };
  }
  return null;
}

function asStringList(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => typeof item !== "string" || item.length === 0)) {
    throw new Error(`${label} 必须是非空字符串数组`);
  }
  return value as string[];
}

export function catalogFromConfig(raw: string, fallback: Catalog = UPSTREAM): Catalog {
  const parsed = parseJsonc(raw) as Record<string, unknown>;
  const animations = parsed.animations;
  if (!animations || typeof animations !== "object") return fallback;
  const source = animations as Record<string, unknown>;
  const movesRaw = source.moves as { default?: Record<string, number>; actions?: Array<Record<string, unknown>> } | undefined;
  const defaults = movesRaw?.default ?? {};
  const moves: MoveSpec[] = (movesRaw?.actions ?? []).map((item) => {
    const params = { ...defaults, ...((item.params as Record<string, number> | undefined) ?? {}) };
    return {
      name: String(item.name),
      minDist: Number(params.minDist),
      maxDist: Number(params.maxDist),
      margin: Number(params.margin),
      leadSec: Number(params.leadSec),
      tailSec: Number(params.tailSec),
    };
  });
  const categories = (source.categories as Array<Record<string, unknown>> | undefined)?.map((category) => ({
    id: String(category.id),
    weight: Number(category.weight),
    noMirror: category.noMirror === true,
    actions: asStringList(category.actions, `分类 ${String(category.id)}`),
  })) as CategorySpec[];
  const eventsRaw = (source.events ?? {}) as Record<string, unknown>;
  const weights = (parsed.animationWeights ?? fallback.weights) as Catalog["weights"];
  const physics = { ...fallback.physics, ...((parsed.physics as object | undefined) ?? {}) };
  return {
    ...fallback,
    weights,
    physics,
    idle: asStringList(source.idle, "idle"),
    turn: asStringList(source.turn, "turn"),
    drag: asStringList(source.drag, "drag"),
    clicks: asStringList(source.clicks, "clicks"),
    moves,
    categories: categories ?? fallback.categories,
    events: {
      balance: asStringList(eventsRaw.balance, "balance"),
      whisper: asStringList(eventsRaw.whisper, "whisper"),
      workStatus: asStringList(eventsRaw.workStatus, "workStatus"),
    },
  };
}

export function missingRoleFiles(catalog: Catalog, files: Map<string, string>): string[] {
  return allRoleNames(catalog).filter((name) => !files.has(name));
}

export function missingSleepFiles(files: Map<string, string>): string[] {
  return SLEEP_NAMES.filter((name) => !files.has(name));
}

/** 形象包可以只到一部分。缺待机时不能开始自动生活，也不要用别的片段冒充待机。 */
export function packReadiness(catalog: Catalog, files: Map<string, string>) {
  const baseline = expectedAnimationNames(UPSTREAM);
  const missing = baseline.filter((name) => !files.has(name));
  const blockers = [...catalog.idle, ...catalog.turn, ...catalog.drag, ...catalog.moves.map((move) => move.name)].filter(
    (name) => !files.has(name),
  );
  return {
    runnable: catalog.idle.every((name) => files.has(name)),
    present: files.size,
    expected: baseline.length,
    missing,
    blockers,
  };
}
