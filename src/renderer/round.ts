const api = (window as unknown as { bluefin: { roundConfirm(): void; roundCancel(): void } }).bluefin;
document.querySelector("#ok")?.addEventListener("click", () => api.roundConfirm());
document.querySelector("#close")?.addEventListener("click", () => api.roundCancel());
