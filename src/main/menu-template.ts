import { SIZE_STEPS } from "../shared/display-size.js";
import type { Catalog } from "../shared/catalog.js";

export interface MenuTemplateItem {
  id?: string;
  label: string;
  type?: "separator" | "checkbox";
  checked?: boolean;
  enabled?: boolean;
  submenu?: MenuTemplateItem[];
}

/** macOS 上带 submenu 的项如果写成 normal，子菜单不会展开。 */
export function menuItemKind(item: MenuTemplateItem): "submenu" | "checkbox" | "separator" | "normal" {
  if (item.submenu && item.submenu.length > 0) return "submenu";
  if (item.type === "checkbox") return "checkbox";
  if (item.type === "separator") return "separator";
  return "normal";
}

export interface LoginMenuState {
  totalShown: boolean;
  todayShown: boolean;
  roundShown: boolean;
  balanceShown: boolean;
  taskSide: "left" | "right";
}

export function loginMenu(input: LoginMenuState): MenuTemplateItem {
  const refreshEnabled = input.totalShown || input.todayShown || input.roundShown || input.balanceShown;
  return {
    label: "登录",
    submenu: [
      { id: "platform-login", label: "登录" },
      { id: "usage-total", label: input.totalShown ? "关闭总用量" : "查看总用量" },
      { id: "usage-today", label: input.todayShown ? "关闭今日用量" : "查看今日用量" },
      { id: "usage-round", label: input.roundShown ? "关闭本轮用量" : "查看本轮用量" },
      { id: "overlay-toggle", label: input.balanceShown ? "查看余额显示：开" : "查看余额显示：关" },
      { id: "refresh-data", label: "刷新数据", enabled: refreshEnabled },
    ],
  };
}

export function petMenuTemplate(input: {
  catalog: Catalog;
  present: ReadonlySet<string>;
  paused: boolean;
  sleeping: boolean;
  scale: number;
  login: LoginMenuState;
}): MenuTemplateItem[] {
  return [
    loginMenu(input.login),
    {
      label: "尺寸",
      submenu: SIZE_STEPS.map((step) => ({
        id: `size:${step.scale}`,
        label: input.scale === step.scale ? `✓ ${step.label}` : step.label,
      })),
    },
    { id: input.paused ? "resume" : "pause", label: input.paused ? "继续" : "暂停" },
    { id: "reset", label: "回到原位" },
    { id: input.sleeping ? "wake" : "sleep", label: input.sleeping ? "起来" : "睡觉" },
    { id: "quit", label: "退出" },
    { id: "check-update", label: "检查更新情况" },
  ];
}

export function minimalMenu(input: LoginMenuState): MenuTemplateItem[] {
  return [loginMenu(input), { id: "open-pack", label: "打开形象包文件夹" }, { id: "check-update", label: "检查更新情况" }, { id: "quit", label: "退出" }];
}
