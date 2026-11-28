import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("bluefin", {
  onBootstrap(callback: (payload: unknown) => void) {
    ipcRenderer.on("bootstrap", (_event, payload) => callback(payload));
  },
  onCommand(callback: (payload: unknown) => void) {
    ipcRenderer.on("command", (_event, payload) => callback(payload));
  },
  onProbe(callback: (payload: { x: number; y: number }) => void) {
    ipcRenderer.on("probe-hit", (_event, payload) => callback(payload));
  },
  probeResult(hit: boolean) {
    ipcRenderer.send("probe-result", hit);
  },
  clipEnded(token: number) {
    ipcRenderer.send("clip-ended", token);
  },
  clipTime(token: number, time: number, duration: number) {
    ipcRenderer.send("clip-time", { token, time, duration });
  },
  pointer(kind: string, payload: Record<string, number>) {
    ipcRenderer.send("pointer", { kind, ...payload });
  },
  contextMenu() {
    ipcRenderer.send("context-menu");
  },
  openAccount() {
    ipcRenderer.send("account-open");
  },
  onOverlay(callback: (payload: unknown) => void) {
    ipcRenderer.on("overlay", (_event, payload) => callback(payload));
  },
  openPackDir() {
    ipcRenderer.send("open-pack-dir");
  },
  quit() {
    ipcRenderer.send("quit");
  },
  onAccountStatus(callback: (payload: unknown) => void) {
    ipcRenderer.on("account-status", (_event, payload) => callback(payload));
  },
  accountSave(payload: { enabled: boolean; key?: string }) {
    ipcRenderer.send("account-save", payload);
  },
  accountRefresh() {
    ipcRenderer.send("account-refresh");
  },
  accountDisconnect() {
    ipcRenderer.send("account-disconnect");
  },
  platformLogin() {
    ipcRenderer.send("platform-login");
  },
  platformLogout() {
    ipcRenderer.send("platform-logout");
  },
  platformQuery() {
    ipcRenderer.send("platform-query");
  },
  onPlatformStatus(callback: (payload: unknown) => void) {
    ipcRenderer.on("platform-status", (_event, payload) => callback(payload));
  },
  onTasks(callback: (payload: unknown) => void) {
    ipcRenderer.on("tasks", (_event, payload) => callback(payload));
  },
  taskAdd(name: string) {
    ipcRenderer.send("job-add", name);
  },
  taskStart(id: string) {
    ipcRenderer.send("job-start", id);
  },
  taskClose() {
    ipcRenderer.send("job-close");
  },
  roundConfirm() {
    ipcRenderer.send("round-confirm");
  },
  roundCancel() {
    ipcRenderer.send("round-cancel");
  },
});
