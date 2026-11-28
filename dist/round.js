"use strict";
(() => {
  // src/renderer/round.ts
  var api = window.bluefin;
  document.querySelector("#ok")?.addEventListener("click", () => api.roundConfirm());
  document.querySelector("#close")?.addEventListener("click", () => api.roundCancel());
})();
//# sourceMappingURL=round.js.map
