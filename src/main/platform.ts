import { petWindowFocusable } from "./window-focus.js";

export type PetPlatform = "darwin" | "win32" | "linux";

export interface PlatformPolicy {
  id: PetPlatform;
  /** macOS 菜单栏；Windows 任务栏通知区域；Linux 状态指示器。 */
  trayLocation: "menu-bar" | "taskbar-notification-area" | "status-indicator";
  /** Windows 上宠物窗不占任务栏按钮，只留托盘。macOS 仍保留程序坞图标，避免应用找不到。 */
  skipTaskbar: boolean;
  /** 主进程轮询光标。Windows 上 Electron 的 forward 鼠标钩子会静默失效，不能只靠它。 */
  pollHitTest: boolean;
  allWorkspaces: boolean;
  thickFrame: boolean;
}

export function platformPolicy(platform: string): PlatformPolicy {
  if (platform === "darwin") {
    return {
      id: "darwin",
      trayLocation: "menu-bar",
      skipTaskbar: false,
      pollHitTest: true,
      allWorkspaces: true,
      thickFrame: false,
    };
  }
  if (platform === "win32") {
    return {
      id: "win32",
      trayLocation: "taskbar-notification-area",
      skipTaskbar: true,
      pollHitTest: true,
      allWorkspaces: false,
      thickFrame: false,
    };
  }
  return {
    id: "linux",
    trayLocation: "status-indicator",
    skipTaskbar: false,
    pollHitTest: true,
    allWorkspaces: false,
    thickFrame: false,
  };
}

/** 两端都不写登录项，也不写 Windows Run 键。 */
export function autostartEnabled(): false {
  return false;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function petWindowChrome(policy: PlatformPolicy, bounds: Bounds) {
  return {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    resizable: false,
    movable: false,
    fullscreenable: false,
    skipTaskbar: policy.skipTaskbar,
    thickFrame: policy.thickFrame,
    backgroundColor: "#00000000",
    show: false,
    focusable: petWindowFocusable(policy.id, false),
  };
}

export function noticeWindowChrome(bounds: Bounds) {
  return {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: false,
    frame: true,
    alwaysOnTop: false,
    hasShadow: true,
    resizable: false,
    skipTaskbar: false,
    backgroundColor: "#f4f1ea",
    show: false,
  };
}
