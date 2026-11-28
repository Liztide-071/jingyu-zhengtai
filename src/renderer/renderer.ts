import { classifyPress, chooseHitStrategy, isSpriteHit } from "../shared/hit.js";
import { overlayPointerHit } from "../shared/overlay.js";
import { squashScale, SQ_DURATION_MS } from "../shared/physics.js";

interface PlayCommand {
  kind: "play";
  token: number;
  url: string;
  loop: boolean;
  mirror: boolean;
}
interface SquashCommand {
  kind: "squash";
  amount: number;
}
interface OverlayPayload {
  visible: boolean;
  balanceAmount: string | null;
  usageAmount: string | null;
  band: number;
  bubbles?: Array<{ id: string; text: string; kind: "usage" | "balance" }>;
  hold?: boolean;
  clock?: string;
  tasks?: { side: "left" | "right"; visible: boolean; items: Array<{ id: string; text: string }> };
}

interface Bootstrap {
  mode: "pet" | "missing";
  text?: string;
  paths?: string[];
}

declare global {
  interface Window {
    bluefin: {
      onBootstrap(callback: (payload: Bootstrap) => void): void;
      onCommand(callback: (payload: PlayCommand | SquashCommand) => void): void;
      onProbe(callback: (payload: { x: number; y: number }) => void): void;
      probeResult(hit: boolean): void;
      clipEnded(token: number): void;
      clipTime(token: number, time: number, duration: number): void;
      pointer(kind: string, payload: Record<string, number>): void;
      contextMenu(): void;
      openAccount(): void;
      onOverlay(callback: (payload: OverlayPayload) => void): void;
      openPackDir(): void;
      quit(): void;
    };
  }
}

const video = document.querySelector("video") as HTMLVideoElement;
const canvas = document.createElement("canvas");
const context = canvas.getContext("2d", { willReadFrequently: true });
let token = 0;
let strategy: "pixel" | "box" = "pixel";
let mirror = false;
let down: { x: number; y: number } | null = null;
let dragged = false;

function paintTransform(extra = ""): void {
  const flip = mirror ? "scaleX(-1)" : "";
  video.style.transform = [flip, extra].filter(Boolean).join(" ");
}

function videoBox(): { left: number; top: number; width: number; height: number } {
  const box = video.getBoundingClientRect();
  return { left: box.left, top: box.top, width: box.width, height: box.height };
}

function sampleAlpha(localX: number, localY: number, boxWidth: number, boxHeight: number): number {
  if (!context || video.readyState < 2 || video.videoWidth === 0 || boxWidth <= 0 || boxHeight <= 0) return 0;
  const width = 160;
  const height = 90;
  canvas.width = width;
  canvas.height = height;
  context.clearRect(0, 0, width, height);
  context.drawImage(video, 0, 0, width, height);
  const px = Math.max(0, Math.min(width - 1, Math.floor((localX / boxWidth) * width)));
  const py = Math.max(0, Math.min(height - 1, Math.floor((localY / boxHeight) * height)));
  return context.getImageData(px, py, 1, 1).data[3];
}

function gridAlphas(): number[] {
  const box = videoBox();
  const values: number[] = [];
  for (let y = 8; y < box.height; y += Math.max(20, Math.floor(box.height / 6))) {
    for (let x = 8; x < box.width; x += Math.max(20, Math.floor(box.width / 8))) {
      values.push(sampleAlpha(x, y, box.width, box.height));
    }
  }
  return values;
}

function pillRects(): Array<{ x: number; y: number; width: number; height: number }> {
  return [...document.querySelectorAll(".pill")].flatMap((node) => {
    const pill = node as HTMLElement;
    if (pill.hidden) return [];
    const box = pill.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return [];
    return [{ x: box.left, y: box.top, width: box.width, height: box.height }];
  });
}

function spriteHit(x: number, y: number): boolean {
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
    stageHeight: box.height,
  });
}

function hitAt(x: number, y: number): boolean {
  return overlayPointerHit({ pills: pillRects(), x, y, spriteHit: spriteHit(x, y) });
}

function showAmount(pillId: string, textId: string, amount: string | null, pattern: RegExp): void {
  const pill = document.querySelector(pillId) as HTMLElement | null;
  const text = document.querySelector(textId);
  if (!pill || !text) return;
  if (amount === null || !pattern.test(amount)) {
    pill.hidden = true;
    text.textContent = "";
    return;
  }
  text.textContent = amount;
  pill.hidden = false;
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
        }),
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
    const tick = (now: number) => {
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
  void video.play().catch(() => undefined);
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

const sprout = `<svg class="sprout" viewBox="0 0 16 16" aria-hidden="true"><path d="M8.1 14.4V8.2" stroke="#2f8f3e" stroke-width="1.5" fill="none" stroke-linecap="round" /><path d="M8.1 8.6C7.2 5.4 4.1 4.5 3.1 6.4c1.7.2 3.5 1 5 2.2z" fill="#46b35a" /><path d="M8.3 7.6c.7-2.9 3.6-3.9 4.8-2.1-1.9.1-3.6.9-4.8 2.1z" fill="#2f9a45" /></svg>`;

window.bluefin.onOverlay((payload) => {
  document.documentElement.style.setProperty("--band", `${Math.max(0, payload.band)}px`);
  const pills = document.querySelector("#pills") as HTMLElement | null;
  const bubbles = payload.bubbles ?? [];
  if (pills) {
    pills.hidden = bubbles.length === 0;
    pills.replaceChildren(
      ...bubbles.map((bubble) => {
        const node = document.createElement("div");
        node.className = bubble.kind === "balance" ? "pill" : "pill usage-pill";
        if (bubble.kind === "balance" && /^(¥|\$)\d+(\.\d+)?$|^\d+(\.\d+)? [A-Z]{3}$/.test(bubble.text)) {
          node.innerHTML = `余额（${sprout}）${bubble.text}`;
        } else {
          node.textContent = bubble.text;
        }
        return node;
      }),
    );
  }
  const hold = document.querySelector("#hold") as HTMLElement | null;
  const clock = document.querySelector("#clock");
  if (hold) hold.hidden = !payload.hold;
  if (clock) clock.textContent = payload.clock ?? "";
  const video = document.querySelector("video") as HTMLElement | null;
  if (video) video.style.visibility = payload.hold ? "hidden" : "visible";
  const banners = document.querySelector("#banners") as HTMLElement | null;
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
      }),
    );
  }
});

window.bluefin.onProbe((point) => {
  window.bluefin.probeResult(hitAt(point.x, point.y));
});

let onPill = false;

function capturePointer(event: PointerEvent): void {
  const target = event.target instanceof Element ? event.target : document.documentElement;
  try {
    target.setPointerCapture(event.pointerId);
  } catch {
    /* 捕获失败时仍靠 pointerup。 */
  }
}

window.addEventListener("pointerdown", (event) => {
  if (event.button === 2 && !document.body.classList.contains("missing")) {
    event.preventDefault();
    window.bluefin.contextMenu();
    return;
  }
  onPill = event.button === 0 && !!(event.target as Element | null)?.closest?.(".pill");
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

function endPointer(event: PointerEvent) {
  if (onPill) {
    const stillOnPill = !!(event.target as Element | null)?.closest?.(".pill");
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
