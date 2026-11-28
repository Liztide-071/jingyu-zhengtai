"use strict";
(() => {
  // src/shared/geometry.ts
  var rectRight = (rect) => rect.x + rect.width;
  var rectBottom = (rect) => rect.y + rect.height;
  function pointInRect(rect, x, y) {
    return x >= rect.x && x < rectRight(rect) && y >= rect.y && y < rectBottom(rect);
  }
  function hitBoxLocal(stageWidth, stageHeightPx) {
    return {
      x0: 200 / 640 * stageWidth,
      y0: 50 / 360 * stageHeightPx,
      x1: 440 / 640 * stageWidth,
      y1: 335 / 360 * stageHeightPx
    };
  }
  function pointInHitBox(x, y, stageWidth, stageHeightPx) {
    const box = hitBoxLocal(stageWidth, stageHeightPx);
    return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
  }

  // src/shared/hit.ts
  var ALPHA_THRESHOLD = 24;
  function chooseHitStrategy(samples) {
    if (samples.length === 0) return "box";
    if (samples.every((alpha) => alpha >= 250)) return "box";
    if (samples.every((alpha) => alpha < ALPHA_THRESHOLD)) return "box";
    return "pixel";
  }
  function isSpriteHit(input) {
    if (input.strategy === "pixel") return input.alpha >= ALPHA_THRESHOLD;
    return pointInHitBox(input.localX, input.localY, input.stageWidth, input.stageHeight);
  }
  function classifyPress(distance, threshold = 5) {
    return distance >= threshold ? "drag" : "click";
  }

  // src/shared/display-size.ts
  var OVERLAY_WIDTH = 462;
  var OVERLAY_HEIGHT_EXACT = OVERLAY_WIDTH * 9 / 16;

  // src/shared/overlay.ts
  function overlayPointerHit(input) {
    if (input.pills.some((pill) => pointInRect(pill, input.x, input.y))) return true;
    return input.spriteHit;
  }

  // src/shared/physics.ts
  var SQ_SQUASH = 0.55;
  var SQ_DURATION_MS = 220;
  function squashScale(u, squash = SQ_SQUASH) {
    if (u < 0.45) {
      const p2 = u / 0.45;
      return 1 - (1 - squash) * p2 * p2;
    }
    const p = (u - 0.45) / 0.55;
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const f = 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
    return Math.min(1.12, squash + (1 - squash) * Math.max(f, 0));
  }

  // src/renderer/renderer.ts
  var video = document.querySelector("video");
  var canvas = document.createElement("canvas");
  var context = canvas.getContext("2d", { willReadFrequently: true });
  var token = 0;
  var strategy = "pixel";
  var mirror = false;
  var down = null;
  var dragged = false;
  function paintTransform(extra = "") {
    const flip = mirror ? "scaleX(-1)" : "";
    video.style.transform = [flip, extra].filter(Boolean).join(" ");
  }
  function videoBox() {
    const box = video.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height };
  }
  function sampleAlpha(localX, localY, boxWidth, boxHeight) {
    if (!context || video.readyState < 2 || video.videoWidth === 0 || boxWidth <= 0 || boxHeight <= 0) return 0;
    const width = 160;
    const height = 90;
    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    context.drawImage(video, 0, 0, width, height);
    const px = Math.max(0, Math.min(width - 1, Math.floor(localX / boxWidth * width)));
    const py = Math.max(0, Math.min(height - 1, Math.floor(localY / boxHeight * height)));
    return context.getImageData(px, py, 1, 1).data[3];
  }
  function gridAlphas() {
    const box = videoBox();
    const values = [];
    for (let y = 8; y < box.height; y += Math.max(20, Math.floor(box.height / 6))) {
      for (let x = 8; x < box.width; x += Math.max(20, Math.floor(box.width / 8))) {
        values.push(sampleAlpha(x, y, box.width, box.height));
      }
    }
    return values;
  }
  function pillRects() {
    return [...document.querySelectorAll(".pill")].flatMap((node) => {
      const pill = node;
      if (pill.hidden) return [];
      const box = pill.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) return [];
      return [{ x: box.left, y: box.top, width: box.width, height: box.height }];
    });
  }
  function spriteHit(x, y) {
    const box = videoBox();
    const localX = x - box.left;
    const localY = y - box.top;
    if (localX < 0 || localY < 0 || localX >= box.width || localY >= box.height) return false;
    return isSpriteHit({
      strategy,
      alpha: sampleAlpha(localX, localY, box.width, box.height),
      localX,
      localY,
      stageWidth: box.width,
      stageHeight: box.height
    });
  }
  function hitAt(x, y) {
    return overlayPointerHit({ pills: pillRects(), x, y, spriteHit: spriteHit(x, y) });
  }
  window.bluefin.onBootstrap((payload) => {
    if (payload.mode === "missing") {
      document.body.classList.add("missing");
      const text = document.querySelector("#notice-text");
      const list = document.querySelector("#notice-paths");
      if (text) text.textContent = payload.text ?? "";
      if (list) {
        list.replaceChildren(
          ...(payload.paths ?? []).map((item) => {
            const li = document.createElement("li");
            li.textContent = item;
            return li;
          })
        );
      }
      return;
    }
    document.body.classList.remove("missing");
  });
  window.bluefin.onCommand((command) => {
    if (command.kind === "squash") {
      const started = performance.now();
      const amount = command.amount;
      const tick = (now) => {
        const u = Math.min(1, (now - started) / SQ_DURATION_MS);
        const scaleY = squashScale(u, amount);
        paintTransform(`scaleY(${scaleY})`);
        if (u < 1) requestAnimationFrame(tick);
        else paintTransform();
      };
      requestAnimationFrame(tick);
      return;
    }
    token = command.token;
    mirror = command.mirror;
    video.loop = command.loop;
    paintTransform();
    video.src = command.url;
    void video.play().catch(() => void 0);
  });
  video.addEventListener("loadeddata", () => {
    strategy = chooseHitStrategy(gridAlphas());
  });
  video.addEventListener("ended", () => {
    if (!video.loop) window.bluefin.clipEnded(token);
  });
  video.addEventListener("timeupdate", () => {
    window.bluefin.clipTime(token, video.currentTime, Number.isFinite(video.duration) ? video.duration : 10);
  });
  var sprout = `<svg class="sprout" viewBox="0 0 16 16" aria-hidden="true"><path d="M8.1 14.4V8.2" stroke="#2f8f3e" stroke-width="1.5" fill="none" stroke-linecap="round" /><path d="M8.1 8.6C7.2 5.4 4.1 4.5 3.1 6.4c1.7.2 3.5 1 5 2.2z" fill="#46b35a" /><path d="M8.3 7.6c.7-2.9 3.6-3.9 4.8-2.1-1.9.1-3.6.9-4.8 2.1z" fill="#2f9a45" /></svg>`;
  window.bluefin.onOverlay((payload) => {
    document.documentElement.style.setProperty("--band", `${Math.max(0, payload.band)}px`);
    const pills = document.querySelector("#pills");
    const bubbles = payload.bubbles ?? [];
    if (pills) {
      pills.hidden = bubbles.length === 0;
      pills.replaceChildren(
        ...bubbles.map((bubble) => {
          const node = document.createElement("div");
          node.className = bubble.kind === "balance" ? "pill" : "pill usage-pill";
          if (bubble.kind === "balance" && /^(¥|\$)\d+(\.\d+)?$|^\d+(\.\d+)? [A-Z]{3}$/.test(bubble.text)) {
            node.innerHTML = `\u4F59\u989D\uFF08${sprout}\uFF09${bubble.text}`;
          } else {
            node.textContent = bubble.text;
          }
          return node;
        })
      );
    }
    const hold = document.querySelector("#hold");
    const clock = document.querySelector("#clock");
    if (hold) hold.hidden = !payload.hold;
    if (clock) clock.textContent = payload.clock ?? "";
    const video2 = document.querySelector("video");
    if (video2) video2.style.visibility = payload.hold ? "hidden" : "visible";
    const banners = document.querySelector("#banners");
    const task = payload.tasks;
    if (banners) {
      banners.className = task?.side === "left" ? "left" : "right";
      banners.hidden = !task?.visible || !task.items.length;
      banners.replaceChildren(
        ...(task?.items ?? []).map((item) => {
          const row = document.createElement("div");
          row.className = "banner";
          const dots = document.createElement("span");
          dots.className = "dots";
          dots.append(document.createElement("span"));
          const label = document.createElement("span");
          label.textContent = item.text;
          row.append(dots, label);
          return row;
        })
      );
    }
  });
  window.bluefin.onProbe((point) => {
    window.bluefin.probeResult(hitAt(point.x, point.y));
  });
  var onPill = false;
  function capturePointer(event) {
    const target = event.target instanceof Element ? event.target : document.documentElement;
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
    }
  }
  window.addEventListener("pointerdown", (event) => {
    if (event.button === 2 && !document.body.classList.contains("missing")) {
      event.preventDefault();
      window.bluefin.contextMenu();
      return;
    }
    onPill = event.button === 0 && !!event.target?.closest?.(".pill");
    if (onPill || event.button !== 0 || document.body.classList.contains("missing")) return;
    capturePointer(event);
    down = { x: event.screenX, y: event.screenY };
    dragged = false;
  });
  window.addEventListener("pointermove", (event) => {
    if (!down || dragged) return;
    const distance = Math.hypot(event.screenX - down.x, event.screenY - down.y);
    if (classifyPress(distance) === "drag") {
      dragged = true;
      window.bluefin.pointer("drag-start", { x: event.screenX, y: event.screenY });
    }
  });
  function endPointer(event) {
    if (onPill) {
      const stillOnPill = !!event.target?.closest?.(".pill");
      if (event.type === "pointerup" && stillOnPill) window.bluefin.openAccount();
      onPill = false;
      down = null;
      dragged = false;
      return;
    }
    if (!down && !dragged) return;
    if (dragged) window.bluefin.pointer("drag-end", { x: event.screenX, y: event.screenY });
    else if (down) window.bluefin.pointer("click", {});
    down = null;
    dragged = false;
  }
  window.addEventListener("pointerup", endPointer);
  window.addEventListener("pointercancel", endPointer);
  window.addEventListener("lostpointercapture", endPointer);
  window.addEventListener("blur", () => {
    if (!dragged && !down) return;
    endPointer(new PointerEvent("pointercancel"));
  });
  window.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    if (!document.body.classList.contains("missing")) window.bluefin.contextMenu();
  });
  document.querySelector("#open-pack")?.addEventListener("click", () => window.bluefin.openPackDir());
  document.querySelector("#quit")?.addEventListener("click", () => window.bluefin.quit());
})();
//# sourceMappingURL=renderer.js.map
