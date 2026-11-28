/** 插件内 overlay 舞台。CSS：width 462px，height calc(462px * 9/16) = 259.875px。 */
export const OVERLAY_WIDTH = 462;
export const OVERLAY_HEIGHT_EXACT = (OVERLAY_WIDTH * 9) / 16;

export const SIZE_STEPS = [
  { id: "small", label: "更小", scale: 0.75 },
  { id: "overlay", label: "与插件内一致", scale: 1 },
  { id: "large", label: "稍大", scale: 1.25 },
] as const;

export function windowSize(scale = 1): { width: number; height: number; exactHeight: number } {
  const width = Math.round(OVERLAY_WIDTH * scale);
  const exactHeight = (width * 9) / 16;
  return { width, height: Math.max(1, Math.round(exactHeight)), exactHeight };
}

export function isSizeScale(scale: number): boolean {
  return SIZE_STEPS.some((step) => step.scale === scale);
}

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * macOS 在窗口创建时 resizable:false 之后会忽略 setBounds / setSize。
 * 调用方必须先 unlock，再写入 bounds，最后 lock。三档以外的缩放返回 null，不改窗口。
 */
export function resizeOperations(current: { x: number; y: number }, scale: number): WindowBounds | null {
  if (!isSizeScale(scale)) return null;
  const size = windowSize(scale);
  return { x: current.x, y: current.y, width: size.width, height: size.height };
}
