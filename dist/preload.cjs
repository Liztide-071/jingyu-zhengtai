"use strict";

// src/preload/preload.ts
var import_electron = require("electron");
import_electron.contextBridge.exposeInMainWorld("bluefin", {
  onBootstrap(callback) {
    import_electron.ipcRenderer.on("bootstrap", (_event, payload) => callback(payload));
  },
  onCommand(callback) {
    import_electron.ipcRenderer.on("command", (_event, payload) => callback(payload));
  },
  onProbe(callback) {
    import_electron.ipcRenderer.on("probe-hit", (_event, payload) => callback(payload));
  },
  probeResult(hit) {
    import_electron.ipcRenderer.send("probe-result", hit);
  },
  clipEnded(token) {
    import_electron.ipcRenderer.send("clip-ended", token);
  },
  clipTime(token, time, duration) {
    import_electron.ipcRenderer.send("clip-time", { token, time, duration });
  },
  pointer(kind, payload) {
    import_electron.ipcRenderer.send("pointer", { kind, ...payload });
  },
  contextMenu() {
    import_electron.ipcRenderer.send("context-menu");
  },
  openAccount() {
    import_electron.ipcRenderer.send("account-open");
  },
  onOverlay(callback) {
    import_electron.ipcRenderer.on("overlay", (_event, payload) => callback(payload));
  },
  openPackDir() {
    import_electron.ipcRenderer.send("open-pack-dir");
  },
  quit() {
    import_electron.ipcRenderer.send("quit");
  },
  onAccountStatus(callback) {
    import_electron.ipcRenderer.on("account-status", (_event, payload) => callback(payload));
  },
  accountSave(payload) {
    import_electron.ipcRenderer.send("account-save", payload);
  },
  accountRefresh() {
    import_electron.ipcRenderer.send("account-refresh");
  },
  accountDisconnect() {
    import_electron.ipcRenderer.send("account-disconnect");
  },
  platformLogin() {
    import_electron.ipcRenderer.send("platform-login");
  },
  platformLogout() {
    import_electron.ipcRenderer.send("platform-logout");
  },
  platformQuery() {
    import_electron.ipcRenderer.send("platform-query");
  },
  onPlatformStatus(callback) {
    import_electron.ipcRenderer.on("platform-status", (_event, payload) => callback(payload));
  },
  onTasks(callback) {
    import_electron.ipcRenderer.on("tasks", (_event, payload) => callback(payload));
  },
  taskAdd(name) {
    import_electron.ipcRenderer.send("job-add", name);
  },
  taskStart(id) {
    import_electron.ipcRenderer.send("job-start", id);
  },
  taskClose() {
    import_electron.ipcRenderer.send("job-close");
  },
  roundConfirm() {
    import_electron.ipcRenderer.send("round-confirm");
  },
  roundCancel() {
    import_electron.ipcRenderer.send("round-cancel");
  }
});
//# sourceMappingURL=preload.cjs.map
