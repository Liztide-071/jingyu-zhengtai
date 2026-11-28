import { groupsForMenu, menuGroups, moveSpec, type Catalog, type MenuGroup } from "./catalog.js";
import {
  planMovePixels,
  sideAllow,
  stageHeight,
  topLeftFromCenter,
  windowCenter,
  type PixelMove,
  type Rect,
} from "./geometry.js";
import { landingSquash, SQ_SOFT_SPEED } from "./physics.js";
import type { SleepClips } from "./registry.js";
import { SLEEP_ENTER, SLEEP_LOOP, SLEEP_WAKE, type SleepMode } from "./sleep.js";

export type Facing = "left" | "right";
export type Phase = "chain" | "reaction" | "drag" | "throw" | "scripted" | "sleep";

export interface PetState {
  phase: Phase;
  action: string;
  facing: Facing;
  paused: boolean;
  loop: boolean;
  move: PixelMove | null;
  squash: number | null;
  sleep: SleepMode | null;
}

export type PetEvent =
  | { type: "clip-ended"; roll: number }
  | { type: "click"; roll: number }
  | { type: "drag-start" }
  | { type: "drag-end"; thrown: boolean }
  | { type: "throw-rest"; impactSpeed: number }
  | { type: "play"; name: string }
  | { type: "sleep" }
  | { type: "wake" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "reset" };

export interface StepContext {
  catalog: Catalog;
  rng: () => number;
  x: number;
  y: number;
  areas: Rect[];
  stageWidth: number;
  extraNames?: string[];
  sleep?: SleepClips;
}

export type RollKind = "idle" | "turn" | "move" | "action";

export function rollKind(roll: number, weights: Catalog["weights"]): RollKind {
  const topEnd = (weights.idle + weights.turn + weights.move) / 100;
  if (roll < weights.idle / 100) return "idle";
  if (roll < (weights.idle + weights.turn) / 100) return "turn";
  if (roll < topEnd) return "move";
  return "action";
}

export function pick<T>(pool: readonly T[], rng: () => number, exclude?: T): T {
  const entries = exclude === undefined ? pool : pool.filter((item) => item !== exclude);
  const source = entries.length > 0 ? entries : pool;
  const index = Math.min(source.length - 1, Math.floor(rng() * source.length));
  return source[index];
}

function pickCategory(catalog: Catalog, facing: Facing, rng: () => number) {
  const available = catalog.categories.filter((category) => category.actions.length > 0);
  const filtered = available.filter((category) => !(category.noMirror && facing === "right"));
  const eligible = filtered.length > 0 ? filtered : available;
  const total = eligible.reduce((sum, category) => sum + category.weight, 0) || 1;
  let cursor = rng() * total;
  for (const category of eligible) {
    cursor -= category.weight;
    if (cursor <= 0) return category;
  }
  return eligible[eligible.length - 1];
}

function base(action: string, facing: Facing, phase: Phase, loop: boolean, move: PixelMove | null): PetState {
  return { phase, action, facing, paused: false, loop, move, squash: null, sleep: null };
}

export function initialState(catalog: Catalog): PetState {
  return base(catalog.idle[0], "left", "chain", false, null);
}

function chainState(stateFacing: Facing, current: string, roll: number, ctx: StepContext): PetState {
  const { catalog, rng, x, y, areas, stageWidth } = ctx;
  const kind = rollKind(roll, catalog.weights);
  if (kind === "idle") return base(pick(catalog.idle, rng, current), stateFacing, "chain", false, null);
  if (kind === "turn") return base(pick(catalog.turn, rng, current), stateFacing, "chain", false, null);
  if (kind === "move") {
    const name = pick(
      catalog.moves.map((move) => move.name),
      rng,
      current,
    );
    const planned = planFor(catalog, name, stateFacing, x, y, areas, stageWidth, rng);
    if (!planned) return base(pick(catalog.idle, rng, current), stateFacing, "chain", false, null);
    return base(name, planned.facing, "chain", false, planned.move);
  }
  const category = pickCategory(catalog, stateFacing, rng);
  const pool = category?.actions ?? catalog.idle;
  return base(pick(pool, rng, current), stateFacing, "chain", false, null);
}

function planFor(
  catalog: Catalog,
  name: string,
  facing: Facing,
  x: number,
  y: number,
  areas: Rect[],
  stageWidth: number,
  rng: () => number,
): { facing: Facing; move: PixelMove } | null {
  const spec = moveSpec(catalog, name);
  if (!spec) return null;
  const scale = stageWidth / catalog.stage.referenceWidth;
  const center = windowCenter(x, y, stageWidth);
  const dir: 1 | -1 = facing === "right" ? 1 : -1;
  const distance = Math.floor(spec.minDist * scale + rng() * Math.max(spec.maxDist - spec.minDist, 0) * scale);
  const target = planMovePixels({
    cx: center.cx,
    cy: center.cy,
    dir,
    minDist: spec.minDist * scale,
    maxDist: spec.maxDist * scale,
    margin: spec.margin,
    halfW: stageWidth / 2,
    sideAllow: sideAllow(stageWidth),
    areas,
    distance,
  });
  if (!target) return null;
  const topLeft = topLeftFromCenter(target.targetCx, target.targetCy, stageWidth);
  return {
    facing,
    move: { fromX: x, fromY: y, toX: topLeft.x, toY: topLeft.y, leadSec: spec.leadSec, tailSec: spec.tailSec },
  };
}

function canPlay(catalog: Catalog, name: string, extraNames: string[]): boolean {
  return menuGroups(catalog, extraNames).some((group) => group.names.includes(name));
}

function sleepClips(ctx: StepContext): SleepClips {
  return ctx.sleep ?? { enter: SLEEP_ENTER, loop: SLEEP_LOOP, wake: SLEEP_WAKE };
}

function enterSleep(facing: Facing, clips: SleepClips): PetState {
  return { ...base(clips.enter, facing, "sleep", false, null), sleep: "enter" };
}

function loopSleep(facing: Facing, clips: SleepClips): PetState {
  return { ...base(clips.loop, facing, "sleep", true, null), sleep: "loop" };
}

function wakeSleep(facing: Facing, clips: SleepClips): PetState {
  return { ...base(clips.wake, facing, "sleep", false, null), sleep: "wake" };
}

export function reduce(state: PetState, event: PetEvent, ctx: StepContext): PetState {
  const extra = ctx.extraNames ?? [];
  if (event.type === "pause") return { ...state, paused: true };
  if (event.type === "resume") return { ...state, paused: false };
  if (event.type === "reset") return initialState(ctx.catalog);
  if (state.paused && event.type !== "play" && event.type !== "sleep" && event.type !== "wake") return state;
  if (event.type === "play") {
    if (!canPlay(ctx.catalog, event.name, extra)) return state;
    return base(event.name, state.facing, "scripted", false, null);
  }
  const clips = sleepClips(ctx);
  if (event.type === "sleep") return enterSleep(state.facing, clips);
  if (event.type === "wake") return state.phase === "sleep" ? wakeSleep(state.facing, clips) : state;
  if (event.type === "click") {
    if (state.phase === "drag" || state.phase === "throw") return state;
    if (state.phase === "sleep") return wakeSleep(state.facing, clips);
    return base(pick(ctx.catalog.clicks, ctx.rng), state.facing, "reaction", false, null);
  }
  if (event.type === "drag-start") return base(ctx.catalog.drag[0], state.facing, "drag", true, null);
  if (event.type === "drag-end") {
    if (!event.thrown) return chainState(state.facing, state.action, 0, ctx);
    return base(ctx.catalog.drag[0], state.facing, "throw", true, null);
  }
  if (event.type === "throw-rest") {
    const next = chainState(state.facing, state.action, 0, ctx);
    return { ...next, squash: event.impactSpeed > SQ_SOFT_SPEED ? landingSquash(event.impactSpeed) : null };
  }
  if (event.type === "clip-ended") {
    if (state.phase === "drag" || state.phase === "throw") return state;
    if (state.phase === "sleep" && state.sleep === "loop") return state;
    if (state.phase === "sleep" && state.sleep === "enter") return loopSleep(state.facing, clips);
    if (state.phase === "sleep" && state.sleep === "wake") return chainState(state.facing, state.action, event.roll, ctx);
    let facing = state.facing;
    if (ctx.catalog.turn.includes(state.action)) facing = facing === "left" ? "right" : "left";
    return chainState(facing, state.action, event.roll, ctx);
  }
  return state;
}

export function mirrorFor(facing: Facing): boolean {
  return facing === "right";
}

export function menuFor(
  catalog: Catalog,
  extraNames: string[],
  present?: ReadonlySet<string>,
  sleepNames?: readonly string[],
): MenuGroup[] {
  return groupsForMenu(catalog, extraNames, present, sleepNames);
}

export function bodyFits(stageWidth: number): { width: number; height: number } {
  return {
    width: (240 / 640) * stageWidth,
    height: (285 / 360) * stageHeight(stageWidth),
  };
}

export { groupsForMenu };
