"use strict";
(() => {
  // src/renderer/task.ts
  var api = window.bluefin;
  function paint(tasks, now) {
    const clock = document.querySelector("#now");
    if (clock) clock.textContent = now;
    const list = document.querySelector("#list");
    if (!list) return;
    list.replaceChildren(
      ...tasks.map((task) => {
        const li = document.createElement("li");
        li.className = "task";
        const name = document.createElement("span");
        name.textContent = task.name;
        li.append(name);
        if (task.startedAt !== null) {
          const mark = document.createElement("span");
          mark.className = "for";
          const live = document.createElement("span");
          live.className = "live";
          live.textContent = "\u8BA1\u65F6\u4E2D";
          mark.append(` for ${new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(task.startedAt)} `);
          mark.append(live);
          li.append(mark);
        } else {
          const button = document.createElement("button");
          button.className = "start";
          button.type = "button";
          button.textContent = "\u5F00\u59CB";
          button.addEventListener("click", () => api.taskStart(task.id));
          li.append(button);
        }
        return li;
      })
    );
  }
  api.onTasks((payload) => paint(payload.tasks, payload.now));
  document.querySelector("#add")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.querySelector("#name");
    const name = input.value.trim();
    if (!name) return;
    api.taskAdd(name);
    input.value = "";
  });
  document.querySelector("#close")?.addEventListener("click", () => api.taskClose());
})();
//# sourceMappingURL=task.js.map
