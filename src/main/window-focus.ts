/** 宠物窗是置顶的。设置窗必须压在它上面，并且宠物不能抢走键盘，否则 macOS 上无法输入 API Key。 */

export const PET_ALWAYS_ON_TOP_LEVEL = "floating" as const;
export const SETTINGS_ALWAYS_ON_TOP_LEVEL = "pop-up-menu" as const;

/** 设置窗打开时两端都不可聚焦。macOS 上宠物平时也不可聚焦，否则置顶窗会一直占着键盘。 */
export function petWindowFocusable(platform: string, settingsOpen: boolean): boolean {
  if (settingsOpen) return false;
  return platform !== "darwin";
}

export function focusTarget(settingsOpen: boolean): "settings" | "pet" {
  return settingsOpen ? "settings" : "pet";
}
