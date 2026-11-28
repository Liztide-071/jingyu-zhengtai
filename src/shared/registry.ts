import { allRoleNames, UPSTREAM, type Catalog, type CategorySpec, type MoveSpec } from "./catalog.js";
import { SLEEP_ENTER, SLEEP_LOOP, SLEEP_WAKE } from "./sleep.js";

/** 加动作时用的角色。extra 只进菜单，不进自动生活。 */
export const ACTION_ROLES = [
  "idle",
  "turn",
  "drag",
  "click",
  "move",
  "action",
  "balance",
  "whisper",
  "work",
  "sleep-enter",
  "sleep-loop",
  "sleep-wake",
  "extra",
] as const;

export type ActionRole = (typeof ACTION_ROLES)[number];

export interface ActionDefinition {
  /** 与 webm 文件名一致，不带扩展名。 */
  name: string;
  role: ActionRole;
  /** role 为 action 时放进哪个分类。分类不存在会新建。 */
  category?: string;
  /** 只在新建分类时使用。已有分类的权重不变。 */
  categoryWeight?: number;
  noMirror?: boolean;
  minDist?: number;
  maxDist?: number;
  margin?: number;
  leadSec?: number;
  tailSec?: number;
}

export interface ActionExtension {
  actions: ActionDefinition[];
  errors: string[];
}

export interface SleepClips {
  enter: string;
  loop: string;
  wake: string;
}

/** 播放和窗口只认这个登记表，不认写死的 109 个名字。 */
export interface ActionRegistry {
  catalog: Catalog;
  sleep: SleepClips;
  /** 文件夹里有、但还没写进角色的片段。菜单可以点播。 */
  extras: string[];
}

const MOVE_DEFAULT = { minDist: 60, maxDist: 240, margin: 20, leadSec: 2, tailSec: 2 };

export function defaultSleep(): SleepClips {
  return { enter: SLEEP_ENTER, loop: SLEEP_LOOP, wake: SLEEP_WAKE };
}

export function createRegistry(baseline: Catalog = UPSTREAM): ActionRegistry {
  return { catalog: baseline, sleep: defaultSleep(), extras: [] };
}

export function parseActionExtension(value: unknown): ActionExtension {
  const errors: string[] = [];
  const record = value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  const raw = record && Array.isArray(record.actions) ? record.actions : null;
  if (!raw) return { actions: [], errors: ["actions.json 需要一个 actions 数组"] };
  const actions: ActionDefinition[] = [];
  for (const item of raw) {
    const parsed = parseOne(item);
    if (typeof parsed === "string") errors.push(parsed);
    else actions.push(parsed);
  }
  return { actions, errors };
}

function parseOne(value: unknown): ActionDefinition | string {
  if (!value || typeof value !== "object") return "动作条目必须是对象";
  const item = value as Record<string, unknown>;
  const name = cleanName(item.name);
  if (!name) return "动作名字无效。使用文件名，不要带路径。";
  if (typeof item.role !== "string" || !ACTION_ROLES.includes(item.role as ActionRole)) {
    return `${name} 的 role 无效`;
  }
  const role = item.role as ActionRole;
  if (role === "action" && (typeof item.category !== "string" || !item.category.trim())) {
    return `${name} 是 action，需要 category`;
  }
  return {
    name,
    role,
    category: typeof item.category === "string" ? item.category.trim() : undefined,
    categoryWeight: numberOrUndefined(item.categoryWeight),
    noMirror: item.noMirror === true,
    minDist: numberOrUndefined(item.minDist),
    maxDist: numberOrUndefined(item.maxDist),
    margin: numberOrUndefined(item.margin),
    leadSec: numberOrUndefined(item.leadSec),
    tailSec: numberOrUndefined(item.tailSec),
  };
}

function numberOrUndefined(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/\.webm$/i, "");
  if (!trimmed || trimmed.includes("/") || trimmed.includes("\\") || trimmed.includes("..")) return null;
  return trimmed;
}

export function registerAction(registry: ActionRegistry, action: ActionDefinition): ActionRegistry {
  const name = cleanName(action.name);
  if (!name) return registry;
  const removed = removeName(registry.catalog, name);
  const sleep = { ...registry.sleep };
  if (sleep.enter === name) sleep.enter = defaultSleep().enter;
  if (sleep.loop === name) sleep.loop = defaultSleep().loop;
  if (sleep.wake === name) sleep.wake = defaultSleep().wake;
  const next = place(removed, sleep, { ...action, name });
  const extras = registry.extras.filter((extra) => extra !== name);
  if (action.role === "extra" && !extras.includes(name)) extras.push(name);
  return { catalog: next.catalog, sleep: next.sleep, extras: extras.sort() };
}

export function loadRegistry(input: {
  baseline?: Catalog;
  extension?: ActionExtension;
  files?: Iterable<string>;
  sleep?: SleepClips;
}): ActionRegistry {
  let registry = createRegistry(input.baseline ?? UPSTREAM);
  if (input.sleep) registry = { ...registry, sleep: input.sleep };
  for (const action of input.extension?.actions ?? []) registry = registerAction(registry, action);
  const known = new Set([...allRoleNames(registry.catalog), registry.sleep.enter, registry.sleep.loop, registry.sleep.wake]);
  const extras = new Set(registry.extras);
  for (const file of input.files ?? []) {
    const name = cleanName(file);
    if (name && !known.has(name)) extras.add(name);
  }
  return { ...registry, extras: [...extras].sort() };
}

function place(catalog: Catalog, sleep: SleepClips, action: ActionDefinition): { catalog: Catalog; sleep: SleepClips } {
  const name = action.name;
  if (action.role === "idle") return { catalog: { ...catalog, idle: append(catalog.idle, name) }, sleep };
  if (action.role === "turn") return { catalog: { ...catalog, turn: append(catalog.turn, name) }, sleep };
  if (action.role === "drag") return { catalog: { ...catalog, drag: append(catalog.drag, name) }, sleep };
  if (action.role === "click") return { catalog: { ...catalog, clicks: append(catalog.clicks, name) }, sleep };
  if (action.role === "move") return { catalog: { ...catalog, moves: appendMove(catalog.moves, action) }, sleep };
  if (action.role === "action") return { catalog: { ...catalog, categories: appendCategory(catalog.categories, action) }, sleep };
  if (action.role === "balance" || action.role === "whisper" || action.role === "work") {
    const key = action.role === "work" ? "workStatus" : action.role;
    return {
      catalog: { ...catalog, events: { ...catalog.events, [key]: append(catalog.events[key], name) } },
      sleep,
    };
  }
  if (action.role === "sleep-enter") return { catalog, sleep: { ...sleep, enter: name } };
  if (action.role === "sleep-loop") return { catalog, sleep: { ...sleep, loop: name } };
  if (action.role === "sleep-wake") return { catalog, sleep: { ...sleep, wake: name } };
  return { catalog, sleep };
}

function append(pool: string[], name: string): string[] {
  return pool.includes(name) ? pool : [...pool, name];
}

function appendMove(moves: MoveSpec[], action: ActionDefinition): MoveSpec[] {
  const base = moves[0] ?? MOVE_DEFAULT;
  const spec: MoveSpec = {
    name: action.name,
    minDist: action.minDist ?? base.minDist,
    maxDist: action.maxDist ?? base.maxDist,
    margin: action.margin ?? base.margin,
    leadSec: action.leadSec ?? base.leadSec,
    tailSec: action.tailSec ?? base.tailSec,
  };
  return [...moves.filter((move) => move.name !== action.name), spec];
}

function appendCategory(categories: CategorySpec[], action: ActionDefinition): CategorySpec[] {
  const id = action.category ?? "未分类";
  const existing = categories.find((category) => category.id === id);
  if (!existing) {
    return [...categories, { id, weight: action.categoryWeight ?? 1, noMirror: action.noMirror, actions: [action.name] }];
  }
  return categories.map((category) =>
    category.id === id
      ? { ...category, noMirror: action.noMirror || category.noMirror, actions: append(category.actions, action.name) }
      : category,
  );
}

function removeName(catalog: Catalog, name: string): Catalog {
  return {
    ...catalog,
    idle: catalog.idle.filter((item) => item !== name),
    turn: catalog.turn.filter((item) => item !== name),
    drag: catalog.drag.filter((item) => item !== name),
    clicks: catalog.clicks.filter((item) => item !== name),
    moves: catalog.moves.filter((item) => item.name !== name),
    categories: catalog.categories
      .map((category) => ({ ...category, actions: category.actions.filter((item) => item !== name) }))
      .filter((category) => category.actions.length > 0),
    events: {
      balance: catalog.events.balance.filter((item) => item !== name),
      whisper: catalog.events.whisper.filter((item) => item !== name),
      workStatus: catalog.events.workStatus.filter((item) => item !== name),
    },
  };
}
