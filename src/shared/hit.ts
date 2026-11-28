import { pointInHitBox, type Rect } from "./geometry.js";

export const ALPHA_THRESHOLD = 24;

export function chooseHitStrategy(samples: number[]): "pixel" | "box" {
  if (samples.length === 0) return "box";
  if (samples.every((alpha) => alpha >= 250)) return "box";
  if (samples.every((alpha) => alpha < ALPHA_THRESHOLD)) return "box";
  return "pixel";
}

/** 把屏幕坐标换成窗口内容坐标。两边单位不一致时按内容尺寸缩回去。 */
export function probeLocalPoint(input: {
  cursorX: number;
  cursorY: number;
  boundsX: number;
  boundsY: number;
  boundsWidth: number;
  boundsHeight: number;
  contentWidth: number;
  contentHeight: number;
}): { x: number; y: number } {
  const scaleX = input.boundsWidth > 0 ? input.contentWidth / input.boundsWidth : 1;
  const scaleY = input.boundsHeight > 0 ? input.contentHeight / input.boundsHeight : 1;
  return { x: (input.cursorX - input.boundsX) * scaleX, y: (input.cursorY - input.boundsY) * scaleY };
}

/** 角色身体的几何热区，用在透明通道采样失败时。胶囊带本身不算身体。 */
export function characterBodyHit(input: {
  localX: number;
  localY: number;
  windowWidth: number;
  windowHeight: number;
  band: number;
}): boolean {
  const stageHeight = input.windowHeight - input.band;
  if (stageHeight <= 0 || input.windowWidth <= 0) return false;
  const y = input.localY - input.band;
  if (input.localX < 0 || y < 0 || input.localX >= input.windowWidth || y >= stageHeight) return false;
  return pointInHitBox(input.localX, y, input.windowWidth, stageHeight);
}

export function isSpriteHit(input: {
  strategy: "pixel" | "box";
  alpha: number;
  localX: number;
  localY: number;
  stageWidth: number;
  stageHeight: number;
}): boolean {
  if (input.strategy === "pixel") return input.alpha >= ALPHA_THRESHOLD;
  return pointInHitBox(input.localX, input.localY, input.stageWidth, input.stageHeight);
}

/**
 * 透明区域立即穿透。菜单是系统菜单，不需要在窗口余量里留住鼠标。
 * 拖拽或菜单打开时 busy，穿透必须关掉，否则松手事件会丢。
 */
export function decideIgnore(input: {
  bounds: Rect;
  point: { x: number; y: number };
  hit: boolean;
  busy: boolean;
  chrome: boolean;
}): boolean {
  if (input.chrome) return false;
  if (input.busy) return false;
  const { bounds, point } = input;
  const inside =
    point.x >= bounds.x && point.x < bounds.x + bounds.width && point.y >= bounds.y && point.y < bounds.y + bounds.height;
  if (!inside) return true;
  return !input.hit;
}

export function classifyPress(distance: number, threshold = 5): "click" | "drag" {
  return distance >= threshold ? "drag" : "click";
}
