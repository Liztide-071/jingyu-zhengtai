interface BalanceAccount {
  currency: string;
  total: string;
  granted: string;
  toppedUp: string;
  scope: string;
}

interface AccountStatus {
  enabled: boolean;
  hasKey: boolean;
  phase: string;
  message: string;
  balance: {
    fetchedAt: string;
    isAvailable: boolean | null;
    accounts: BalanceAccount[];
    note: string;
    source: string;
  } | null;
  today: {
    day: string;
    label: string;
    blocker: string | null;
    buckets: Record<string, number | undefined>;
  };
}

let focusedKey = false;
const api = (
  window as unknown as {
    bluefin: {
      onAccountStatus(callback: (payload: AccountStatus) => void): void;
      accountSave(payload: { enabled: boolean; key?: string }): void;
      accountRefresh(): void;
      accountDisconnect(): void;
      platformLogin(): void;
      platformLogout(): void;
      platformQuery(): void;
      onPlatformStatus(callback: (payload: { tokens: number | null; message: string }) => void): void;
    };
  }
).bluefin;

function text(id: string): HTMLElement {
  const node = document.querySelector(id);
  if (!node) throw new Error(id);
  return node as HTMLElement;
}

function render(status: AccountStatus): void {
  const box = document.querySelector("#enabled") as HTMLInputElement | null;
  if (box) box.checked = status.enabled;
  text("#message").textContent = status.message;
  const balance = text("#balance");
  if (!status.balance) {
    balance.textContent = "没有可显示的余额。未连接、被拒绝或尚未成功读取时，这里不会出现数字。";
  } else {
    const lines = status.balance.accounts.map(
      (account) =>
        `${account.currency} 总额 ${account.total}（赠送 ${account.granted}，充值 ${account.toppedUp}）。范围：${account.scope}。`,
    );
    const available = status.balance.isAvailable === null ? "接口没有给出是否足够调用。" : status.balance.isAvailable ? "接口标记为足够调用。" : "接口标记为不足够调用。";
    balance.textContent = `${status.balance.note} ${available} 读取时间 ${status.balance.fetchedAt}。来源 ${status.balance.source}。${lines.join("")}`;
  }
  const today = text("#today");
  const buckets = Object.entries(status.today.buckets).filter((entry) => entry[1] !== undefined);
  today.textContent = buckets.length
    ? `${status.today.day} ${status.today.label} ${buckets.map((entry) => `${entry[0]} ${entry[1]}`).join("，")}`
    : `${status.today.day} ${status.today.label} ${status.today.blocker ?? ""}`;
}

api.onAccountStatus((status) => {
  render(status);
  if (focusedKey) return;
  focusedKey = true;
  (document.querySelector("#key") as HTMLInputElement | null)?.focus();
});
document.querySelector("#save")?.addEventListener("click", () => {
  const enabled = (document.querySelector("#enabled") as HTMLInputElement).checked;
  const key = (document.querySelector("#key") as HTMLInputElement).value;
  api.accountSave({ enabled, key });
  (document.querySelector("#key") as HTMLInputElement).value = "";
});
document.querySelector("#refresh")?.addEventListener("click", () => api.accountRefresh());
document.querySelector("#disconnect")?.addEventListener("click", () => {
  (document.querySelector("#enabled") as HTMLInputElement).checked = false;
  api.accountDisconnect();
});
api.onPlatformStatus((status) => {
  const node = document.querySelector("#platform-message");
  if (!node) return;
  const tokens = status.tokens;
  node.textContent =
    typeof tokens === "number" && Number.isInteger(tokens) && tokens >= 0 ? `${status.message} 用量为：${tokens}` : status.message;
});
document.querySelector("#platform-login")?.addEventListener("click", () => api.platformLogin());
document.querySelector("#platform-query")?.addEventListener("click", () => api.platformQuery());
document.querySelector("#platform-logout")?.addEventListener("click", () => api.platformLogout());
