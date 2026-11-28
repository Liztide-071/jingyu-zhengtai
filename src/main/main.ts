import { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage, protocol, screen, session, shell, type MenuItemConstructorOptions } from "electron";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  initialState,
  mirrorFor,
  reduce,
  type PetState,
  type StepContext,
} from "../shared/behavior.js";
import { isSizeScale, windowSize } from "../shared/display-size.js";
import { characterBodyHit, probeLocalPoint } from "../shared/hit.js";
import { bubbleViews, formatBalanceAmount, frameFor, overlayBand, stageOrigin as stageOriginOf } from "../shared/overlay.js";
import { nextRound, platformAmountUrl, platformBalance, platformSummaryUrl, shanghaiUsageRange, sumPlatformAmount, usageShards } from "../shared/platform-usage.js";
import { RELEASE_NOTES } from "../shared/release-notes.js";
import { nextTaskSide, shanghaiClock, taskBannerText, taskSideLabel, type TaskItem } from "../shared/tasks.js";
import { anchorTopRight, clampPointToRegion, clampWindow, movePosition, sideAllow, topLeftFromCenter, windowCenter, type Rect } from "../shared/geometry.js";
import { estimateReleaseVelocity, throwSpace, throwStepRegion, trimTrail, type DragSample, type PhysicsParams } from "../shared/physics.js";
import { allowsRequest, claimInstance, sanitizeState, type SavedState } from "../shared/policy.js";
import { catalogFromConfig, candidatePackRoots, findFirst, missingRoleFiles, packReadiness, resolvePack, type ResolvedPack } from "../shared/pack.js";
import { loadRegistry, parseActionExtension, type SleepClips } from "../shared/registry.js";
import { parseJsonc } from "../shared/jsonc.js";
import { UPSTREAM, type Catalog } from "../shared/catalog.js";
import { PRODUCT_NAME } from "../shared/product.js";
import { clipNameFromUrl, clipUrl } from "../shared/urls.js";
import { decideUpdate, safeLeafName, type UpdateManifest } from "../shared/update.js";
import { menuItemKind, minimalMenu, petMenuTemplate, type MenuTemplateItem } from "./menu-template.js";
import { installAccountLink } from "./account-link.js";
import { installPlatformSession } from "./platform-session.js";
import { noticeWindowChrome, petWindowChrome, platformPolicy } from "./platform.js";
import { PET_ALWAYS_ON_TOP_LEVEL, petWindowFocusable } from "./window-focus.js";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const policy = platformPolicy(process.platform);
const gotLock = app.requestSingleInstanceLock();

if (claimInstance(gotLock) === "secondary") {
  app.quit();
} else {
  protocol.registerSchemesAsPrivileged([
    { scheme: "bluefin", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
  ]);
  app.whenReady().then(start).catch((error: unknown) => {
    console.error(error);
    app.quit();
  });
}

let win: BrowserWindow | null = null;
let tray: Tray | null = null;
let catalog: Catalog = UPSTREAM;
let sleepClips: SleepClips = { enter: "睡觉-开始", loop: "睡觉-循环", wake: "睡觉-起来" };
let account: ReturnType<typeof installAccountLink> | null = null;
let platform: ReturnType<typeof installPlatformSession> | null = null;
let settingsOpen = false;
let loginOpen = false;
let trayMenu: Menu | null = null;
let menuOpen = false;
let pack: ResolvedPack | null = null;
let pet: PetState = initialState(UPSTREAM);
let scale = 1;
let overlayWanted = false;
let totalShown = false;
let todayShown = false;
let roundShown = false;
let totalTokens: number | null = null;
let totalFailed = false;
let todayTokens: number | null = null;
let todayFailed = false;
let roundTokens: number | null = null;
let todaySnapshot: number | null = null;
let balanceAmount: string | null = null;
let taskSide: "left" | "right" = "right";
let taskBanners = true;
let tasks: TaskItem[] = [];
let holding = false;
let taskWindow: BrowserWindow | null = null;
let roundWindow: BrowserWindow | null = null;
let taskOpen = false;
let roundOpen = false;
let generation = 0;
let busy = false;
let dragging = false;
let grab = { dx: 0, dy: 0 };
let trail: DragSample[] = [];
let dragTimer: NodeJS.Timeout | null = null;
let throwTimer: NodeJS.Timeout | null = null;
let probeTimer: NodeJS.Timeout | null = null;
let ignoring = true;

function packRoots(): string[] {
  return candidatePackRoots({
    argvPack: readArg("--pack"),
    envPack: process.env.BLUEFIN_PACK,
    userData: app.getPath("userData"),
    resourcesPath: process.resourcesPath,
    cwd: process.cwd(),
  });
}

function userPackDir(): string {
  return path.join(app.getPath("userData"), "形象包");
}

function statePath(): string {
  return path.join(app.getPath("userData"), "state.json");
}

function readSaved(): SavedState {
  try {
    return sanitizeState(JSON.parse(readFileSync(statePath(), "utf8")));
  } catch {
    return {};
  }
}

function writeSaved(extra: SavedState): void {
  const current = readSaved();
  writeFileSync(statePath(), JSON.stringify(sanitizeState({ ...current, ...extra }), null, 2));
}

function areas(): Rect[] {
  const displays = screen.getAllDisplays();
  if (displays.length === 0) return [{ x: 0, y: 0, width: 1280, height: 800 }];
  return displays.map((display) => ({
    x: display.workArea.x,
    y: display.workArea.y,
    width: display.workArea.width,
    height: display.workArea.height,
  }));
}

function panels(): Rect[] {
  return screen.getAllDisplays().map((display) => ({
    x: display.bounds.x,
    y: display.bounds.y,
    width: display.bounds.width,
    height: display.bounds.height,
  }));
}

function primaryArea(): Rect {
  const display = screen.getPrimaryDisplay();
  return { x: display.workArea.x, y: display.workArea.y, width: display.workArea.width, height: display.workArea.height };
}

function stage(): { width: number; height: number } {
  return windowSize(scale);
}

function characterOrigin(): { x: number; y: number } {
  const bounds = win?.getBounds();
  if (!bounds) return { x: 0, y: 0 };
  return stageOriginOf(bounds, scale);
}

function placeCharacter(x: number, y: number): void {
  const frame = frameFor({ x, y }, scale);
  if (!frame || !win) return;
  win.setPosition(Math.round(frame.x), Math.round(frame.y));
}

function context(): StepContext {
  const origin = characterOrigin();
  return {
    catalog,
    rng: Math.random,
    x: origin.x,
    y: origin.y,
    areas: areas(),
    stageWidth: stage().width,
    extraNames: [...(pack?.files.keys() ?? [])],
    sleep: sleepClips,
  };
}

function physics(): PhysicsParams {
  return catalog.physics;
}

function placeInitial(): { x: number; y: number } {
  const size = stage();
  const saved = readSaved();
  if (typeof saved.x === "number" && typeof saved.y === "number") {
    const center = windowCenter(saved.x, saved.y, size.width);
    if (areas().some((area) => center.cx >= area.x && center.cx < area.x + area.width && center.cy >= area.y && center.cy < area.y + area.height)) {
      return { x: saved.x, y: saved.y };
    }
  }
  const anchor = anchorTopRight({
    marginX: catalog.stage.marginX,
    marginY: catalog.stage.marginY,
    stageWidth: size.width,
    area: primaryArea(),
  });
  const frame = frameFor(anchor, scale);
  if (!frame) return anchor;
  const clamped = clampWindow(primaryArea(), frame.x, frame.y, frame.width, frame.height);
  return stageOriginOf(clamped, scale);
}

let ignoreForward = true;

function panelsOpen(): boolean {
  return settingsOpen || loginOpen || taskOpen || roundOpen;
}

function applyIgnore(next: boolean, forward = true): void {
  if (!win) return;
  if (panelsOpen()) {
    next = true;
    forward = false;
  }
  if (ignoring === next && ignoreForward === forward) return;
  ignoring = next;
  ignoreForward = forward;
  win.setIgnoreMouseEvents(next, { forward });
}

function syncPanelChrome(): void {
  if (!win) return;
  const open = panelsOpen();
  win.setFocusable(petWindowFocusable(process.platform, open));
  if (open) {
    win.blur();
    applyIgnore(true, false);
    return;
  }
  applyIgnore(true, true);
}

function setSettingsOpen(open: boolean): void {
  settingsOpen = open;
  syncPanelChrome();
}

function setLoginOpen(open: boolean): void {
  loginOpen = open;
  syncPanelChrome();
}

function playCurrent(): void {
  holding = false;
  if (!win || !pack) return;
  const file = pack.files.get(pet.action);
  if (!file) return;
  generation += 1;
  win.webContents.send("command", {
    kind: "play",
    token: generation,
    url: clipUrl(pet.action),
    loop: pet.loop,
    mirror: mirrorFor(pet.facing),
  });
  if (pet.paused) win.webContents.executeJavaScript("document.querySelector('video')?.pause()").catch(() => undefined);
}

function applyPet(next: PetState, replay = false): void {
  const changed = next.action !== pet.action || next.loop !== pet.loop || next.facing !== pet.facing;
  const squash = next.squash;
  pet = next;
  if (squash) win?.webContents.send("command", { kind: "squash", amount: squash });
  if (changed || replay) playCurrent();
  const script = pet.paused ? "document.querySelector('video')?.pause()" : "document.querySelector('video')?.play()";
  if (!changed && !replay) win?.webContents.executeJavaScript(script).catch(() => undefined);
  refreshMenu();
}

function stopThrow(): void {
  if (throwTimer) clearInterval(throwTimer);
  throwTimer = null;
}

function stopDrag(): void {
  dragging = false;
  busy = false;
  if (dragTimer) clearInterval(dragTimer);
  dragTimer = null;
  if (win && !win.isDestroyed() && !panelsOpen() && !menuOpen) {
    win.setFocusable(petWindowFocusable(process.platform, false));
  }
}

function beginThrow(velocity: { vx: number; vy: number }): void {
  stopThrow();
  const size = stage();
  const space = throwSpace(areas(), panels(), size.width, sideAllow(size.width));
  const origin = characterOrigin();
  let state = { x: origin.x, y: origin.y, vx: velocity.vx, vy: velocity.vy };
  let last = Date.now();
  throwTimer = setInterval(() => {
    if (!win) return;
    const now = Date.now();
    const step = throwStepRegion(state, (now - last) / 1000, space, physics());
    last = now;
    state = step;
    placeCharacter(step.x, step.y);
    if (step.atRest) {
      stopThrow();
      dispatch({ type: "throw-rest", impactSpeed: step.impactSpeed });
      writeSaved({ x: Math.round(step.x), y: Math.round(step.y) });
    }
  }, 16);
}

function dispatch(event: Parameters<typeof reduce>[1]): void {
  const before = pet;
  const next = reduce(pet, event, context());
  const replay =
    next.action !== before.action ||
    next.loop !== before.loop ||
    next.facing !== before.facing ||
    event.type === "clip-ended" ||
    event.type === "play" ||
    event.type === "reset";
  applyPet(next, replay);
  if (next.phase !== "throw") stopThrow();
}

function loginState() {
  return { totalShown, todayShown, roundShown, balanceShown: overlayWanted, taskSide };
}

function currentTemplate(): MenuTemplateItem[] {
  const current = pack;
  if (current && current.files.has(catalog.idle[0])) {
    return petMenuTemplate({
      catalog,
      present: new Set(current.files.keys()),
      paused: pet.paused,
      sleeping: pet.phase === "sleep",
      scale,
      login: loginState(),
    });
  }
  return minimalMenu(loginState());
}

function refreshMenu(): void {
  const menu = Menu.buildFromTemplate(currentTemplate().map(toElectron));
  watchMenu(menu);
  trayMenu = menu;
  tray?.setContextMenu(menu);
}

function toElectron(item: MenuTemplateItem): MenuItemConstructorOptions {
  const kind = menuItemKind(item);
  if (kind === "submenu") {
    return { label: item.label, type: "submenu", submenu: item.submenu?.map(toElectron) };
  }
  const id = item.id;
  return {
    label: item.label,
    type: kind === "checkbox" ? "checkbox" : kind === "separator" ? "separator" : "normal",
    checked: item.checked,
    enabled: item.enabled !== false,
    click: id ? () => onMenu(id) : undefined,
  };
}

function beginNativeMenu(): void {
  menuOpen = true;
  if (!win || win.isDestroyed()) return;
  applyIgnore(true, false);
  if (process.platform === "darwin") win.setAlwaysOnTop(false);
}

function endNativeMenu(): void {
  menuOpen = false;
  if (!dragging) busy = false;
  if (!win || win.isDestroyed()) return;
  if (runnable()) win.setAlwaysOnTop(true, PET_ALWAYS_ON_TOP_LEVEL);
  if (dragging) {
    win.setFocusable(true);
    applyIgnore(false);
    return;
  }
  win.setFocusable(petWindowFocusable(process.platform, panelsOpen()));
  if (panelsOpen()) applyIgnore(true, false);
  else applyIgnore(true, true);
}

function watchMenu(menu: Menu): void {
  menu.on("menu-will-show", () => beginNativeMenu());
  menu.on("menu-will-close", () => endNativeMenu());
}

function onMenu(id: string): void {
  if (id === "account-open") {
    account?.open();
    return;
  }
  if (id === "overlay-toggle") {
    overlayWanted = !overlayWanted;
    writeSaved({ overlay: overlayWanted });
    if (overlayWanted) void refreshBalance();
    else pushOverlay();
    refreshMenu();
    return;
  }
  if (id === "platform-login") {
    platform?.openLogin();
    return;
  }
  if (id === "usage-total") {
    totalShown = !totalShown;
    writeSaved({ totalShown });
    if (totalShown) void refreshTotal();
    else pushOverlay();
    refreshMenu();
    return;
  }
  if (id === "usage-today") {
    todayShown = !todayShown;
    if (!todayShown) roundShown = false;
    writeSaved({ todayShown, roundShown });
    if (todayShown) void refreshToday(false);
    else pushOverlay();
    refreshMenu();
    return;
  }
  if (id === "usage-round") {
    if (roundShown) {
      roundShown = false;
      writeSaved({ roundShown });
      pushOverlay();
      refreshMenu();
      return;
    }
    if (!todayShown) {
      openRoundDialog();
      return;
    }
    roundShown = true;
    writeSaved({ roundShown });
    void refreshToday(true);
    refreshMenu();
    return;
  }
  if (id === "refresh-data") {
    if (!(totalShown || todayShown || roundShown || overlayWanted)) return;
    void refreshVisible();
    return;
  }
  if (id === "tell-time") {
    holding = true;
    pushOverlay();
    return;
  }
  if (id === "job-edit") {
    openTaskWindow();
    return;
  }
  if (id === "job-hide") {
    taskBanners = false;
    writeSaved({ taskBanners });
    pushOverlay();
    return;
  }
  if (id === "job-place") {
    taskSide = nextTaskSide(taskSide);
    writeSaved({ taskSide });
    pushOverlay();
    refreshMenu();
    return;
  }
  if (id === "platform-logout") {
    totalTokens = null;
    todayTokens = null;
    roundTokens = null;
    balanceAmount = null;
    void platform?.logout();
    pushOverlay();
    return;
  }
  if (id === "check-update") {
    checkForUpdate();
    return;
  }
  if (id === "quit") {
    void finishQuit();
    return;
  }
  if (id === "open-pack") {
    mkdirSync(userPackDir(), { recursive: true });
    void shell.openPath(userPackDir());
    return;
  }
  if (id === "pause") {
    dispatch({ type: "pause" });
    writeSaved({ paused: true });
    return;
  }
  if (id === "resume") {
    dispatch({ type: "resume" });
    writeSaved({ paused: false });
    return;
  }
  if (id === "sleep") {
    dispatch({ type: "sleep" });
    return;
  }
  if (id === "wake") {
    dispatch({ type: "wake" });
    return;
  }
  if (id === "reset") {
    stopThrow();
    scale = 1;
    dispatch({ type: "reset" });
    const size = stage();
    const anchored = anchorTopRight({
      marginX: catalog.stage.marginX,
      marginY: catalog.stage.marginY,
      stageWidth: size.width,
      area: primaryArea(),
    });
    const unclamped = frameFor(anchored, scale);
    const frame = unclamped
      ? { ...clampWindow(primaryArea(), unclamped.x, unclamped.y, unclamped.width, unclamped.height), width: unclamped.width, height: unclamped.height }
      : { ...anchored, ...size };
    applyWindowBounds(frame);
    const origin = stageOriginOf(frame, scale);
    writeSaved({ x: origin.x, y: origin.y, scale: 1, paused: false });
    pushOverlay();
    refreshMenu();
    return;
  }
  if (id.startsWith("size:")) {
    applyScale(Number(id.slice("size:".length)));
  }
  if (id.startsWith("play:")) {
    const name = id.slice(5);
    if (pack?.files.has(name)) dispatch({ type: "play", name });
  }
}

function applyWindowBounds(bounds: { x: number; y: number; width: number; height: number }): void {
  if (!win) return;
  const target = win;
  target.setResizable(true);
  target.setMinimumSize(1, 1);
  target.setMaximumSize(16000, 16000);
  target.setBounds({ x: Math.round(bounds.x), y: Math.round(bounds.y), width: bounds.width, height: bounds.height });
  setTimeout(() => {
    if (target.isDestroyed()) return;
    target.setMinimumSize(bounds.width, bounds.height);
    target.setMaximumSize(bounds.width, bounds.height);
    target.setResizable(false);
  }, 80);
}

function applyScale(next: number): void {
  if (!win || !isSizeScale(next)) return;
  const origin = characterOrigin();
  scale = next;
  const frame = frameFor(origin, scale);
  if (!frame) return;
  applyWindowBounds(frame);
  writeSaved({ scale });
  pushOverlay();
  refreshMenu();
}

function pushOverlay(): void {
  if (!win || win.isDestroyed()) return;
  const bubbles = bubbleViews({
    totalShown,
    todayShown,
    roundShown,
    balanceShown: overlayWanted,
    total: totalTokens,
    totalFailed,
    today: todayTokens,
    todayFailed,
    round: roundTokens,
    balanceAmount,
  });
  win.webContents.send("overlay", {
    visible: bubbles.length > 0 || holding || (taskBanners && tasks.some((task) => task.startedAt !== null)),
    balanceAmount: null,
    usageAmount: null,
    band: overlayBand(scale),
    bubbles,
    hold: holding,
    clock: shanghaiClock(new Date()),
    tasks: {
      side: taskSide,
      visible: taskBanners,
      items: tasks.flatMap((task) => {
        const text = taskBannerText(task);
        return text ? [{ id: task.id, text }] : [];
      }),
    },
  });
  publishTasks();
}

function publishTasks(): void {
  const payload = { tasks, now: shanghaiClock(new Date()) };
  taskWindow?.webContents.send("tasks", payload);
}

function snapshotPath(): string {
  return path.join(app.getPath("userData"), "usage-snapshot.json");
}

function tasksPath(): string {
  return path.join(app.getPath("userData"), "tasks.json");
}

function loadPetFiles(): void {
  try {
    const saved = JSON.parse(readFileSync(snapshotPath(), "utf8")) as { today?: unknown };
    if (typeof saved.today === "number" && Number.isInteger(saved.today) && saved.today >= 0) todaySnapshot = saved.today;
  } catch {
    todaySnapshot = null;
  }
  try {
    const saved = JSON.parse(readFileSync(tasksPath(), "utf8")) as { tasks?: TaskItem[] };
    if (Array.isArray(saved.tasks)) {
      tasks = saved.tasks.filter((task) => task && typeof task.id === "string" && typeof task.name === "string");
    }
  } catch {
    tasks = [];
  }
}

function saveSnapshot(value: number): void {
  todaySnapshot = value;
  writeFileSync(snapshotPath(), JSON.stringify({ today: value }));
}

function saveTasks(): void {
  writeFileSync(tasksPath(), JSON.stringify({ tasks }));
}

async function readToday(): Promise<number | "signed-out" | "missing"> {
  const range = shanghaiUsageRange(new Date());
  const result = await platform?.read(platformAmountUrl(range));
  if (!result || result.kind === "error") return "missing";
  if (result.kind === "signed-out") return "signed-out";
  const total = sumPlatformAmount(result.body, range.start, range.end);
  return total === null ? "missing" : total;
}

async function readTotal(): Promise<number | "signed-out" | "missing"> {
  const end = shanghaiUsageRange(new Date()).end;
  const shards = usageShards(end);
  const results = await platform?.readMany(shards.map((shard) => platformAmountUrl(shard)));
  if (!results) return "missing";
  let sum = 0;
  for (let index = 0; index < shards.length; index += 1) {
    const result = results[index];
    if (!result || result.kind === "error") return "missing";
    if (result.kind === "signed-out") return "signed-out";
    const part = sumPlatformAmount(result.body, shards[index].start, shards[index].end);
    if (part === null) return "missing";
    sum += part;
  }
  return sum;
}

async function readBalance(): Promise<string | "signed-out" | "missing"> {
  const result = await platform?.read(platformSummaryUrl());
  if (!result || result.kind === "error") return "missing";
  if (result.kind === "signed-out") return "signed-out";
  const balance = platformBalance(result.body);
  if (!balance) return "missing";
  return formatBalanceAmount(balance) ?? "missing";
}

function promptLogin(): void {
  platform?.openLogin();
}

async function refreshToday(computeRound: boolean): Promise<void> {
  const value = await readToday();
  if (value === "signed-out") {
    todayFailed = false;
    todayTokens = null;
    if (computeRound) roundTokens = null;
    promptLogin();
    pushOverlay();
    return;
  }
  if (value === "missing") {
    todayFailed = true;
    todayTokens = null;
    if (computeRound) roundTokens = null;
    pushOverlay();
    return;
  }
  todayFailed = false;
  todayTokens = value;
  if (computeRound) {
    const next = nextRound(todaySnapshot, value);
    roundTokens = next?.round ?? null;
    if (next) saveSnapshot(next.snapshot);
  } else {
    saveSnapshot(value);
  }
  pushOverlay();
}

async function refreshTotal(): Promise<void> {
  const value = await readTotal();
  if (value === "signed-out") {
    totalFailed = false;
    totalTokens = null;
    promptLogin();
  } else if (value === "missing") {
    totalFailed = true;
    totalTokens = null;
  } else {
    totalFailed = false;
    totalTokens = value;
  }
  pushOverlay();
}

async function refreshBalance(): Promise<void> {
  const value = await readBalance();
  if (value === "signed-out") {
    balanceAmount = null;
    promptLogin();
  } else if (value === "missing") {
    balanceAmount = null;
  } else {
    balanceAmount = value;
  }
  pushOverlay();
}

async function refreshVisible(): Promise<void> {
  if (todayShown || roundShown) await refreshToday(roundShown);
  if (totalShown) await refreshTotal();
  if (overlayWanted) await refreshBalance();
  refreshMenu();
}

function openTaskWindow(): void {
  if (taskWindow && !taskWindow.isDestroyed()) {
    taskWindow.show();
    taskWindow.focus();
    publishTasks();
    return;
  }
  taskOpen = true;
  syncPanelChrome();
  taskWindow = new BrowserWindow({
    width: 460,
    height: 640,
    title: `${PRODUCT_NAME} · 任务`,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  taskWindow.on("closed", () => {
    taskWindow = null;
    taskOpen = false;
    syncPanelChrome();
  });
  taskWindow.webContents.on("did-finish-load", publishTasks);
  void taskWindow.loadFile(path.join(dirname, "task.html"));
}

function openRoundDialog(): void {
  if (roundWindow && !roundWindow.isDestroyed()) {
    roundWindow.focus();
    return;
  }
  roundOpen = true;
  syncPanelChrome();
  roundWindow = new BrowserWindow({
    width: 760,
    height: 320,
    title: `${PRODUCT_NAME} · 本轮用量`,
    resizable: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  roundWindow.on("closed", () => {
    roundWindow = null;
    roundOpen = false;
    syncPanelChrome();
  });
  void roundWindow.loadFile(path.join(dirname, "round.html"));
}

function showMenu(): void {
  if (menuOpen) return;
  busy = true;
  beginNativeMenu();
  const menu = Menu.buildFromTemplate(currentTemplate().map(toElectron));
  watchMenu(menu);
  const point = screen.getCursorScreenPoint();
  const close = () => endNativeMenu();
  if (process.platform === "darwin") {
    menu.popup({ x: point.x, y: point.y, callback: close });
    return;
  }
  menu.popup({ window: win ?? undefined, callback: close });
}

function checkForUpdate(): void {
  const current = app.getVersion();
  const folder = path.join(app.getPath("userData"), "updates");
  const manifestPath = path.join(folder, "manifest.json");
  let manifest: UpdateManifest | null = null;
  if (existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as UpdateManifest;
    } catch {
      manifest = null;
    }
  }
  const decision = decideUpdate(current, manifest);
  if (decision !== "available" || !manifest) {
    void dialog.showMessageBox({
      type: "info",
      title: PRODUCT_NAME,
      message: `当前版本 ${current}`,
      detail: `${RELEASE_NOTES}\n\n${
        decision === "current"
          ? "已经是这份补丁对应的版本，不必重装整个应用。"
          : "没有找到更新的补丁。把补丁放到本机「更新」文件夹后再检查。补丁只替换 app.asar，不必重下大约 200MB 的运行时。"
      }`,
    });
    return;
  }
  const asarName = safeLeafName(manifest.asar || "app.asar");
  const source = asarName ? path.join(folder, asarName) : "";
  const target = path.join(process.resourcesPath, "app.asar");
  if (!asarName || !source || !existsSync(source) || !existsSync(target)) {
    void dialog.showMessageBox({
      type: "info",
      title: PRODUCT_NAME,
      message: `清单写着 ${manifest.version}，但补丁文件还不完整。`,
      detail: "需要「更新」文件夹里的 app.asar，并且当前运行的是已安装的应用。",
    });
    return;
  }
  const choice = dialog.showMessageBoxSync({
    type: "question",
    buttons: ["替换并重启", "取消"],
    defaultId: 1,
    cancelId: 1,
    title: PRODUCT_NAME,
    message: `发现 ${manifest.version}`,
    detail: `${RELEASE_NOTES}\n\n将替换 Resources 里的 app.asar。不重新下载 Electron，也不改动画。`,
  });
  if (choice !== 0) return;
  copyFileSync(source, target);
  for (const name of manifest.resources ?? []) {
    const leaf = safeLeafName(name);
    if (!leaf) continue;
    const file = path.join(folder, leaf);
    if (existsSync(file)) copyFileSync(file, path.join(process.resourcesPath, leaf));
  }
  app.relaunch();
  app.exit(0);
}

function createWindow(): void {
  const origin = placeInitial();
  const frame = frameFor(origin, scale);
  const chrome = runnable() && frame
    ? petWindowChrome(policy, frame)
    : noticeWindowChrome({ ...centerOnPrimary(560, 520), width: 560, height: 520 });
  win = new BrowserWindow({
    ...chrome,
    title: PRODUCT_NAME,
    webPreferences: {
      preload: path.join(dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });
  win.setMenuBarVisibility(false);
  if (runnable()) {
    win.setAlwaysOnTop(true, "floating");
    if (policy.allWorkspaces) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    applyIgnore(true);
  }
  win.on("closed", () => {
    win = null;
  });
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("did-finish-load", () => {
    if (!runnable()) {
      const readiness = pack ? packReadiness(catalog, pack.files) : null;
      win?.webContents.send("bootstrap", {
        mode: "missing",
        text: readiness
          ? `已收到 ${readiness.present} / ${readiness.expected} 个原始动画，字节没有改过。自动生活先不开始，因为待机、转向、拖拽或走路还不齐。不会用别的画面顶上，也不会去改 DeepSeek Harness 里的文件。`
          : "这是离线桌面宠物，macOS 和 Windows 用同一套程序。不会连 DeepSeek Harness，也不会用别的图代替原动画。请把 109 个原始 VP9 透明 WebM 放进形象包后再打开。",
        paths: readiness ? readiness.blockers : packRoots(),
      });
      return;
    }
    win?.webContents.send("bootstrap", { mode: "pet" });
    pushOverlay();
    playCurrent();
  });
  void win.loadFile(path.join(dirname, "index.html"));
  win.show();
}

function centerOnPrimary(width: number, height: number): { x: number; y: number } {
  const area = primaryArea();
  return clampWindow(area, area.x + (area.width - width) / 2, area.y + (area.height - height) / 2, width, height);
}

function loadTrayImage() {
  const colorIcon = nativeImage.createFromPath(path.join(dirname, "tray-icon.png"));
  if (!colorIcon.isEmpty()) return colorIcon;
  const fallback = nativeImage.createFromPath(path.join(dirname, "tray.png"));
  const sized = fallback.isEmpty() ? fallback : fallback.resize({ width: 22, height: 22 });
  if (process.platform === "darwin" && !sized.isEmpty()) sized.setTemplateImage(true);
  return sized;
}

function openTrayMenu(): void {
  refreshMenu();
  if (!trayMenu) return;
  beginNativeMenu();
  const point = screen.getCursorScreenPoint();
  trayMenu.popup({ x: point.x, y: point.y, callback: () => endNativeMenu() });
}

function createTray(): void {
  tray = new Tray(loadTrayImage());
  tray.setToolTip(PRODUCT_NAME);
  refreshMenu();
  if (process.platform === "darwin") return;
  tray.on("click", openTrayMenu);
}

function cursorInWindow(): { x: number; y: number; inside: boolean; body: boolean } | null {
  if (!win) return null;
  const point = screen.getCursorScreenPoint();
  const bounds = win.getContentBounds();
  const local = probeLocalPoint({
    cursorX: point.x,
    cursorY: point.y,
    boundsX: bounds.x,
    boundsY: bounds.y,
    boundsWidth: bounds.width,
    boundsHeight: bounds.height,
    contentWidth: bounds.width,
    contentHeight: bounds.height,
  });
  const inside = local.x >= 0 && local.y >= 0 && local.x < bounds.width && local.y < bounds.height;
  return {
    ...local,
    inside,
    body: characterBodyHit({
      localX: local.x,
      localY: local.y,
      windowWidth: bounds.width,
      windowHeight: bounds.height,
      band: overlayBand(scale),
    }),
  };
}

function installHitProbe(): void {
  if (!policy.pollHitTest || !pack) return;
  probeTimer = setInterval(() => {
    if (panelsOpen() || menuOpen) {
      applyIgnore(true, false);
      return;
    }
    if (!win || busy) {
      applyIgnore(false);
      return;
    }
    const cursor = cursorInWindow();
    if (!cursor?.inside) {
      applyIgnore(true);
      if (process.platform === "darwin") win?.setFocusable(false);
      return;
    }
    if (cursor.body && process.platform === "darwin") win.setFocusable(true);
    if (cursor.body) applyIgnore(false);
    win.webContents.send("probe-hit", { x: cursor.x, y: cursor.y });
  }, 16);
}

function installIpc(): void {
  ipcMain.on("quit", () => app.quit());
  ipcMain.on("open-pack-dir", () => {
    mkdirSync(userPackDir(), { recursive: true });
    void shell.openPath(userPackDir());
  });
  ipcMain.on("probe-result", (_event, hit: boolean) => {
    if (busy || panelsOpen() || !win) return;
    applyIgnore(!hit);
    if (process.platform === "darwin") win.setFocusable(hit);
  });
  ipcMain.on("platform-login", () => platform?.openLogin());
  ipcMain.on("platform-logout", () => void platform?.logout());
  ipcMain.on("platform-query", () => {
    todayShown = true;
    writeSaved({ todayShown });
    void refreshToday(false);
    refreshMenu();
  });
  ipcMain.on("job-add", (_event, name: string) => {
    const trimmed = typeof name === "string" ? name.trim().slice(0, 24) : "";
    if (!trimmed) return;
    tasks.push({ id: `${Date.now()}`, name: trimmed, startedAt: null });
    saveTasks();
    publishTasks();
  });
  ipcMain.on("job-start", (_event, id: string) => {
    tasks = tasks.map((task) => (task.id === id && task.startedAt === null ? { ...task, startedAt: Date.now() } : task));
    taskBanners = true;
    saveTasks();
    writeSaved({ taskBanners });
    publishTasks();
    pushOverlay();
  });
  ipcMain.on("job-close", () => taskWindow?.close());
  ipcMain.on("round-confirm", () => {
    roundWindow?.close();
    todayShown = true;
    roundShown = true;
    writeSaved({ todayShown, roundShown });
    void refreshToday(true);
    refreshMenu();
  });
  ipcMain.on("round-cancel", () => roundWindow?.close());
  ipcMain.on("clip-ended", (_event, token: number) => {
    if (holding || token !== generation || pet.paused) return;
    dispatch({ type: "clip-ended", roll: Math.random() });
  });
  ipcMain.on("clip-time", (_event, payload: { token: number; time: number; duration: number }) => {
    if (!win || payload.token !== generation || !pet.move || pet.phase !== "chain" || pet.paused || dragging) return;
    const next = movePosition(pet.move, payload.time, payload.duration || 10);
    const center = windowCenter(next.x, next.y, stage().width);
    const clampedCenter = clampPointToRegion(areas(), center.cx, center.cy);
    const topLeft = topLeftFromCenter(clampedCenter.x, clampedCenter.y, stage().width);
    placeCharacter(topLeft.x, topLeft.y);
  });
  ipcMain.on("context-menu", () => showMenu());
  ipcMain.on("pointer", (_event, payload: { kind: string; x?: number; y?: number }) => {
    if (payload.kind === "click") {
      dispatch({ type: "click", roll: Math.random() });
      return;
    }
    if (payload.kind === "drag-start" && win) {
      stopThrow();
      if (dragTimer) clearInterval(dragTimer);
      const bounds = win.getBounds();
      grab = { dx: (payload.x ?? bounds.x) - bounds.x, dy: (payload.y ?? bounds.y) - bounds.y };
      dragging = true;
      busy = true;
      win.setFocusable(true);
      applyIgnore(false);
      trail = [{ t: Date.now(), x: payload.x ?? bounds.x, y: payload.y ?? bounds.y }];
      dispatch({ type: "drag-start" });
      dragTimer = setInterval(() => {
        if (!dragging || !win) return;
        const point = screen.getCursorScreenPoint();
        trail = trimTrail([...trail, { t: Date.now(), x: point.x, y: point.y }], Date.now());
        win.setPosition(Math.round(point.x - grab.dx), Math.round(point.y - grab.dy));
      }, 16);
      return;
    }
    if (payload.kind === "drag-end") {
      if (!dragging) return;
      const now = Date.now();
      const point = screen.getCursorScreenPoint();
      trail = trimTrail([...trail, { t: now, x: point.x, y: point.y }], now);
      const velocity = estimateReleaseVelocity(trail, now, physics());
      stopDrag();
      dispatch({ type: "drag-end", thrown: velocity !== null });
      if (velocity && win) beginThrow(velocity);
      else if (win) {
        const origin = characterOrigin();
        writeSaved({ x: origin.x, y: origin.y });
      }
    }
  });
}

async function start(): Promise<void> {
  if (process.platform === "win32") app.setAppUserModelId("local.bluefin.pet");
  app.setName(PRODUCT_NAME);
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    if (allowsRequest(details.url)) callback({});
    else callback({ cancel: true });
  });
  protocol.handle("bluefin", async (request) => {
    const name = clipNameFromUrl(request.url);
    const file = name ? pack?.files.get(name) : undefined;
    if (!file) return new Response("missing", { status: 404 });
    const data = readFileSync(file);
    return new Response(new Uint8Array(data), { headers: { "content-type": "video/webm" } });
  });
  pack = resolvePack(packRoots());
  let baseline = UPSTREAM;
  if (pack?.configPath) {
    try {
      baseline = catalogFromConfig(readFileSync(pack.configPath, "utf8"));
      const missing = missingRoleFiles(baseline, pack.files);
      if (missing.length > 0) console.error(`形象包配置引用了缺失文件：${missing.join("、")}`);
    } catch (error) {
      console.error(error);
    }
  }
  const extensionPath = pack ? findFirst(pack.root, ["actions.json"]) : null;
  let extension = parseActionExtension({ actions: [] });
  if (extensionPath) {
    try {
      extension = parseActionExtension(parseJsonc(readFileSync(extensionPath, "utf8")));
    } catch (error) {
      extension = { actions: [], errors: [String(error)] };
    }
  }
  for (const problem of extension.errors) console.error(problem);
  const registry = loadRegistry({ baseline, extension, files: pack?.files.keys() });
  catalog = registry.catalog;
  sleepClips = registry.sleep;
  const saved = readSaved();
  if (typeof saved.scale === "number") scale = saved.scale;
  overlayWanted = false;
  totalShown = false;
  todayShown = false;
  roundShown = false;
  writeSaved({ overlay: false, totalShown: false, todayShown: false, roundShown: false });
  if (saved.taskSide === "left" || saved.taskSide === "right") taskSide = saved.taskSide;
  if (typeof saved.taskBanners === "boolean") taskBanners = saved.taskBanners;
  loadPetFiles();
  pet = initialState(catalog);
  if (saved.paused) pet = { ...pet, paused: true };
  const readiness = pack ? packReadiness(catalog, pack.files) : null;
  if (readiness && !readiness.runnable) {
    console.error(`形象包未齐：${readiness.present}/${readiness.expected}，自动生活暂不开始。缺：${readiness.blockers.join("、")}`);
  }
  account = installAccountLink(dirname, app.getPath("userData"), {
    onVisibility: setSettingsOpen,
    onStatus: () => pushOverlay(),
  });
  platform = installPlatformSession({
    onVisibility: setLoginOpen,
    onChange: () => pushOverlay(),
  });
  void platform.refresh();
  installIpc();
  createWindow();
  try {
    createTray();
  } catch (error) {
    console.error(error);
  }
  installHitProbe();
  setInterval(() => {
    if (holding || tasks.some((task) => task.startedAt !== null)) pushOverlay();
  }, 1000);
  screen.on("display-added", clampOntoScreen);
  screen.on("display-removed", clampOntoScreen);
  screen.on("display-metrics-changed", clampOntoScreen);
  app.on("second-instance", () => {
    if (loginOpen) {
      platform?.focus();
      return;
    }
    if (settingsOpen) {
      account?.focus();
      return;
    }
    win?.show();
  });
  app.on("window-all-closed", () => {
    void finishQuit();
  });
  app.on("before-quit", () => {
    stopThrow();
    if (probeTimer) clearInterval(probeTimer);
    tray?.destroy();
  });
}

let quitCleanupStarted = false;

async function finishQuit(): Promise<void> {
  if (quitCleanupStarted) {
    app.quit();
    return;
  }
  quitCleanupStarted = true;
  overlayWanted = false;
  totalShown = false;
  todayShown = false;
  roundShown = false;
  writeSaved({ overlay: false, totalShown: false, todayShown: false, roundShown: false });
  try {
    await platform?.logout();
  } catch {
    /* 会话清不掉也继续退出，不碰 API Key 文件。 */
  }
  app.quit();
}

function runnable(): boolean {
  return !!pack && pack.files.has(catalog.idle[0]);
}

function clampOntoScreen(): void {
  if (!win || !pack) return;
  const origin = characterOrigin();
  const center = windowCenter(origin.x, origin.y, stage().width);
  const clamped = clampPointToRegion(areas(), center.cx, center.cy);
  const topLeft = topLeftFromCenter(clamped.x, clamped.y, stage().width);
  placeCharacter(topLeft.x, topLeft.y);
}

function readArg(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index >= 0) return process.argv[index + 1];
  return undefined;
}
