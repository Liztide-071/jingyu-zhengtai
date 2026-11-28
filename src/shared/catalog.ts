import upstream from "./upstream-catalog.json" with { type: "json" };
import { SLEEP_NAMES } from "./sleep.js";

export interface HitBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface MoveSpec {
  name: string;
  minDist: number;
  maxDist: number;
  margin: number;
  leadSec: number;
  tailSec: number;
}

export interface CategorySpec {
  id: string;
  weight: number;
  noMirror?: boolean;
  actions: string[];
}

export interface Catalog {
  source: { repo: string; version: string; license: string; note: string };
  stage: {
    canvasWidth: number;
    canvasHeight: number;
    feetY: number;
    hitBox: HitBox;
    displayWidth: number;
    referenceWidth: number;
    corner: "top-right";
    marginX: number;
    marginY: number;
  };
  weights: { idle: number; turn: number; move: number };
  physics: {
    gravity: number;
    restitution: number;
    groundFriction: number;
    ceilingBounce: boolean;
    throwPower: number;
    petCollision: boolean;
  };
  idle: string[];
  turn: string[];
  drag: string[];
  clicks: string[];
  moves: MoveSpec[];
  categories: CategorySpec[];
  events: { balance: string[]; whisper: string[]; workStatus: string[] };
  actionCount: number;
  namesSha256: string;
  userStatedActionCount: number;
}

export const UPSTREAM = upstream as Catalog;

/** 用户声明的形象包动作数。上游 0.2.12 只有 106 个，多出的名字在包到达前不猜测。 */
export const USER_STATED_ACTION_COUNT = UPSTREAM.userStatedActionCount;

export function chainNames(catalog: Catalog): string[] {
  return [
    ...catalog.idle,
    ...catalog.turn,
    ...catalog.drag,
    ...catalog.clicks,
    ...catalog.moves.map((move) => move.name),
    ...catalog.categories.flatMap((category) => category.actions),
  ];
}

export function eventNames(catalog: Catalog): string[] {
  return [...catalog.events.balance, ...catalog.events.whisper, ...catalog.events.workStatus];
}

export function allRoleNames(catalog: Catalog): string[] {
  return [...chainNames(catalog), ...eventNames(catalog)];
}

export function isEventAction(catalog: Catalog, name: string): boolean {
  return eventNames(catalog).includes(name);
}

export function isTurnAction(catalog: Catalog, name: string): boolean {
  return catalog.turn.includes(name);
}

export function moveSpec(catalog: Catalog, name: string): MoveSpec | undefined {
  return catalog.moves.find((move) => move.name === name);
}

export interface MenuGroup {
  id: string;
  label: string;
  names: string[];
  /** 这些片段可以手动点播，程序不会因此去连 DeepSeek Harness 或任何模型。 */
  manualOnly: boolean;
}

export function menuGroups(catalog: Catalog, extraNames: string[] = [], sleepNames: readonly string[] = SLEEP_NAMES): MenuGroup[] {
  const known = new Set([...allRoleNames(catalog), ...sleepNames]);
  const extras = [...new Set(extraNames.filter((name) => !known.has(name)))].sort();
  return [
    { id: "idle", label: "待机", names: catalog.idle, manualOnly: false },
    { id: "turn", label: "转向", names: catalog.turn, manualOnly: false },
    { id: "drag", label: "拖拽", names: catalog.drag, manualOnly: false },
    { id: "clicks", label: "点击回应", names: catalog.clicks, manualOnly: false },
    { id: "moves", label: "移动", names: catalog.moves.map((move) => move.name), manualOnly: false },
    ...catalog.categories.map((category) => ({
      id: category.id,
      label: category.id,
      names: category.actions,
      manualOnly: false,
    })),
    { id: "balance", label: "余额动画（仅手动）", names: catalog.events.balance, manualOnly: true },
    { id: "whisper", label: "碎碎念动画（仅手动）", names: catalog.events.whisper, manualOnly: true },
    { id: "work", label: "工作状态动画（仅手动）", names: catalog.events.workStatus, manualOnly: true },
    { id: "sleep", label: "睡觉", names: [...sleepNames], manualOnly: false },
    { id: "extra", label: "未写入配置", names: extras, manualOnly: true },
  ];
}

/** 0.2.12 配置里的 106 个名字，加上形象包里多出来、配置没引用的 3 段睡觉。 */
export function expectedAnimationNames(catalog: Catalog = UPSTREAM): string[] {
  return [...allRoleNames(catalog), ...SLEEP_NAMES];
}

export function groupsForMenu(
  catalog: Catalog,
  extraNames: string[] = [],
  present?: ReadonlySet<string>,
  sleepNames?: readonly string[],
): MenuGroup[] {
  return menuGroups(catalog, extraNames, sleepNames)
    .map((group) => ({
      ...group,
      names: present ? group.names.filter((name) => present.has(name)) : group.names,
    }))
    .filter((group) => group.names.length > 0);
}
