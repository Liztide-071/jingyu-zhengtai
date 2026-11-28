import { BrowserWindow, session, type WebContents } from "electron";
import { PRODUCT_NAME } from "../shared/product.js";
import { SETTINGS_ALWAYS_ON_TOP_LEVEL } from "./window-focus.js";
import {
  PLATFORM_ORIGIN,
  isPlatformPageUrl,
  platformAmountUrl,
  platformOutcome,
  platformProbeScript,
  shanghaiUsageRange,
  sumPlatformAmount,
  type PlatformOutcome,
} from "../shared/platform-usage.js";

const PARTITION = "persist:bluefin-platform";

export interface PlatformPublic {
  signedIn: boolean;
  expired: boolean;
  tokens: number | null;
  message: string;
}

type ProbeResult = { kind: "body"; body: unknown } | { kind: "signed-out" } | { kind: "error" };

export function installPlatformSession(hooks: {
  onVisibility?: (open: boolean) => void;
  onChange?: (status: PlatformPublic) => void;
}): {
  openLogin(): void;
  focus(): void;
  logout(): Promise<void>;
  refresh(): Promise<void>;
  read(url: string): Promise<ProbeResult>;
  readMany(urls: string[]): Promise<ProbeResult[]>;
  status(): PlatformPublic;
} {
  let login: BrowserWindow | null = null;
  let busy = false;
  let state: PlatformPublic = {
    signedIn: false,
    expired: false,
    tokens: null,
    message: "尚未登录开放平台。未登录时不显示用量。",
  };

  const publish = (next: PlatformPublic) => {
    state = next;
    hooks?.onChange?.(state);
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) window.webContents.send("platform-status", state);
    }
  };

  const platformSession = () => {
    const stored = session.fromPartition(PARTITION);
    const agent = stored.getUserAgent().replace(/\sElectron\/\S+/, "");
    if (agent !== stored.getUserAgent()) stored.setUserAgent(agent);
    return stored;
  };

  const readOn = async (contents: WebContents, url: string): Promise<ProbeResult> => {
    const result = (await contents.executeJavaScript(platformProbeScript(url), true)) as ProbeResult;
    if (!result || result.kind === "error") return { kind: "error" };
    if (result.kind === "signed-out") return { kind: "signed-out" };
    const outcome = platformOutcome(result.body);
    if (outcome === "signed-out") return { kind: "signed-out" };
    if (outcome !== "ok") return { kind: "error" };
    return result;
  };

  const runProbe = async (contents: WebContents): Promise<{ outcome: PlatformOutcome; tokens: number | null }> => {
    const range = shanghaiUsageRange(new Date());
    const result = await readOn(contents, platformAmountUrl(range));
    if (result.kind !== "body") return { outcome: result.kind === "signed-out" ? "signed-out" : "error", tokens: null };
    return { outcome: "ok", tokens: sumPlatformAmount(result.body, range.start, range.end) };
  };

  const applyProbe = (probe: { outcome: PlatformOutcome; tokens: number | null }) => {
    if (probe.outcome === "signed-out") {
      publish({
        signedIn: false,
        expired: state.signedIn || state.expired,
        tokens: null,
        message: state.signedIn || state.expired ? "登录已过期，请重新登录。用量已隐藏。" : "尚未登录开放平台。未登录时不显示用量。",
      });
      return;
    }
    if (probe.outcome !== "ok" || probe.tokens === null) {
      if (!state.signedIn) {
        publish({ signedIn: false, expired: false, tokens: null, message: "尚未登录开放平台。未登录时不显示用量。" });
        return;
      }
      publish({
        signedIn: true,
        expired: false,
        tokens: null,
        message: "暂时读不到用量，已隐藏。不会用 0 代替。",
      });
      return;
    }
    publish({
      signedIn: true,
      expired: false,
      tokens: probe.tokens,
      message: "已读取开放平台今日用量（Asia/Shanghai）。",
    });
  };

  const refresh = async () => {
    if (busy) return;
    busy = true;
    const page = login && !login.isDestroyed() ? login.webContents : null;
    let query: BrowserWindow | null = null;
    try {
      const contents = page ?? (query = hiddenWindow()).webContents;
      if (query) await query.loadURL(PLATFORM_ORIGIN);
      applyProbe(await runProbe(contents));
    } catch {
      applyProbe({ outcome: "error", tokens: null });
    } finally {
      busy = false;
      if (query && !query.isDestroyed()) query.destroy();
    }
  };

  const hiddenWindow = () =>
    new BrowserWindow({
      show: false,
      skipTaskbar: true,
      webPreferences: {
        session: platformSession(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

  const openLogin = () => {
    if (login && !login.isDestroyed()) {
      login.show();
      login.focus();
      hooks?.onVisibility?.(true);
      return;
    }
    login = new BrowserWindow({
      width: 980,
      height: 760,
      show: false,
      title: `${PRODUCT_NAME} · 登录开放平台`,
      autoHideMenuBar: true,
      webPreferences: {
        session: platformSession(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    login.setAlwaysOnTop(true, SETTINGS_ALWAYS_ON_TOP_LEVEL);
    login.on("closed", () => {
      login = null;
      hooks?.onVisibility?.(false);
    });
    login.webContents.on("will-navigate", (event, url) => {
      if (!isPlatformPageUrl(url)) event.preventDefault();
    });
    login.webContents.setWindowOpenHandler(({ url }) => {
      if (!isPlatformPageUrl(url)) return { action: "deny" };
      return { action: "allow" };
    });
    login.webContents.on("did-finish-load", () => {
      void refresh();
    });
    login.once("ready-to-show", () => {
      hooks?.onVisibility?.(true);
      login?.show();
      login?.focus();
    });
    void login.loadURL(PLATFORM_ORIGIN);
  };

  const readMany = async (urls: string[]): Promise<ProbeResult[]> => {
    if (urls.length === 0) return [];
    if (urls.some((url) => !isPlatformPageUrl(url))) return urls.map(() => ({ kind: "error" as const }));
    const page = login && !login.isDestroyed() ? login.webContents : null;
    let query: BrowserWindow | null = null;
    try {
      const contents = page ?? (query = hiddenWindow()).webContents;
      if (query) await query.loadURL(PLATFORM_ORIGIN);
      const results: ProbeResult[] = [];
      for (const url of urls) results.push(await readOn(contents, url));
      return results;
    } catch {
      return urls.map(() => ({ kind: "error" as const }));
    } finally {
      if (query && !query.isDestroyed()) query.destroy();
    }
  };

  const read = async (url: string): Promise<ProbeResult> => (await readMany([url]))[0] ?? { kind: "error" };

  const logout = async () => {
    if (login && !login.isDestroyed()) login.close();
    await platformSession().clearStorageData();
    await platformSession().clearCache();
    publish({
      signedIn: false,
      expired: false,
      tokens: null,
      message: "已退出开放平台。用量已隐藏，API Key 还在。",
    });
  };

  return {
    openLogin,
    focus: () => {
      if (login && !login.isDestroyed()) login.focus();
    },
    logout,
    refresh,
    read,
    readMany,
    status: () => state,
  };
}
