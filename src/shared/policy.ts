/** 不注册登录项。用户自己把应用留在程序坞或手动打开。 */
export const AUTOSTART = false;

export function allowsRequest(url: string): boolean {
  return url.startsWith("bluefin:") || url.startsWith("file:") || url.startsWith("devtools:");
}

export interface SavedState {
  x?: number;
  y?: number;
  scale?: number;
  paused?: boolean;
  /** 头顶余额胶囊。缺省表示显示。 */
  overlay?: boolean;
  /** 头顶用量胶囊。缺省表示显示，没有读到数字时仍然不画。 */
  usageOverlay?: boolean;
  totalShown?: boolean;
  todayShown?: boolean;
  roundShown?: boolean;
  taskSide?: "left" | "right";
  taskBanners?: boolean;
}

const SCALES = new Set([0.75, 1, 1.25]);

/** 只保留位置、缩放和暂停。其它字段（包括任何像密钥的字段）丢掉。 */
export function sanitizeState(input: unknown): SavedState {
  if (!input || typeof input !== "object") return {};
  const record = input as Record<string, unknown>;
  const saved: SavedState = {};
  if (typeof record.x === "number" && Number.isFinite(record.x)) saved.x = record.x;
  if (typeof record.y === "number" && Number.isFinite(record.y)) saved.y = record.y;
  if (typeof record.scale === "number" && SCALES.has(record.scale)) saved.scale = record.scale;
  if (typeof record.paused === "boolean") saved.paused = record.paused;
  if (typeof record.overlay === "boolean") saved.overlay = record.overlay;
  if (typeof record.usageOverlay === "boolean") saved.usageOverlay = record.usageOverlay;
  if (typeof record.totalShown === "boolean") saved.totalShown = record.totalShown;
  if (typeof record.todayShown === "boolean") saved.todayShown = record.todayShown;
  if (typeof record.roundShown === "boolean") saved.roundShown = record.roundShown;
  if (record.taskSide === "left" || record.taskSide === "right") saved.taskSide = record.taskSide;
  if (typeof record.taskBanners === "boolean") saved.taskBanners = record.taskBanners;
  return saved;
}

export function claimInstance(gotLock: boolean): "primary" | "secondary" {
  return gotLock ? "primary" : "secondary";
}
