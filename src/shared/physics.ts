import { indexAtPoint, rectBottom, rectRight, stageHeight, type Rect } from "./geometry.js";

/** 与 dsh-pet@0.2.12 shared/physics.ts 公开常量一致，用来保持甩抛手感。 */
export const SPRING_K = 200;
export const SPRING_C = 30;
export const TRAIL_KEEP_MS = 200;
export const RELEASE_WINDOW_MS = 150;
export const RELEASE_STALE_MS = 150;
export const MIN_SPAN_MS = 20;
export const SEG_MIN_DT_MS = 8;
export const DEAD_ZONE_SPEED = 500;
export const MAX_THROW_SPEED = 3600;
export const PEAK_WEIGHT = 0.5;
export const ACCEL_REF = 8000;
export const ACCEL_GAIN_MAX = 0.6;
export const REST_VY = 40;
export const REST_VX = 15;
export const MAX_STEP_DT = 0.05;
export const SQ_SQUASH = 0.55;
export const SQ_DURATION_MS = 220;
export const SQ_SOFT_SPEED = 300;
export const SQ_HARD_SPEED = 1500;
export const SQ_MAX_SQUASH = 0.55;

export interface PhysicsParams {
  gravity: number;
  restitution: number;
  groundFriction: number;
  ceilingBounce: boolean;
  throwPower: number;
}

export interface DragSample {
  t: number;
  x: number;
  y: number;
}

export interface ThrowState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface ThrowBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ThrowSpace {
  bounds: ThrowBounds[];
  areas: Rect[];
  panels: Rect[];
  size: number;
  sideAllow: number;
}

export function throwBoundsIn(area: Rect, size: number, sideAllowPx: number): ThrowBounds {
  return {
    minX: area.x - sideAllowPx,
    minY: area.y,
    maxX: rectRight(area) - size + sideAllowPx,
    maxY: rectBottom(area) - stageHeight(size),
  };
}

export function throwSpace(areas: Rect[], panels: Rect[] | undefined, size: number, sideAllowPx: number): ThrowSpace {
  const panelList = panels && panels.length === areas.length ? panels : areas;
  return {
    bounds: areas.map((area) => throwBoundsIn(area, size, sideAllowPx)),
    areas,
    panels: panelList,
    size,
    sideAllow: sideAllowPx,
  };
}

export function screenOfBox(space: ThrowSpace, x: number, y: number): number {
  const cx = x + space.size / 2;
  const cy = y + stageHeight(space.size) / 2;
  const hit = indexAtPoint(space.areas, cx, cy);
  return hit >= 0 ? hit : nearestFallback(space.areas, cx, cy);
}

function nearestFallback(rects: Rect[], x: number, y: number): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < rects.length; i += 1) {
    const dx = Math.max(rects[i].x - x, 0, x - rectRight(rects[i]));
    const dy = Math.max(rects[i].y - y, 0, y - rectBottom(rects[i]));
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return rects.length === 0 ? -1 : best;
}

export function trimTrail(trail: DragSample[], now: number): DragSample[] {
  const cutoff = now - TRAIL_KEEP_MS;
  let index = 0;
  while (index < trail.length && trail[index].t < cutoff) index += 1;
  return index === 0 ? trail : trail.slice(index);
}

export function springStep(v: number, x: number, target: number, dt: number, power = 1): number {
  return v + ((target - x) * SPRING_K - v * SPRING_C) * power * dt;
}

function softClampSpeed(speed: number): number {
  if (speed <= 0) return 0;
  return MAX_THROW_SPEED * (1 - Math.exp(-speed / MAX_THROW_SPEED));
}

export function estimateReleaseVelocity(
  trail: DragSample[],
  now: number,
  physics: PhysicsParams,
): { vx: number; vy: number } | null {
  if (trail.length === 0) return null;
  const last = trail[trail.length - 1];
  if (now - last.t > RELEASE_STALE_MS) return null;
  const win = trail.filter((sample) => now - sample.t <= RELEASE_WINDOW_MS);
  if (win.length < 2) return null;
  const first = win[0];
  const end = win[win.length - 1];
  const spanMs = end.t - first.t;
  if (spanMs < MIN_SPAN_MS) return null;
  const baseVx = ((end.x - first.x) / spanMs) * 1000;
  const baseVy = ((end.y - first.y) / spanMs) * 1000;
  const baseSpeed = Math.hypot(baseVx, baseVy);
  if (baseSpeed < 1e-6) return null;
  const segSpeeds: { speed: number; tEnd: number }[] = [];
  let px = first.x;
  let py = first.y;
  let pt = first.t;
  for (const sample of win.slice(1)) {
    const dt = sample.t - pt;
    if (dt >= SEG_MIN_DT_MS) {
      segSpeeds.push({ speed: (Math.hypot(sample.x - px, sample.y - py) / dt) * 1000, tEnd: sample.t });
      px = sample.x;
      py = sample.y;
      pt = sample.t;
    }
  }
  const peakSpeed = segSpeeds.length ? Math.max(...segSpeeds.map((segment) => segment.speed)) : baseSpeed;
  let accel = 0;
  if (segSpeeds.length >= 2) {
    const lastSeg = segSpeeds[segSpeeds.length - 1];
    const firstSeg = segSpeeds[0];
    accel = (lastSeg.speed - firstSeg.speed) / Math.max((lastSeg.tEnd - firstSeg.tEnd) / 1000, MIN_SPAN_MS / 1000);
  }
  const speedBeforeClamp =
    ((1 - PEAK_WEIGHT) * baseSpeed + PEAK_WEIGHT * peakSpeed) *
    (1 + Math.min(Math.max(accel, 0) / ACCEL_REF, 1) * ACCEL_GAIN_MAX);
  const speed = softClampSpeed(speedBeforeClamp) * physics.throwPower;
  if (speed < DEAD_ZONE_SPEED) return null;
  return { vx: (baseVx / baseSpeed) * speed, vy: (baseVy / baseSpeed) * speed };
}

export interface ThrowStepResult extends ThrowState {
  screen: number;
  bounced: boolean;
  atRest: boolean;
  impactSpeed: number;
}

export function throwStepRegion(state: ThrowState, dtRaw: number, space: ThrowSpace, physics: PhysicsParams): ThrowStepResult {
  const dt = Math.min(Math.max(dtRaw, 0), MAX_STEP_DT);
  let { x, y, vx, vy } = state;
  vy += physics.gravity * dt;
  x += vx * dt;
  y += vy * dt;
  if (space.areas.length === 0) return { x, y, vx, vy, screen: -1, bounced: false, atRest: false, impactSpeed: 0 };
  let bounced = false;
  let impactSpeed = 0;
  let current = screenOfBox(space, x, y);
  let bounds = space.bounds[current];
  const panel = space.panels[current] ?? space.areas[current];
  const cy = y + stageHeight(space.size) / 2;
  if (x < bounds.minX) {
    if (indexAtPoint(space.panels, panel.x - 1, cy) < 0) {
      x = bounds.minX;
      vx = Math.abs(vx) * physics.restitution;
      bounced = true;
    }
  } else if (x > bounds.maxX) {
    if (indexAtPoint(space.panels, rectRight(panel), cy) < 0) {
      x = bounds.maxX;
      vx = -Math.abs(vx) * physics.restitution;
      bounced = true;
    }
  }
  current = screenOfBox(space, x, y);
  bounds = space.bounds[current];
  const panel2 = space.panels[current] ?? space.areas[current];
  const cx = x + space.size / 2;
  if (y < bounds.minY) {
    if (physics.ceilingBounce && indexAtPoint(space.panels, cx, panel2.y - 1) < 0) {
      y = bounds.minY;
      vy = Math.abs(vy) * physics.restitution;
      bounced = true;
    }
  } else if (y >= bounds.maxY) {
    if (indexAtPoint(space.panels, cx, rectBottom(panel2)) < 0) {
      const incoming = vy;
      y = bounds.maxY;
      vx *= Math.max(0, 1 - physics.groundFriction * dt);
      if (Math.abs(vy) < REST_VY) vy = 0;
      else vy = -Math.abs(vy) * physics.restitution;
      bounced = true;
      impactSpeed = incoming;
    }
  }
  current = screenOfBox(space, x, y);
  bounds = space.bounds[current];
  const speed = Math.hypot(vx, vy);
  const atRest =
    (y >= bounds.maxY - 1 && Math.abs(vy) < 1 && Math.abs(vx) < REST_VX) || (bounced && speed < REST_VY && Math.abs(vy) < 1);
  return { x, y, vx, vy, screen: current, bounced, atRest, impactSpeed };
}

export function landingSquash(impactSpeed: number): number {
  const t = Math.min(Math.max((Math.abs(impactSpeed) - SQ_SOFT_SPEED) / (SQ_HARD_SPEED - SQ_SOFT_SPEED), 0), 1);
  return Math.min(0.8, 1 - t * (1 - SQ_MAX_SQUASH));
}

export function squashScale(u: number, squash = SQ_SQUASH): number {
  if (u < 0.45) {
    const p = u / 0.45;
    return 1 - (1 - squash) * p * p;
  }
  const p = (u - 0.45) / 0.55;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const f = 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
  return Math.min(1.12, squash + (1 - squash) * Math.max(f, 0));
}
