/** 供应商账户余额，以及「今日用量不可用」的纯状态。这里没有示例数字。 */

export const OFFICIAL_BALANCE_URL = "https://api.deepseek.com/user/balance";
export const MODEST_REFRESH_MS = 10 * 60 * 1000;
export const SHANGHAI = "Asia/Shanghai";

export const TODAY_USAGE_BLOCKER =
  "DeepSeek Harness 0.1.7 没有给独立进程公开、可认证的只读接口，按 Asia/Shanghai 日历日汇总 input、output 和 cache token。会话投影缓存、启动口令、Cookie 和插件私有路由都不是这个接口。鲸鱼正太不读取它们，也不为了统计去调用模型。DSH 进程可以开着，但那不会自动把用量交出来。";

export interface ProviderBalance {
  kind: "provider-balance";
  source: typeof OFFICIAL_BALANCE_URL;
  fetchedAt: string;
  isAvailable: boolean | null;
  accounts: Array<{
    currency: string;
    total: string;
    granted: string;
    toppedUp: string;
    scope: "DeepSeek API 密钥账户，不区分模型";
  }>;
  note: "这是供应商账户余额，不是 DeepSeek Harness 的会话或项目统计。";
}

export interface TodayUsage {
  kind: "today-tokens";
  coverage: "unavailable" | "partial" | "supplied-sessions";
  day: string;
  timeZone: typeof SHANGHAI;
  buckets: {
    input?: number;
    output?: number;
    cacheRead?: number;
    cacheWrite?: number;
  };
  sessionCount: number | null;
  label: string;
  source: string | null;
  fetchedAt: string | null;
  blocker: string | null;
}

export type BalancePhase = "disconnected" | "unconfigured" | "refreshing" | "ready" | "stale" | "denied" | "error";

export interface PublicAccountStatus {
  petIndependent: true;
  animationsNeedDsh: false;
  balanceNeedsDshProcess: false;
  enabled: boolean;
  hasKey: boolean;
  phase: BalancePhase;
  message: string;
  balance: ProviderBalance | null;
  today: TodayUsage;
}

/** 保存只改开关和可选的新密钥。删除密钥不是保存，也不是刷新。 */
export function planAccountSave(payload: { enabled?: boolean; key?: string } | null | undefined): {
  enabled: boolean;
  keyToStore: string | null;
} {
  const enabled = payload?.enabled === true;
  const raw = typeof payload?.key === "string" ? payload.key.trim() : "";
  return { enabled, keyToStore: raw.length > 0 ? raw : null };
}

export function isOfficialBalanceUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.origin === "https://api.deepseek.com" && parsed.pathname === "/user/balance" && parsed.search === "" && parsed.username === "" && parsed.password === "";
  } catch {
    return false;
  }
}

export function shanghaiDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SHANGHAI,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function unavailableToday(now: Date): TodayUsage {
  return {
    kind: "today-tokens",
    coverage: "unavailable",
    day: shanghaiDate(now),
    timeZone: SHANGHAI,
    buckets: {},
    sessionCount: null,
    label: "不可用。不是 0，也不是全天合计。",
    source: null,
    fetchedAt: null,
    blocker: TODAY_USAGE_BLOCKER,
  };
}

export function parseBalanceBody(value: unknown, fetchedAt: string): { ok: true; snapshot: ProviderBalance } | { ok: false; reason: string } {
  if (!value || typeof value !== "object") return { ok: false, reason: "余额响应不是对象" };
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.balance_infos)) return { ok: false, reason: "余额响应缺少 balance_infos" };
  const accounts: ProviderBalance["accounts"] = [];
  for (const item of record.balance_infos) {
    if (!item || typeof item !== "object") return { ok: false, reason: "balance_infos 有无效条目" };
    const row = item as Record<string, unknown>;
    for (const key of ["currency", "total_balance", "granted_balance", "topped_up_balance"] as const) {
      if (typeof row[key] !== "string" || row[key].trim() === "") return { ok: false, reason: `余额条目缺少 ${key}` };
    }
    accounts.push({
      currency: row.currency as string,
      total: row.total_balance as string,
      granted: row.granted_balance as string,
      toppedUp: row.topped_up_balance as string,
      scope: "DeepSeek API 密钥账户，不区分模型",
    });
  }
  return {
    ok: true,
    snapshot: {
      kind: "provider-balance",
      source: OFFICIAL_BALANCE_URL,
      fetchedAt,
      isAvailable: typeof record.is_available === "boolean" ? record.is_available : null,
      accounts,
      note: "这是供应商账户余额，不是 DeepSeek Harness 的会话或项目统计。",
    },
  };
}

export interface UsageSample {
  turn: number;
  step: number;
  buckets: { input?: number; output?: number; cacheRead?: number; cacheWrite?: number };
}

export interface UsageSession {
  id: string;
  included: boolean;
  samples: UsageSample[];
}

/** 只用于测试和将来有公开读接口时的折叠。当前界面不会拿它显示真实用量。 */
export function foldSuppliedSessions(input: {
  now: Date;
  sessions: UsageSession[];
  completeSessionList: boolean;
  sourceClaimsCompleteDay: boolean;
}): TodayUsage {
  const day = shanghaiDate(input.now);
  const latest = new Map<string, UsageSample["buckets"]>();
  let omittedBucket = false;
  let included = 0;
  for (const session of input.sessions) {
    if (!session.included) continue;
    included += 1;
    const seen = new Set<string>();
    for (const sample of session.samples) {
      const slot = `${session.id}:${sample.turn}:${sample.step}`;
      latest.set(slot, sample.buckets);
      seen.add(slot);
      if (sample.buckets.input === undefined || sample.buckets.output === undefined || sample.buckets.cacheRead === undefined || sample.buckets.cacheWrite === undefined) {
        omittedBucket = true;
      }
    }
    void seen;
  }
  const totals: TodayUsage["buckets"] = {};
  const keys = ["input", "output", "cacheRead", "cacheWrite"] as const;
  for (const key of keys) {
    let sum = 0;
    let any = false;
    let missing = false;
    for (const buckets of latest.values()) {
      const value = buckets[key];
      if (value === undefined) missing = true;
      else {
        any = true;
        sum += value;
      }
    }
    if (any && !missing) totals[key] = sum;
    if (missing) omittedBucket = true;
  }
  const partial = !input.completeSessionList || input.sessions.some((session) => !session.included) || omittedBucket || !input.sourceClaimsCompleteDay;
  return {
    kind: "today-tokens",
    coverage: partial ? "partial" : "supplied-sessions",
    day,
    timeZone: SHANGHAI,
    buckets: totals,
    sessionCount: included,
    label: partial ? "只合计已提供的会话，不是全天合计。" : "来源声明这些会话覆盖该上海日已报告的用量。",
    source: "supplied-sessions",
    fetchedAt: input.now.toISOString(),
    blocker: partial ? "不是 DeepSeek Harness 的全天总量。" : null,
  };
}

export function publicAccountStatus(input: {
  enabled: boolean;
  hasKey: boolean;
  phase: BalancePhase;
  message: string;
  balance: ProviderBalance | null;
  now: Date;
}): PublicAccountStatus {
  const today = unavailableToday(input.now);
  if (!input.enabled) {
    return {
      petIndependent: true,
      animationsNeedDsh: false,
      balanceNeedsDshProcess: false,
      enabled: false,
      hasKey: input.hasKey,
      phase: "disconnected",
      message: input.hasKey
        ? "已停止读取余额。密钥还在本机，只有「断开」会删除它。"
        : "余额连接已断开。桌面宠物和动作照常运行，不需要打开 DeepSeek Harness。",
      balance: null,
      today,
    };
  }
  if (!input.hasKey) {
    return {
      petIndependent: true,
      animationsNeedDsh: false,
      balanceNeedsDshProcess: false,
      enabled: true,
      hasKey: false,
      phase: "unconfigured",
      message: "还没有本机保存的 API Key。鲸鱼正太不会读取 ~/.dsh 或现有的密钥文件。",
      balance: null,
      today,
    };
  }
  return {
    petIndependent: true,
    animationsNeedDsh: false,
    balanceNeedsDshProcess: false,
    enabled: true,
    hasKey: true,
    phase: input.phase,
    message: input.message,
    balance: input.phase === "denied" ? null : input.balance,
    today,
  };
}

export function redactSecret(text: string, secret: string): string {
  if (!secret) return text;
  return text.split(secret).join("[redacted]");
}
