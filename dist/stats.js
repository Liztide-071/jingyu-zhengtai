"use strict";
(() => {
  // src/renderer/stats.ts
  var focusedKey = false;
  var api = window.bluefin;
  function text(id) {
    const node = document.querySelector(id);
    if (!node) throw new Error(id);
    return node;
  }
  function render(status) {
    const box = document.querySelector("#enabled");
    if (box) box.checked = status.enabled;
    text("#message").textContent = status.message;
    const balance = text("#balance");
    if (!status.balance) {
      balance.textContent = "\u6CA1\u6709\u53EF\u663E\u793A\u7684\u4F59\u989D\u3002\u672A\u8FDE\u63A5\u3001\u88AB\u62D2\u7EDD\u6216\u5C1A\u672A\u6210\u529F\u8BFB\u53D6\u65F6\uFF0C\u8FD9\u91CC\u4E0D\u4F1A\u51FA\u73B0\u6570\u5B57\u3002";
    } else {
      const lines = status.balance.accounts.map(
        (account) => `${account.currency} \u603B\u989D ${account.total}\uFF08\u8D60\u9001 ${account.granted}\uFF0C\u5145\u503C ${account.toppedUp}\uFF09\u3002\u8303\u56F4\uFF1A${account.scope}\u3002`
      );
      const available = status.balance.isAvailable === null ? "\u63A5\u53E3\u6CA1\u6709\u7ED9\u51FA\u662F\u5426\u8DB3\u591F\u8C03\u7528\u3002" : status.balance.isAvailable ? "\u63A5\u53E3\u6807\u8BB0\u4E3A\u8DB3\u591F\u8C03\u7528\u3002" : "\u63A5\u53E3\u6807\u8BB0\u4E3A\u4E0D\u8DB3\u591F\u8C03\u7528\u3002";
      balance.textContent = `${status.balance.note} ${available} \u8BFB\u53D6\u65F6\u95F4 ${status.balance.fetchedAt}\u3002\u6765\u6E90 ${status.balance.source}\u3002${lines.join("")}`;
    }
    const today = text("#today");
    const buckets = Object.entries(status.today.buckets).filter((entry) => entry[1] !== void 0);
    today.textContent = buckets.length ? `${status.today.day} ${status.today.label} ${buckets.map((entry) => `${entry[0]} ${entry[1]}`).join("\uFF0C")}` : `${status.today.day} ${status.today.label} ${status.today.blocker ?? ""}`;
  }
  api.onAccountStatus((status) => {
    render(status);
    if (focusedKey) return;
    focusedKey = true;
    document.querySelector("#key")?.focus();
  });
  document.querySelector("#save")?.addEventListener("click", () => {
    const enabled = document.querySelector("#enabled").checked;
    const key = document.querySelector("#key").value;
    api.accountSave({ enabled, key });
    document.querySelector("#key").value = "";
  });
  document.querySelector("#refresh")?.addEventListener("click", () => api.accountRefresh());
  document.querySelector("#disconnect")?.addEventListener("click", () => {
    document.querySelector("#enabled").checked = false;
    api.accountDisconnect();
  });
  api.onPlatformStatus((status) => {
    const node = document.querySelector("#platform-message");
    if (!node) return;
    const tokens = status.tokens;
    node.textContent = typeof tokens === "number" && Number.isInteger(tokens) && tokens >= 0 ? `${status.message} \u7528\u91CF\u4E3A\uFF1A${tokens}` : status.message;
  });
  document.querySelector("#platform-login")?.addEventListener("click", () => api.platformLogin());
  document.querySelector("#platform-query")?.addEventListener("click", () => api.platformQuery());
  document.querySelector("#platform-logout")?.addEventListener("click", () => api.platformLogout());
})();
//# sourceMappingURL=stats.js.map
