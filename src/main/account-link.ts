import { BrowserWindow, ipcMain, safeStorage } from "electron";
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PRODUCT_NAME } from "../shared/product.js";
import { SETTINGS_ALWAYS_ON_TOP_LEVEL } from "./window-focus.js";
import {
  MODEST_REFRESH_MS,
  OFFICIAL_BALANCE_URL,
  isOfficialBalanceUrl,
  parseBalanceBody,
  planAccountSave,
  publicAccountStatus,
  redactSecret,
  type BalancePhase,
  type ProviderBalance,
  type PublicAccountStatus,
} from "../shared/account-status.js";

interface StoredLink {
  enabled: boolean;
}

export function installAccountLink(
  dirname: string,
  userData: string,
  hooks?: { onVisibility?: (open: boolean) => void; onStatus?: (status: PublicAccountStatus) => void },
): {
  open(): void;
  focus(): void;
  refresh(): Promise<void>;
  disconnect(): void;
  status(): PublicAccountStatus;
} {
  const settingsPath = path.join(userData, "balance-link.json");
  const keyPath = path.join(userData, "balance-key.bin");
  let settings = readSettings(settingsPath);
  const keyExists = () => existsSync(keyPath);
  let phase: BalancePhase = settings.enabled ? "unconfigured" : "disconnected";
  let message = "";
  let balance: ProviderBalance | null = null;
  let timer: NodeJS.Timeout | null = null;
  let panel: BrowserWindow | null = null;

  const publish = () => {
    const status = current();
    panel?.webContents.send("account-status", status);
    hooks?.onStatus?.(status);
  };
  const current = (): PublicAccountStatus =>
    publicAccountStatus({
      enabled: settings.enabled,
      hasKey: keyExists(),
      phase: settings.enabled && keyExists() ? phase : settings.enabled ? "unconfigured" : "disconnected",
      message,
      balance,
      now: new Date(),
    });

  const raise = () => {
    if (!panel || panel.isDestroyed()) return;
    hooks?.onVisibility?.(true);
    panel.setAlwaysOnTop(true, SETTINGS_ALWAYS_ON_TOP_LEVEL);
    panel.show();
    panel.moveTop();
    panel.focus();
    panel.webContents.focus();
    void panel.webContents.executeJavaScript("document.querySelector('#key')?.focus()").catch(() => undefined);
  };
  const open = () => {
    if (panel && !panel.isDestroyed()) {
      raise();
      publish();
      return;
    }
    panel = new BrowserWindow({
      width: 440,
      height: 640,
      show: false,
      title: `${PRODUCT_NAME} · 余额与今日用量`,
      resizable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      focusable: true,
      webPreferences: {
        preload: path.join(dirname, "preload.cjs"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
      },
    });
    panel.setAlwaysOnTop(true, SETTINGS_ALWAYS_ON_TOP_LEVEL);
    panel.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    panel.setMenuBarVisibility(false);
    panel.on("closed", () => {
      panel = null;
      hooks?.onVisibility?.(false);
    });
    panel.once("ready-to-show", raise);
    panel.webContents.on("did-finish-load", publish);
    void panel.loadFile(path.join(dirname, "stats.html"));
  };

  const refresh = async () => {
    const key = readKey(keyPath);
    if (!keyExists() || !key) {
      phase = settings.enabled ? "unconfigured" : "disconnected";
      message = settings.enabled ? "还没有本机保存的 API Key。" : "";
      publish();
      return;
    }
    if (!settings.enabled) {
      settings = { enabled: true };
      writeFileSync(settingsPath, JSON.stringify(settings));
      arm();
    }
    if (!isOfficialBalanceUrl(OFFICIAL_BALANCE_URL)) {
      phase = "error";
      message = "余额地址不是官方接口，已拒绝发送密钥。";
      publish();
      return;
    }
    phase = "refreshing";
    message = "正在读取供应商账户余额。这一步不调用模型。";
    publish();
    try {
      const response = await fetch(OFFICIAL_BALANCE_URL, {
        method: "GET",
        redirect: "error",
        headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      });
      if (response.status === 401 || response.status === 403) {
        phase = "denied";
        balance = null;
        message = `官方余额接口拒绝了这把密钥（HTTP ${response.status}）。没有可显示的余额。`;
        publish();
        return;
      }
      if (!response.ok) {
        phase = balance ? "stale" : "error";
        message = `余额接口返回 HTTP ${response.status}。${balance ? "下面仍是上一次读到的数字，并标出读取时间。" : "没有上一次的数字。"}`;
        publish();
        return;
      }
      const parsed = parseBalanceBody(await response.json(), new Date().toISOString());
      if (!parsed.ok) {
        phase = balance ? "stale" : "error";
        message = parsed.reason;
        publish();
        return;
      }
      balance = parsed.snapshot;
      phase = "ready";
      message = "余额来自 DeepSeek API 账户。今日用量仍然不可用。";
      publish();
    } catch (error) {
      phase = balance ? "stale" : "error";
      message = redactSecret(error instanceof Error ? error.message : "余额请求失败", key);
      publish();
    }
  };

  const arm = () => {
    if (timer) clearInterval(timer);
    timer = null;
    if (settings.enabled && keyExists()) timer = setInterval(() => void refresh(), MODEST_REFRESH_MS);
  };

  const disconnect = () => {
    settings = { enabled: false };
    writeFileSync(settingsPath, JSON.stringify(settings));
    rmSync(keyPath, { force: true });
    balance = null;
    phase = "disconnected";
    message = "";
    arm();
    publish();
  };

  ipcMain.on("account-open", () => open());
  ipcMain.on("account-refresh", () => void refresh());
  ipcMain.on("account-disconnect", () => disconnect());
  ipcMain.on("account-save", (_event, payload: { enabled?: boolean; key?: string }) => {
    const plan = planAccountSave(payload);
    settings = { enabled: plan.enabled };
    writeFileSync(settingsPath, JSON.stringify(settings));
    arm();
    if (plan.keyToStore) {
      const stored = storeKey(keyPath, plan.keyToStore);
      if (!stored.ok) {
        phase = "error";
        message = stored.reason;
        publish();
        return;
      }
    }
    if (!plan.enabled) {
      phase = "disconnected";
      balance = null;
      message = "";
      publish();
      return;
    }
    void refresh();
  });

  return { open, focus: raise, refresh, disconnect, status: current };
}

function readSettings(file: string): StoredLink {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as { enabled?: boolean };
    return { enabled: parsed.enabled === true };
  } catch {
    return { enabled: false };
  }
}

function storeKey(file: string, key: string): { ok: true } | { ok: false; reason: string } {
  if (!safeStorage.isEncryptionAvailable()) {
    return { ok: false, reason: `这台系统不能安全保存密钥，${PRODUCT_NAME}没有把密钥写到磁盘。` };
  }
  writeFileSync(file, safeStorage.encryptString(key));
  try {
    chmodSync(file, 0o600);
  } catch {
    /* Windows 没有 POSIX 权限位。加密仍然由系统密钥链完成。 */
  }
  return { ok: true };
}

function readKey(file: string): string | null {
  if (!existsSync(file) || !safeStorage.isEncryptionAvailable()) return null;
  try {
    return safeStorage.decryptString(readFileSync(file));
  } catch {
    return null;
  }
}
