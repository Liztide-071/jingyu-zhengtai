/** 开放平台用量。只解析登录会话返回的 token 数，不接收 API Key。 */

export const PLATFORM_ORIGIN = "https://platform.deepseek.com";
export const PLATFORM_AMOUNT_PATH = "/api/v0/usage/by_api_key/amount";
export const PLATFORM_SUMMARY_PATH = "/api/v0/users/get_user_summary";
export const SHANGHAI_OFFSET_SEC = 8 * 60 * 60;
export const USAGE_SHARD_SEC = 30 * 24 * 60 * 60;

const TOKEN_FIELDS = ["PROMPT_CACHE_HIT_TOKEN", "PROMPT_CACHE_MISS_TOKEN", "RESPONSE_TOKEN"] as const;

export interface UsageRange {
  start: number;
  end: number;
  tz: number;
}

/** 上海日历日的左闭右开区间。tz 为 +8 小时的秒数。 */
export function shanghaiUsageRange(now: Date): UsageRange {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  const start = Math.floor(Date.UTC(year, month - 1, day) / 1000) - SHANGHAI_OFFSET_SEC;
  return { start, end: start + 24 * 60 * 60, tz: SHANGHAI_OFFSET_SEC };
}

export function platformSummaryUrl(): string {
  return new URL(PLATFORM_SUMMARY_PATH, PLATFORM_ORIGIN).toString();
}

/** 从上海日 2024-07-01 起到 end，按 30 天切段。某一段失败则整段合计作废，不拿残缺数字当总用量。 */
export function usageShards(end: number, start = Math.floor(Date.UTC(2024, 6, 1) / 1000) - SHANGHAI_OFFSET_SEC): UsageRange[] {
  const shards: UsageRange[] = [];
  let cursor = start;
  while (cursor < end) {
    const next = Math.min(end, cursor + USAGE_SHARD_SEC);
    shards.push({ start: cursor, end: next, tz: SHANGHAI_OFFSET_SEC });
    cursor = next;
  }
  return shards;
}

export function platformAmountUrl(range: UsageRange): string {
  const url = new URL(PLATFORM_AMOUNT_PATH, PLATFORM_ORIGIN);
  url.searchParams.set("start", String(range.start));
  url.searchParams.set("end", String(range.end));
  url.searchParams.set("tz", String(range.tz));
  return url.toString();
}

export function isPlatformPageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "deepseek.com" || url.hostname.endsWith(".deepseek.com"));
  } catch {
    return false;
  }
}

export type PlatformOutcome = "ok" | "signed-out" | "error";

export function platformOutcome(body: unknown): PlatformOutcome {
  if (!body || typeof body !== "object") return "error";
  const code = (body as { code?: unknown }).code;
  if (code === 40002 || code === 40003) return "signed-out";
  if (code !== 0) return "error";
  const biz = (body as { data?: { biz_code?: unknown } }).data?.biz_code;
  if (biz !== undefined && biz !== 0) return "error";
  return "ok";
}

function integerField(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return null;
}

/**
 * 把命中、未命中和输出 token 相加。REQUEST 是请求次数，不计入。
 * 结构读不出来时返回 null，调用方不要改成 0。
 */
export function sumPlatformAmount(body: unknown, start: number, end: number): number | null {
  if (platformOutcome(body) !== "ok") return null;
  const series = (body as { data?: { biz_data?: { series?: unknown } } }).data?.biz_data?.series;
  if (!Array.isArray(series)) return null;
  let total = 0;
  for (const row of series) {
    if (!row || typeof row !== "object") return null;
    const buckets = (row as { buckets?: unknown }).buckets;
    if (!Array.isArray(buckets)) return null;
    for (const bucket of buckets) {
      if (!bucket || typeof bucket !== "object") return null;
      const time = (bucket as { time?: unknown }).time;
      if (typeof time !== "number") return null;
      if (time < start || time >= end) continue;
      const usage = (bucket as { usage?: unknown }).usage;
      if (!usage || typeof usage !== "object") return null;
      const record = usage as Record<string, unknown>;
      let saw = false;
      for (const field of TOKEN_FIELDS) {
        if (record[field] === undefined) continue;
        const parsed = integerField(record[field]);
        if (parsed === null) return null;
        total += parsed;
        saw = true;
      }
      if (!saw) return null;
    }
  }
  return total;
}

function moneyCents(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.round(value * 100);
  if (typeof value !== "string" || !/^\d+(\.\d+)?$/.test(value)) return null;
  const [whole, frac = ""] = value.split(".");
  const padded = `${frac}00`.slice(0, 2);
  return Number(whole) * 100 + Number(padded);
}

function centsToMoney(cents: number): string {
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, "0");
  return `${whole}.${frac}`;
}

/** 充值钱包加赠送钱包。读不出官方数字时返回 null。 */
export function platformBalance(body: unknown): { currency: string; total: string } | null {
  if (platformOutcome(body) !== "ok") return null;
  const data = (body as { data?: { biz_data?: Record<string, unknown> } }).data?.biz_data;
  if (!data) return null;
  const rows = [
    ...(Array.isArray(data.normal_wallets) ? data.normal_wallets : []),
    ...(Array.isArray(data.bonus_wallets) ? data.bonus_wallets : []),
  ];
  let cents = 0;
  let saw = false;
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as { currency?: unknown; balance?: unknown };
    if (record.currency !== "CNY") continue;
    const part = moneyCents(record.balance);
    if (part === null) return null;
    cents += part;
    saw = true;
  }
  if (!saw) return null;
  return { currency: "CNY", total: centsToMoney(cents) };
}

/** 本轮 = 新的今日用量 − 上一次保存的今日用量，然后用新值覆盖快照。没有上一次时从这一次起算。 */
export function nextRound(previous: number | null, next: number | null): { round: number; snapshot: number } | null {
  if (next === null || !Number.isInteger(next) || next < 0) return null;
  if (previous !== null && (!Number.isInteger(previous) || previous < 0 || next < previous)) return null;
  return { round: previous === null ? 0 : next - previous, snapshot: next };
}

/** 页面内读取用量。返回值里没有登录 token，也没有 api_key。 */
export function platformProbeScript(url: string): string {
  return `(() => {
    const target = ${JSON.stringify(url)};
    const readToken = () => {
      const keys = ["userToken", "token", "USER_TOKEN"];
      for (const key of keys) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (typeof parsed === "string" && parsed) return parsed;
          if (parsed && typeof parsed.value === "string" && parsed.value) return parsed.value;
          if (parsed && typeof parsed.token === "string" && parsed.token) return parsed.token;
        } catch {
          if (!raw.startsWith("{") && !raw.startsWith("[")) return raw;
        }
      }
      return "";
    };
    const strip = (value) => {
      if (!value || typeof value !== "object") return value;
      if (Array.isArray(value)) return value.map(strip);
      const out = {};
      for (const key of Object.keys(value)) {
        if (key === "api_key" || key === "sensitive_id" || key === "tracking_id" || key === "token") continue;
        out[key] = strip(value[key]);
      }
      return out;
    };
    const token = readToken();
    const headers = { Accept: "application/json", "x-client-platform": "web" };
    if (token) headers.Authorization = "Bearer " + token;
    return fetch(target, { headers, credentials: "include" }).then(async (response) => {
      let body = null;
      try { body = await response.json(); } catch { return { kind: "error" }; }
      const code = body && body.code;
      if (response.status === 401 || code === 40002 || code === 40003) return { kind: "signed-out" };
      return { kind: "body", body: strip(body) };
    }).catch(() => ({ kind: "error" }));
  })()`;
}
