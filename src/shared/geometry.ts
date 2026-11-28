export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const rectRight = (rect: Rect): number => rect.x + rect.width;
export const rectBottom = (rect: Rect): number => rect.y + rect.height;

export function pointInRect(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x < rectRight(rect) && y >= rect.y && y < rectBottom(rect);
}

export function indexAtPoint(rects: Rect[], x: number, y: number): number {
  for (let i = 0; i < rects.length; i += 1) {
    if (pointInRect(rects[i], x, y)) return i;
  }
  return -1;
}

export function distToRectSq(rect: Rect, x: number, y: number): number {
  const dx = Math.max(rect.x - x, 0, x - rectRight(rect));
  const dy = Math.max(rect.y - y, 0, y - rectBottom(rect));
  return dx * dx + dy * dy;
}

export function nearestIndex(rects: Rect[], x: number, y: number): number {
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < rects.length; i += 1) {
    const distance = distToRectSq(rects[i], x, y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
}

export function clampPointInRect(rect: Rect, x: number, y: number): { x: number; y: number } {
  return {
    x: Math.min(Math.max(x, rect.x), rectRight(rect) - 1),
    y: Math.min(Math.max(y, rect.y), rectBottom(rect) - 1),
  };
}

/** 点已在某块工作区内则不动；落在空洞里则夹进最近的一块屏。 */
export function clampPointToRegion(rects: Rect[], x: number, y: number): { x: number; y: number } {
  if (indexAtPoint(rects, x, y) >= 0) return { x, y };
  const index = nearestIndex(rects, x, y);
  return index < 0 ? { x, y } : clampPointInRect(rects[index], x, y);
}

export function stageHeight(stageWidth: number): number {
  return (stageWidth * 360) / 640;
}

export function sideAllow(stageWidth: number): number {
  return (200 / 640) * stageWidth;
}

export interface AnchorInput {
  marginX: number;
  marginY: number;
  stageWidth: number;
  area: Rect;
}

/** 插件内默认角落：主屏工作区右上，边距与 dsh-pet@0.2.12 的 pets[0] 相同。 */
export function anchorTopRight(input: AnchorInput): { x: number; y: number } {
  const height = stageHeight(input.stageWidth);
  return {
    x: input.area.x + input.area.width - input.stageWidth - input.marginX,
    y: input.area.y + input.marginY,
  };
}

export function windowCenter(x: number, y: number, stageWidth: number): { cx: number; cy: number } {
  return { cx: x + stageWidth / 2, cy: y + stageHeight(stageWidth) / 2 };
}

export function topLeftFromCenter(cx: number, cy: number, stageWidth: number): { x: number; y: number } {
  return { x: cx - stageWidth / 2, y: cy - stageHeight(stageWidth) / 2 };
}

export interface MovePlanInput {
  cx: number;
  cy: number;
  dir: 1 | -1;
  minDist: number;
  maxDist: number;
  margin: number;
  halfW: number;
  sideAllow: number;
  areas: Rect[];
  distance: number;
}

/**
 * 水平漫游。落点的身体两侧都要落在某块工作区上，允许跨过贴在一起的屏幕，不允许走进空洞。
 * 返回的是身体中心的目标像素，不是比例。
 */
export function planMovePixels(input: MovePlanInput): { targetCx: number; targetCy: number } | null {
  if (input.areas.length === 0) return null;
  const target = input.cx + input.dir * input.distance;
  const bodyHalf = input.halfW - input.sideAllow;
  const left = target - bodyHalf - input.margin;
  const right = target + bodyHalf + input.margin;
  if (indexAtPoint(input.areas, left, input.cy) < 0) return null;
  if (indexAtPoint(input.areas, right, input.cy) < 0) return null;
  return { targetCx: target, targetCy: input.cy };
}

export interface PixelMove {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  leadSec: number;
  tailSec: number;
}

export function movePosition(plan: PixelMove, clipSec: number, durationSec: number): { x: number; y: number } {
  if (clipSec <= plan.leadSec) return { x: plan.fromX, y: plan.fromY };
  const moveEnd = Math.max(plan.leadSec, durationSec - plan.tailSec);
  if (clipSec >= moveEnd) return { x: plan.toX, y: plan.toY };
  const span = Math.max(moveEnd - plan.leadSec, 0.001);
  const u = (clipSec - plan.leadSec) / span;
  return {
    x: plan.fromX + (plan.toX - plan.fromX) * u,
    y: plan.fromY + (plan.toY - plan.fromY) * u,
  };
}

export function hitBoxLocal(stageWidth: number, stageHeightPx: number): HitBoxLike {
  return {
    x0: (200 / 640) * stageWidth,
    y0: (50 / 360) * stageHeightPx,
    x1: (440 / 640) * stageWidth,
    y1: (335 / 360) * stageHeightPx,
  };
}

interface HitBoxLike {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function pointInHitBox(x: number, y: number, stageWidth: number, stageHeightPx: number): boolean {
  const box = hitBoxLocal(stageWidth, stageHeightPx);
  return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
}

/** 把窗口左上角夹进一块工作区。窗口比屏幕还大时贴住左上角。 */
export function clampWindow(area: Rect, x: number, y: number, width: number, height: number): { x: number; y: number } {
  const maxX = Math.max(area.x, area.x + area.width - width);
  const maxY = Math.max(area.y, area.y + area.height - height);
  return {
    x: Math.min(Math.max(x, area.x), maxX),
    y: Math.min(Math.max(y, area.y), maxY),
  };
}
