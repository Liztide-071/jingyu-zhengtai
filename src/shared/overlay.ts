import type { PublicAccountStatus, TodayUsage } from "./account-status.js";
import { isSizeScale, windowSize, type WindowBounds } from "./display-size.js";
import { pointInRect, type Rect } from "./geometry.js";

/** 角色舞台上方的透明带。要放下总用量、今日用量、本轮用量和余额。 */
export const OVERLAY_BAND = 132;

export function overlayBand(scale: number): number {
  return Math.max(1, Math.round(OVERLAY_BAND * scale));
}

/** 物理和存档仍用角色舞台左上角。系统窗口向上高出一条胶囊带。 */
export function frameFor(stage: { x: number; y: number }, scale: number): WindowBounds | null {
  if (!isSizeScale(scale)) return null;
  const size = windowSize(scale);
  const band = overlayBand(scale);
  return { x: stage.x, y: stage.y - band, width: size.width, height: size.height + band };
}

export function stageOrigin(frame: { x: number; y: number }, scale: number): { x: number; y: number } {
  return { x: frame.x, y: frame.y + overlayBand(scale) };
}

export interface OverlayModel {
  visible: boolean;
  balanceAmount: string | null;
  usageAmount: string | null;
  band: number;
}

/** 只接受接口返回的数字字符串，不把示例金额写进界面。 */
export function formatBalanceAmount(account: { currency: string; total: string } | null): string | null {
  if (!account) return null;
  const total = account.total.trim();
  if (!/^\d+(\.\d+)?$/.test(total)) return null;
  if (account.currency === "CNY") return `¥${total}`;
  if (account.currency === "USD") return `$${total}`;
  if (!/^[A-Z]{3}$/.test(account.currency)) return null;
  return `${total} ${account.currency}`;
}

/**
 * 官方没有可用 API Key 认证的日用量接口。
 * 现有状态都不是这个来源，所以返回 null，调用方不渲染用量胶囊。
 */
export function usagePillText(today: TodayUsage): string | null {
  if (today.coverage !== "supplied-sessions" || today.source !== "official-usage") return null;
  const parts = [today.buckets.input, today.buckets.output, today.buckets.cacheRead, today.buckets.cacheWrite];
  if (parts.some((part) => typeof part !== "number" || !Number.isInteger(part) || part < 0)) return null;
  let total = 0;
  for (const part of parts) total += part ?? 0;
  return String(total);
}

/** 只有开放平台确实返回了非负整数才显示。失败时不要换成 0。 */
export interface BubbleView {
  id: "total" | "today" | "round" | "balance";
  text: string;
  kind: "usage" | "balance";
}

function usageText(title: "总用量" | "今日用量" | "本轮用量", tokens: number | null, failed: boolean): string | null {
  if (failed && title !== "本轮用量") return `未查询到${title}`;
  if (tokens === null || !Number.isInteger(tokens) || tokens < 0) return null;
  return `${title}为：${tokens}`;
}

export function bubbleViews(input: {
  totalShown: boolean;
  todayShown: boolean;
  roundShown: boolean;
  balanceShown: boolean;
  total: number | null;
  totalFailed: boolean;
  today: number | null;
  todayFailed: boolean;
  round: number | null;
  balanceAmount: string | null;
}): BubbleView[] {
  const views: BubbleView[] = [];
  if (input.totalShown) {
    const text = usageText("总用量", input.total, input.totalFailed);
    if (text) views.push({ id: "total", text, kind: "usage" });
  }
  if (input.todayShown) {
    const text = usageText("今日用量", input.today, input.todayFailed);
    if (text) views.push({ id: "today", text, kind: "usage" });
  }
  if (input.roundShown) {
    const text = usageText("本轮用量", input.round, false);
    if (text) views.push({ id: "round", text, kind: "usage" });
  }
  if (input.balanceShown && input.balanceAmount) views.push({ id: "balance", text: input.balanceAmount, kind: "balance" });
  return views;
}

export function usageBubbleText(tokens: number | null | undefined, wanted: boolean): string | null {
  if (!wanted || tokens === null || tokens === undefined) return null;
  if (!Number.isInteger(tokens) || tokens < 0) return null;
  return String(tokens);
}

export function overlayModel(
  status: PublicAccountStatus,
  balanceWanted: boolean,
  scale: number,
  usage?: { wanted: boolean; tokens: number | null },
): OverlayModel {
  const account = status.balance?.accounts.find((item) => item.currency === "CNY") ?? status.balance?.accounts[0] ?? null;
  const balanceText = status.phase === "denied" ? null : formatBalanceAmount(account);
  const balanceAmount = balanceWanted ? balanceText : null;
  const usageAmount = usageBubbleText(usage?.tokens ?? null, usage?.wanted ?? false);
  return {
    visible: balanceAmount !== null || usageAmount !== null,
    balanceAmount,
    usageAmount,
    band: overlayBand(scale),
  };
}

/** 胶囊本身可点。胶囊带里的空白仍然穿透。 */
export function overlayPointerHit(input: { pills: Rect[]; x: number; y: number; spriteHit: boolean }): boolean {
  if (input.pills.some((pill) => pointInRect(pill, input.x, input.y))) return true;
  return input.spriteHit;
}
