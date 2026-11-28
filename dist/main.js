// src/main/main.ts
import { app, BrowserWindow as BrowserWindow3, Menu, Tray, dialog, ipcMain as ipcMain2, nativeImage, protocol, screen, session as session2, shell } from "electron";
import { copyFileSync, existsSync as existsSync2, mkdirSync, readFileSync as readFileSync2, writeFileSync as writeFileSync2 } from "node:fs";
import path3 from "node:path";
import { fileURLToPath } from "node:url";

// src/shared/upstream-catalog.json
var upstream_catalog_default = {
  source: {
    repo: "PC2005-cloud/dsh-pet",
    version: "0.2.12",
    license: "MIT",
    note: "Action names and numeric parameters only. No artwork, prompts, or meme text."
  },
  stage: {
    canvasWidth: 640,
    canvasHeight: 360,
    feetY: 330,
    hitBox: {
      x0: 200,
      y0: 50,
      x1: 440,
      y1: 335
    },
    displayWidth: 462,
    referenceWidth: 462,
    corner: "top-right",
    marginX: 24,
    marginY: 100
  },
  weights: {
    idle: 10,
    turn: 5,
    move: 5
  },
  physics: {
    gravity: 1400,
    restitution: 0.78,
    groundFriction: 2.5,
    ceilingBounce: true,
    throwPower: 1,
    petCollision: false
  },
  idle: [
    "\u5F85\u673A\u547C\u5438\u4F11\u95F2"
  ],
  turn: [
    "\u4E1C\u5F20\u897F\u671B"
  ],
  drag: [
    "\u88AB\u9F20\u6807\u62D6\u62FD\u60AC\u7A7A\u53CD\u9988"
  ],
  clicks: [
    "\u70B9\u51FB\u56DE\u5E94-\u5F00\u5FC3\u8DC3\u52A8",
    "\u70B9\u51FB\u56DE\u5E94-\u5BB3\u7F9E\u60CA\u8BB6",
    "\u70B9\u51FB\u56DE\u5E94-\u50B2\u5A07\u751F\u6C14",
    "\u70B9\u51FB\u56DE\u5E94-\u6320\u75D2\u54AF\u54AF\u7B11",
    "\u70B9\u51FB\u56DE\u5E94-\u5143\u6C14\u6325\u624B"
  ],
  moves: [
    {
      name: "\u8783\u87F9\u8D70\u8DEF",
      minDist: 60,
      maxDist: 240,
      margin: 20,
      leadSec: 2,
      tailSec: 2
    },
    {
      name: "\u539F\u5730\u6F02\u6D6E\u8E0F\u6B65",
      minDist: 40,
      maxDist: 120,
      margin: 20,
      leadSec: 2,
      tailSec: 2
    },
    {
      name: "\u539F\u5730\u5DE6\u8F6C\u5954\u8DD1",
      minDist: 120,
      maxDist: 320,
      margin: 20,
      leadSec: 1.75,
      tailSec: 4.8
    }
  ],
  categories: [
    {
      id: "\u5C0F\u52A8\u4F5C",
      weight: 20,
      actions: [
        "\u60A0\u95F2\u54FC\u6B4C",
        "\u8D85\u5927\u4F38\u61D2\u8170",
        "\u539F\u5730\u6572\u51FB\u684C\u9762\u4E92\u52A8",
        "\u539F\u5730\u91CD\u529B\u4E0B\u8E72\u538B\u7F29",
        "\u54C8\u6B20\u8FDE\u5929",
        "\u539F\u5730\u5C0F\u61A9\u6C89\u7720",
        "\u5973\u4EC6\u5C48\u819D\u793C\u4EEA",
        "\u88AB\u5413\u4E00\u8DF3",
        "\u5C0F\u5E45\u5EA6\u539F\u5730360\u5EA6\u65CB\u8F6C\u5C55\u793A",
        "\u5077\u5403\u96F6\u98DF\u88AB\u6293\u4F4F",
        "\u7528\u9CB8\u9C7C\u5C3E\u5DF4\u62CD\u6253\u5730\u9762",
        "\u6253\u778C\u7761\u88AB\u60CA\u9192",
        "\u7167\u955C\u5B50",
        "\u6574\u4F53\u6362\u88C5\u8BD5\u8272",
        "\u8F7B\u5FEB\u8BB0\u5F55",
        "\u5199\u4EE3\u7801",
        "\u6447\u6247\u7EB3\u51C9",
        "\u6668\u95F4\u5237\u7259"
      ]
    },
    {
      id: "\u73A9\u800D",
      weight: 20,
      actions: [
        "\u539F\u5730\u4E13\u5FC3\u73A9\u9B54\u65B9",
        "\u539F\u5730\u8E72\u4E0B\u73A9\u73A9\u5177\u6C7D\u8F66",
        "\u9CB8\u9C7C\u5410\u6CE1\u6CE1\u7279\u6548",
        "\u539F\u5730\u8DF3\u8DC3\u6293\u788E\u5934\u9876\u7269\u54C1",
        "\u73A9\u6E38\u620F\u6C14\u6025\u8D25\u574F",
        "\u73A9\u6C34\u67AA",
        "\u5C0F\u63D0\u7434\u6F14\u594F",
        "\u84DD\u9CB8\u73B0\u4E16",
        "\u4F18\u96C5\u5973\u4EC6\u821E",
        "\u8F7B\u5FEB\u6447\u6446\u821E",
        "\u53EF\u7231\u5B85\u821E",
        "\u5439\u6C14\u7403",
        "\u52A8\u7269\u73AF\u7ED5",
        "\u653E\u98CE\u7B5D",
        "\u62C6\u793C\u7269",
        "\u53D8\u9E3D\u5B50",
        "\u6251\u514B\u9B54\u672F",
        "\u62BD\u9640\u87BA",
        "\u5439\u7B1B\u5B50",
        "\u8774\u8776\u871C\u8702\u73AF\u7ED5\u5934\u9876\u5F00\u82B1",
        "\u64B8\u732B",
        "\u51ED\u7A7A\u751F\u82B1",
        "\u9A91\u6728\u9A6C",
        "\u4E09\u7403\u629B\u63A5",
        "\u8E22\u6BFD\u5B50",
        "\u4E0B\u4E94\u5B50\u68CB",
        "\u8361\u79CB\u5343"
      ]
    },
    {
      id: "\u5403\u4EC0\u4E48",
      weight: 16,
      actions: [
        "\u5403\u767D\u996D",
        "\u5927\u53E3\u5403\u96F6\u98DF",
        "\u5403Token",
        "\u5403\u65E9\u9910",
        "\u5403\u5348\u9910",
        "\u5403\u665A\u9910",
        "\u5403\u51B0\u6DC7\u6DCB\u878D\u5316",
        "\u5403\u5927\u95F8\u87F9",
        "\u5403\u7CD6\u846B\u82A6",
        "\u5403\u957F\u5BFF\u9762",
        "\u5403\u897F\u74DC",
        "\u6DAE\u706B\u9505"
      ]
    },
    {
      id: "\u65F6\u8282",
      weight: 14,
      actions: [
        "\u88AB\u843D\u53F6\u6DF9\u6CA1",
        "\u4E2D\u79CB\u8D4F\u6708\u5403\u6708\u997C",
        "\u5806\u96EA\u4EBA",
        "\u653E\u70DF\u82B1",
        "\u5403\u7CBD\u5B50",
        "\u5403\u5E74\u7CD5",
        "\u5403\u9752\u56E2",
        "\u5403\u814A\u516B\u7CA5",
        "\u5403\u91CD\u9633\u7CD5",
        "\u6536\u7EA2\u5305",
        "\u5199\u798F\u5B57",
        "\u7A7F\u9488\u4E5E\u5DE7",
        "\u821E\u72EE\u5934",
        "\u8BA8\u7CD6\u5357\u74DC\u706F",
        "\u63D2\u8331\u8438\u8D4F\u83CA",
        "\u653E\u6CB3\u706F",
        "\u840C\u5316\u5C0F\u5E7D\u7075",
        "\u88C5\u70B9\u5723\u8BDE\u6811",
        "\u653E\u5B54\u660E\u706F",
        "\u5403\u6C64\u5706",
        "\u5403\u997A\u5B50"
      ]
    },
    {
      id: "\u6587\u5B57",
      weight: 10,
      noMirror: true,
      actions: [
        "\u662F\u554A\uFF0C\u5403\u4EC0\u4E48",
        "\u6DF1\u5EA6\u601D\u8003\u788E\u788E\u5FF5"
      ]
    }
  ],
  events: {
    balance: [
      "\u4F59\u989D-\u94B1\u888B\u6EE1\u6EA2",
      "\u4F59\u989D-\u91D1\u888B\u53EE\u5F53",
      "\u4F59\u989D-\u94B1\u888B\u5982\u5E38",
      "\u4F59\u989D-\u6570\u91D1\u76B1\u7709",
      "\u4F59\u989D-\u888B\u7A7A\u5982\u6D17",
      "\u4F59\u989D-\u5206\u6587\u4E0D\u5269"
    ],
    whisper: [
      "\u788E\u788E\u5FF5-\u64E6\u684C\u788E\u788E\u5FF5",
      "\u788E\u788E\u5FF5-\u53D1\u5446\u788E\u788E\u5FF5",
      "\u788E\u788E\u5FF5-\u5BF9\u5C4F\u788E\u788E\u5FF5"
    ],
    workStatus: [
      "\u5DE5\u4F5C\u72B6\u6001-\u601D\u8003\u5192\u6CE1",
      "\u5DE5\u4F5C\u72B6\u6001-\u5FD9\u788C\u70B9\u6309",
      "\u5DE5\u4F5C\u72B6\u6001-\u6E05\u70B9\u5F52\u6863",
      "\u5DE5\u4F5C\u72B6\u6001-\u539F\u5730\u8E31\u6B65\u5F20\u671B",
      "\u5DE5\u4F5C\u72B6\u6001-\u96C0\u8DC3\u5E86\u795D",
      "\u5DE5\u4F5C\u72B6\u6001-\u5782\u5934\u53F9\u6C14\u5192\u6C57"
    ]
  },
  userStatedActionCount: 109,
  actionCount: 106,
  namesSha256: "9d68ec5d7d7b895f83ff8823cfd6df9b780a1f66332f4164cf69641d04ca0e27"
};

// src/shared/sleep.ts
var SLEEP_ENTER = "\u7761\u89C9-\u5F00\u59CB";
var SLEEP_LOOP = "\u7761\u89C9-\u5FAA\u73AF";
var SLEEP_WAKE = "\u7761\u89C9-\u8D77\u6765";
var SLEEP_NAMES = [SLEEP_ENTER, SLEEP_LOOP, SLEEP_WAKE];

// src/shared/catalog.ts
var UPSTREAM = upstream_catalog_default;
var USER_STATED_ACTION_COUNT = UPSTREAM.userStatedActionCount;
function chainNames(catalog2) {
  return [
    ...catalog2.idle,
    ...catalog2.turn,
    ...catalog2.drag,
    ...catalog2.clicks,
    ...catalog2.moves.map((move) => move.name),
    ...catalog2.categories.flatMap((category) => category.actions)
  ];
}
function eventNames(catalog2) {
  return [...catalog2.events.balance, ...catalog2.events.whisper, ...catalog2.events.workStatus];
}
function allRoleNames(catalog2) {
  return [...chainNames(catalog2), ...eventNames(catalog2)];
}
function moveSpec(catalog2, name) {
  return catalog2.moves.find((move) => move.name === name);
}
function menuGroups(catalog2, extraNames = [], sleepNames = SLEEP_NAMES) {
  const known = /* @__PURE__ */ new Set([...allRoleNames(catalog2), ...sleepNames]);
  const extras = [...new Set(extraNames.filter((name) => !known.has(name)))].sort();
  return [
    { id: "idle", label: "\u5F85\u673A", names: catalog2.idle, manualOnly: false },
    { id: "turn", label: "\u8F6C\u5411", names: catalog2.turn, manualOnly: false },
    { id: "drag", label: "\u62D6\u62FD", names: catalog2.drag, manualOnly: false },
    { id: "clicks", label: "\u70B9\u51FB\u56DE\u5E94", names: catalog2.clicks, manualOnly: false },
    { id: "moves", label: "\u79FB\u52A8", names: catalog2.moves.map((move) => move.name), manualOnly: false },
    ...catalog2.categories.map((category) => ({
      id: category.id,
      label: category.id,
      names: category.actions,
      manualOnly: false
    })),
    { id: "balance", label: "\u4F59\u989D\u52A8\u753B\uFF08\u4EC5\u624B\u52A8\uFF09", names: catalog2.events.balance, manualOnly: true },
    { id: "whisper", label: "\u788E\u788E\u5FF5\u52A8\u753B\uFF08\u4EC5\u624B\u52A8\uFF09", names: catalog2.events.whisper, manualOnly: true },
    { id: "work", label: "\u5DE5\u4F5C\u72B6\u6001\u52A8\u753B\uFF08\u4EC5\u624B\u52A8\uFF09", names: catalog2.events.workStatus, manualOnly: true },
    { id: "sleep", label: "\u7761\u89C9", names: [...sleepNames], manualOnly: false },
    { id: "extra", label: "\u672A\u5199\u5165\u914D\u7F6E", names: extras, manualOnly: true }
  ];
}
function expectedAnimationNames(catalog2 = UPSTREAM) {
  return [...allRoleNames(catalog2), ...SLEEP_NAMES];
}

// src/shared/geometry.ts
var rectRight = (rect) => rect.x + rect.width;
var rectBottom = (rect) => rect.y + rect.height;
function pointInRect(rect, x, y) {
  return x >= rect.x && x < rectRight(rect) && y >= rect.y && y < rectBottom(rect);
}
function indexAtPoint(rects, x, y) {
  for (let i = 0; i < rects.length; i += 1) {
    if (pointInRect(rects[i], x, y)) return i;
  }
  return -1;
}
function distToRectSq(rect, x, y) {
  const dx = Math.max(rect.x - x, 0, x - rectRight(rect));
  const dy = Math.max(rect.y - y, 0, y - rectBottom(rect));
  return dx * dx + dy * dy;
}
function nearestIndex(rects, x, y) {
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < rects.length; i += 1) {
    const distance = distToRectSq(rects[i], x, y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
}
function clampPointInRect(rect, x, y) {
  return {
    x: Math.min(Math.max(x, rect.x), rectRight(rect) - 1),
    y: Math.min(Math.max(y, rect.y), rectBottom(rect) - 1)
  };
}
function clampPointToRegion(rects, x, y) {
  if (indexAtPoint(rects, x, y) >= 0) return { x, y };
  const index = nearestIndex(rects, x, y);
  return index < 0 ? { x, y } : clampPointInRect(rects[index], x, y);
}
function stageHeight(stageWidth) {
  return stageWidth * 360 / 640;
}
function sideAllow(stageWidth) {
  return 200 / 640 * stageWidth;
}
function anchorTopRight(input) {
  const height = stageHeight(input.stageWidth);
  return {
    x: input.area.x + input.area.width - input.stageWidth - input.marginX,
    y: input.area.y + input.marginY
  };
}
function windowCenter(x, y, stageWidth) {
  return { cx: x + stageWidth / 2, cy: y + stageHeight(stageWidth) / 2 };
}
function topLeftFromCenter(cx, cy, stageWidth) {
  return { x: cx - stageWidth / 2, y: cy - stageHeight(stageWidth) / 2 };
}
function planMovePixels(input) {
  if (input.areas.length === 0) return null;
  const target = input.cx + input.dir * input.distance;
  const bodyHalf = input.halfW - input.sideAllow;
  const left = target - bodyHalf - input.margin;
  const right = target + bodyHalf + input.margin;
  if (indexAtPoint(input.areas, left, input.cy) < 0) return null;
  if (indexAtPoint(input.areas, right, input.cy) < 0) return null;
  return { targetCx: target, targetCy: input.cy };
}
function movePosition(plan, clipSec, durationSec) {
  if (clipSec <= plan.leadSec) return { x: plan.fromX, y: plan.fromY };
  const moveEnd = Math.max(plan.leadSec, durationSec - plan.tailSec);
  if (clipSec >= moveEnd) return { x: plan.toX, y: plan.toY };
  const span = Math.max(moveEnd - plan.leadSec, 1e-3);
  const u = (clipSec - plan.leadSec) / span;
  return {
    x: plan.fromX + (plan.toX - plan.fromX) * u,
    y: plan.fromY + (plan.toY - plan.fromY) * u
  };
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
function clampWindow(area, x, y, width, height) {
  const maxX = Math.max(area.x, area.x + area.width - width);
  const maxY = Math.max(area.y, area.y + area.height - height);
  return {
    x: Math.min(Math.max(x, area.x), maxX),
    y: Math.min(Math.max(y, area.y), maxY)
  };
}

// src/shared/physics.ts
var TRAIL_KEEP_MS = 200;
var RELEASE_WINDOW_MS = 150;
var RELEASE_STALE_MS = 150;
var MIN_SPAN_MS = 20;
var SEG_MIN_DT_MS = 8;
var DEAD_ZONE_SPEED = 500;
var MAX_THROW_SPEED = 3600;
var PEAK_WEIGHT = 0.5;
var ACCEL_REF = 8e3;
var ACCEL_GAIN_MAX = 0.6;
var REST_VY = 40;
var REST_VX = 15;
var MAX_STEP_DT = 0.05;
var SQ_SOFT_SPEED = 300;
var SQ_HARD_SPEED = 1500;
var SQ_MAX_SQUASH = 0.55;
function throwBoundsIn(area, size, sideAllowPx) {
  return {
    minX: area.x - sideAllowPx,
    minY: area.y,
    maxX: rectRight(area) - size + sideAllowPx,
    maxY: rectBottom(area) - stageHeight(size)
  };
}
function throwSpace(areas2, panels2, size, sideAllowPx) {
  const panelList = panels2 && panels2.length === areas2.length ? panels2 : areas2;
  return {
    bounds: areas2.map((area) => throwBoundsIn(area, size, sideAllowPx)),
    areas: areas2,
    panels: panelList,
    size,
    sideAllow: sideAllowPx
  };
}
function screenOfBox(space, x, y) {
  const cx = x + space.size / 2;
  const cy = y + stageHeight(space.size) / 2;
  const hit = indexAtPoint(space.areas, cx, cy);
  return hit >= 0 ? hit : nearestFallback(space.areas, cx, cy);
}
function nearestFallback(rects, x, y) {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < rects.length; i += 1) {
    const dx = Math.max(rects[i].x - x, 0, x - rectRight(rects[i]));
    const dy = Math.max(rects[i].y - y, 0, y - rectBottom(rects[i]));
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return rects.length === 0 ? -1 : best;
}
function trimTrail(trail2, now) {
  const cutoff = now - TRAIL_KEEP_MS;
  let index = 0;
  while (index < trail2.length && trail2[index].t < cutoff) index += 1;
  return index === 0 ? trail2 : trail2.slice(index);
}
function softClampSpeed(speed) {
  if (speed <= 0) return 0;
  return MAX_THROW_SPEED * (1 - Math.exp(-speed / MAX_THROW_SPEED));
}
function estimateReleaseVelocity(trail2, now, physics2) {
  if (trail2.length === 0) return null;
  const last = trail2[trail2.length - 1];
  if (now - last.t > RELEASE_STALE_MS) return null;
  const win2 = trail2.filter((sample) => now - sample.t <= RELEASE_WINDOW_MS);
  if (win2.length < 2) return null;
  const first = win2[0];
  const end = win2[win2.length - 1];
  const spanMs = end.t - first.t;
  if (spanMs < MIN_SPAN_MS) return null;
  const baseVx = (end.x - first.x) / spanMs * 1e3;
  const baseVy = (end.y - first.y) / spanMs * 1e3;
  const baseSpeed = Math.hypot(baseVx, baseVy);
  if (baseSpeed < 1e-6) return null;
  const segSpeeds = [];
  let px = first.x;
  let py = first.y;
  let pt = first.t;
  for (const sample of win2.slice(1)) {
    const dt = sample.t - pt;
    if (dt >= SEG_MIN_DT_MS) {
      segSpeeds.push({ speed: Math.hypot(sample.x - px, sample.y - py) / dt * 1e3, tEnd: sample.t });
      px = sample.x;
      py = sample.y;
      pt = sample.t;
    }
  }
  const peakSpeed = segSpeeds.length ? Math.max(...segSpeeds.map((segment) => segment.speed)) : baseSpeed;
  let accel = 0;
  if (segSpeeds.length >= 2) {
    const lastSeg = segSpeeds[segSpeeds.length - 1];
    const firstSeg = segSpeeds[0];
    accel = (lastSeg.speed - firstSeg.speed) / Math.max((lastSeg.tEnd - firstSeg.tEnd) / 1e3, MIN_SPAN_MS / 1e3);
  }
  const speedBeforeClamp = ((1 - PEAK_WEIGHT) * baseSpeed + PEAK_WEIGHT * peakSpeed) * (1 + Math.min(Math.max(accel, 0) / ACCEL_REF, 1) * ACCEL_GAIN_MAX);
  const speed = softClampSpeed(speedBeforeClamp) * physics2.throwPower;
  if (speed < DEAD_ZONE_SPEED) return null;
  return { vx: baseVx / baseSpeed * speed, vy: baseVy / baseSpeed * speed };
}
function throwStepRegion(state, dtRaw, space, physics2) {
  const dt = Math.min(Math.max(dtRaw, 0), MAX_STEP_DT);
  let { x, y, vx, vy } = state;
  vy += physics2.gravity * dt;
  x += vx * dt;
  y += vy * dt;
  if (space.areas.length === 0) return { x, y, vx, vy, screen: -1, bounced: false, atRest: false, impactSpeed: 0 };
  let bounced = false;
  let impactSpeed = 0;
  let current = screenOfBox(space, x, y);
  let bounds = space.bounds[current];
  const panel = space.panels[current] ?? space.areas[current];
  const cy = y + stageHeight(space.size) / 2;
  if (x < bounds.minX) {
    if (indexAtPoint(space.panels, panel.x - 1, cy) < 0) {
      x = bounds.minX;
      vx = Math.abs(vx) * physics2.restitution;
      bounced = true;
    }
  } else if (x > bounds.maxX) {
    if (indexAtPoint(space.panels, rectRight(panel), cy) < 0) {
      x = bounds.maxX;
      vx = -Math.abs(vx) * physics2.restitution;
      bounced = true;
    }
  }
  current = screenOfBox(space, x, y);
  bounds = space.bounds[current];
  const panel2 = space.panels[current] ?? space.areas[current];
  const cx = x + space.size / 2;
  if (y < bounds.minY) {
    if (physics2.ceilingBounce && indexAtPoint(space.panels, cx, panel2.y - 1) < 0) {
      y = bounds.minY;
      vy = Math.abs(vy) * physics2.restitution;
      bounced = true;
    }
  } else if (y >= bounds.maxY) {
    if (indexAtPoint(space.panels, cx, rectBottom(panel2)) < 0) {
      const incoming = vy;
      y = bounds.maxY;
      vx *= Math.max(0, 1 - physics2.groundFriction * dt);
      if (Math.abs(vy) < REST_VY) vy = 0;
      else vy = -Math.abs(vy) * physics2.restitution;
      bounced = true;
      impactSpeed = incoming;
    }
  }
  current = screenOfBox(space, x, y);
  bounds = space.bounds[current];
  const speed = Math.hypot(vx, vy);
  const atRest = y >= bounds.maxY - 1 && Math.abs(vy) < 1 && Math.abs(vx) < REST_VX || bounced && speed < REST_VY && Math.abs(vy) < 1;
  return { x, y, vx, vy, screen: current, bounced, atRest, impactSpeed };
}
function landingSquash(impactSpeed) {
  const t = Math.min(Math.max((Math.abs(impactSpeed) - SQ_SOFT_SPEED) / (SQ_HARD_SPEED - SQ_SOFT_SPEED), 0), 1);
  return Math.min(0.8, 1 - t * (1 - SQ_MAX_SQUASH));
}

// src/shared/behavior.ts
function rollKind(roll, weights) {
  const topEnd = (weights.idle + weights.turn + weights.move) / 100;
  if (roll < weights.idle / 100) return "idle";
  if (roll < (weights.idle + weights.turn) / 100) return "turn";
  if (roll < topEnd) return "move";
  return "action";
}
function pick(pool, rng, exclude) {
  const entries = exclude === void 0 ? pool : pool.filter((item) => item !== exclude);
  const source = entries.length > 0 ? entries : pool;
  const index = Math.min(source.length - 1, Math.floor(rng() * source.length));
  return source[index];
}
function pickCategory(catalog2, facing, rng) {
  const available = catalog2.categories.filter((category) => category.actions.length > 0);
  const filtered = available.filter((category) => !(category.noMirror && facing === "right"));
  const eligible = filtered.length > 0 ? filtered : available;
  const total = eligible.reduce((sum, category) => sum + category.weight, 0) || 1;
  let cursor = rng() * total;
  for (const category of eligible) {
    cursor -= category.weight;
    if (cursor <= 0) return category;
  }
  return eligible[eligible.length - 1];
}
function base(action, facing, phase, loop, move) {
  return { phase, action, facing, paused: false, loop, move, squash: null, sleep: null };
}
function initialState(catalog2) {
  return base(catalog2.idle[0], "left", "chain", false, null);
}
function chainState(stateFacing, current, roll, ctx) {
  const { catalog: catalog2, rng, x, y, areas: areas2, stageWidth } = ctx;
  const kind = rollKind(roll, catalog2.weights);
  if (kind === "idle") return base(pick(catalog2.idle, rng, current), stateFacing, "chain", false, null);
  if (kind === "turn") return base(pick(catalog2.turn, rng, current), stateFacing, "chain", false, null);
  if (kind === "move") {
    const name = pick(
      catalog2.moves.map((move) => move.name),
      rng,
      current
    );
    const planned = planFor(catalog2, name, stateFacing, x, y, areas2, stageWidth, rng);
    if (!planned) return base(pick(catalog2.idle, rng, current), stateFacing, "chain", false, null);
    return base(name, planned.facing, "chain", false, planned.move);
  }
  const category = pickCategory(catalog2, stateFacing, rng);
  const pool = category?.actions ?? catalog2.idle;
  return base(pick(pool, rng, current), stateFacing, "chain", false, null);
}
function planFor(catalog2, name, facing, x, y, areas2, stageWidth, rng) {
  const spec = moveSpec(catalog2, name);
  if (!spec) return null;
  const scale2 = stageWidth / catalog2.stage.referenceWidth;
  const center = windowCenter(x, y, stageWidth);
  const dir = facing === "right" ? 1 : -1;
  const distance = Math.floor(spec.minDist * scale2 + rng() * Math.max(spec.maxDist - spec.minDist, 0) * scale2);
  const target = planMovePixels({
    cx: center.cx,
    cy: center.cy,
    dir,
    minDist: spec.minDist * scale2,
    maxDist: spec.maxDist * scale2,
    margin: spec.margin,
    halfW: stageWidth / 2,
    sideAllow: sideAllow(stageWidth),
    areas: areas2,
    distance
  });
  if (!target) return null;
  const topLeft = topLeftFromCenter(target.targetCx, target.targetCy, stageWidth);
  return {
    facing,
    move: { fromX: x, fromY: y, toX: topLeft.x, toY: topLeft.y, leadSec: spec.leadSec, tailSec: spec.tailSec }
  };
}
function canPlay(catalog2, name, extraNames) {
  return menuGroups(catalog2, extraNames).some((group) => group.names.includes(name));
}
function sleepClips(ctx) {
  return ctx.sleep ?? { enter: SLEEP_ENTER, loop: SLEEP_LOOP, wake: SLEEP_WAKE };
}
function enterSleep(facing, clips) {
  return { ...base(clips.enter, facing, "sleep", false, null), sleep: "enter" };
}
function loopSleep(facing, clips) {
  return { ...base(clips.loop, facing, "sleep", true, null), sleep: "loop" };
}
function wakeSleep(facing, clips) {
  return { ...base(clips.wake, facing, "sleep", false, null), sleep: "wake" };
}
function reduce(state, event, ctx) {
  const extra = ctx.extraNames ?? [];
  if (event.type === "pause") return { ...state, paused: true };
  if (event.type === "resume") return { ...state, paused: false };
  if (event.type === "reset") return initialState(ctx.catalog);
  if (state.paused && event.type !== "play" && event.type !== "sleep" && event.type !== "wake") return state;
  if (event.type === "play") {
    if (!canPlay(ctx.catalog, event.name, extra)) return state;
    return base(event.name, state.facing, "scripted", false, null);
  }
  const clips = sleepClips(ctx);
  if (event.type === "sleep") return enterSleep(state.facing, clips);
  if (event.type === "wake") return state.phase === "sleep" ? wakeSleep(state.facing, clips) : state;
  if (event.type === "click") {
    if (state.phase === "drag" || state.phase === "throw") return state;
    if (state.phase === "sleep") return wakeSleep(state.facing, clips);
    return base(pick(ctx.catalog.clicks, ctx.rng), state.facing, "reaction", false, null);
  }
  if (event.type === "drag-start") return base(ctx.catalog.drag[0], state.facing, "drag", true, null);
  if (event.type === "drag-end") {
    if (!event.thrown) return chainState(state.facing, state.action, 0, ctx);
    return base(ctx.catalog.drag[0], state.facing, "throw", true, null);
  }
  if (event.type === "throw-rest") {
    const next = chainState(state.facing, state.action, 0, ctx);
    return { ...next, squash: event.impactSpeed > SQ_SOFT_SPEED ? landingSquash(event.impactSpeed) : null };
  }
  if (event.type === "clip-ended") {
    if (state.phase === "drag" || state.phase === "throw") return state;
    if (state.phase === "sleep" && state.sleep === "loop") return state;
    if (state.phase === "sleep" && state.sleep === "enter") return loopSleep(state.facing, clips);
    if (state.phase === "sleep" && state.sleep === "wake") return chainState(state.facing, state.action, event.roll, ctx);
    let facing = state.facing;
    if (ctx.catalog.turn.includes(state.action)) facing = facing === "left" ? "right" : "left";
    return chainState(facing, state.action, event.roll, ctx);
  }
  return state;
}
function mirrorFor(facing) {
  return facing === "right";
}

// src/shared/display-size.ts
var OVERLAY_WIDTH = 462;
var OVERLAY_HEIGHT_EXACT = OVERLAY_WIDTH * 9 / 16;
var SIZE_STEPS = [
  { id: "small", label: "\u66F4\u5C0F", scale: 0.75 },
  { id: "overlay", label: "\u4E0E\u63D2\u4EF6\u5185\u4E00\u81F4", scale: 1 },
  { id: "large", label: "\u7A0D\u5927", scale: 1.25 }
];
function windowSize(scale2 = 1) {
  const width = Math.round(OVERLAY_WIDTH * scale2);
  const exactHeight = width * 9 / 16;
  return { width, height: Math.max(1, Math.round(exactHeight)), exactHeight };
}
function isSizeScale(scale2) {
  return SIZE_STEPS.some((step) => step.scale === scale2);
}

// src/shared/hit.ts
function probeLocalPoint(input) {
  const scaleX = input.boundsWidth > 0 ? input.contentWidth / input.boundsWidth : 1;
  const scaleY = input.boundsHeight > 0 ? input.contentHeight / input.boundsHeight : 1;
  return { x: (input.cursorX - input.boundsX) * scaleX, y: (input.cursorY - input.boundsY) * scaleY };
}
function characterBodyHit(input) {
  const stageHeight2 = input.windowHeight - input.band;
  if (stageHeight2 <= 0 || input.windowWidth <= 0) return false;
  const y = input.localY - input.band;
  if (input.localX < 0 || y < 0 || input.localX >= input.windowWidth || y >= stageHeight2) return false;
  return pointInHitBox(input.localX, y, input.windowWidth, stageHeight2);
}

// src/shared/overlay.ts
var OVERLAY_BAND = 132;
function overlayBand(scale2) {
  return Math.max(1, Math.round(OVERLAY_BAND * scale2));
}
function frameFor(stage2, scale2) {
  if (!isSizeScale(scale2)) return null;
  const size = windowSize(scale2);
  const band = overlayBand(scale2);
  return { x: stage2.x, y: stage2.y - band, width: size.width, height: size.height + band };
}
function stageOrigin(frame, scale2) {
  return { x: frame.x, y: frame.y + overlayBand(scale2) };
}
function formatBalanceAmount(account2) {
  if (!account2) return null;
  const total = account2.total.trim();
  if (!/^\d+(\.\d+)?$/.test(total)) return null;
  if (account2.currency === "CNY") return `\xA5${total}`;
  if (account2.currency === "USD") return `$${total}`;
  if (!/^[A-Z]{3}$/.test(account2.currency)) return null;
  return `${total} ${account2.currency}`;
}
function usageText(title, tokens, failed) {
  if (failed && title !== "\u672C\u8F6E\u7528\u91CF") return `\u672A\u67E5\u8BE2\u5230${title}`;
  if (tokens === null || !Number.isInteger(tokens) || tokens < 0) return null;
  return `${title}\u4E3A\uFF1A${tokens}`;
}
function bubbleViews(input) {
  const views = [];
  if (input.totalShown) {
    const text = usageText("\u603B\u7528\u91CF", input.total, input.totalFailed);
    if (text) views.push({ id: "total", text, kind: "usage" });
  }
  if (input.todayShown) {
    const text = usageText("\u4ECA\u65E5\u7528\u91CF", input.today, input.todayFailed);
    if (text) views.push({ id: "today", text, kind: "usage" });
  }
  if (input.roundShown) {
    const text = usageText("\u672C\u8F6E\u7528\u91CF", input.round, false);
    if (text) views.push({ id: "round", text, kind: "usage" });
  }
  if (input.balanceShown && input.balanceAmount) views.push({ id: "balance", text: input.balanceAmount, kind: "balance" });
  return views;
}

// src/shared/platform-usage.ts
var PLATFORM_ORIGIN = "https://platform.deepseek.com";
var PLATFORM_AMOUNT_PATH = "/api/v0/usage/by_api_key/amount";
var PLATFORM_SUMMARY_PATH = "/api/v0/users/get_user_summary";
var SHANGHAI_OFFSET_SEC = 8 * 60 * 60;
var USAGE_SHARD_SEC = 30 * 24 * 60 * 60;
var TOKEN_FIELDS = ["PROMPT_CACHE_HIT_TOKEN", "PROMPT_CACHE_MISS_TOKEN", "RESPONSE_TOKEN"];
function shanghaiUsageRange(now) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  const start2 = Math.floor(Date.UTC(year, month - 1, day) / 1e3) - SHANGHAI_OFFSET_SEC;
  return { start: start2, end: start2 + 24 * 60 * 60, tz: SHANGHAI_OFFSET_SEC };
}
function platformSummaryUrl() {
  return new URL(PLATFORM_SUMMARY_PATH, PLATFORM_ORIGIN).toString();
}
function usageShards(end, start2 = Math.floor(Date.UTC(2024, 6, 1) / 1e3) - SHANGHAI_OFFSET_SEC) {
  const shards = [];
  let cursor = start2;
  while (cursor < end) {
    const next = Math.min(end, cursor + USAGE_SHARD_SEC);
    shards.push({ start: cursor, end: next, tz: SHANGHAI_OFFSET_SEC });
    cursor = next;
  }
  return shards;
}
function platformAmountUrl(range) {
  const url = new URL(PLATFORM_AMOUNT_PATH, PLATFORM_ORIGIN);
  url.searchParams.set("start", String(range.start));
  url.searchParams.set("end", String(range.end));
  url.searchParams.set("tz", String(range.tz));
  return url.toString();
}
function isPlatformPageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "deepseek.com" || url.hostname.endsWith(".deepseek.com"));
  } catch {
    return false;
  }
}
function platformOutcome(body) {
  if (!body || typeof body !== "object") return "error";
  const code = body.code;
  if (code === 40002 || code === 40003) return "signed-out";
  if (code !== 0) return "error";
  const biz = body.data?.biz_code;
  if (biz !== void 0 && biz !== 0) return "error";
  return "ok";
}
function integerField(value) {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return null;
}
function sumPlatformAmount(body, start2, end) {
  if (platformOutcome(body) !== "ok") return null;
  const series = body.data?.biz_data?.series;
  if (!Array.isArray(series)) return null;
  let total = 0;
  for (const row of series) {
    if (!row || typeof row !== "object") return null;
    const buckets = row.buckets;
    if (!Array.isArray(buckets)) return null;
    for (const bucket of buckets) {
      if (!bucket || typeof bucket !== "object") return null;
      const time = bucket.time;
      if (typeof time !== "number") return null;
      if (time < start2 || time >= end) continue;
      const usage = bucket.usage;
      if (!usage || typeof usage !== "object") return null;
      const record = usage;
      let saw = false;
      for (const field of TOKEN_FIELDS) {
        if (record[field] === void 0) continue;
        const parsed = integerField(record[field]);
        if (parsed === null) return null;
        total += parsed;
        saw = true;
      }
      if (!saw) return null;
    }
  }
  return total;
}
function moneyCents(value) {
  if (typeof value === "number" && Number.isFinite(value)) return Math.round(value * 100);
  if (typeof value !== "string" || !/^\d+(\.\d+)?$/.test(value)) return null;
  const [whole, frac = ""] = value.split(".");
  const padded = `${frac}00`.slice(0, 2);
  return Number(whole) * 100 + Number(padded);
}
function centsToMoney(cents) {
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, "0");
  return `${whole}.${frac}`;
}
function platformBalance(body) {
  if (platformOutcome(body) !== "ok") return null;
  const data = body.data?.biz_data;
  if (!data) return null;
  const rows = [
    ...Array.isArray(data.normal_wallets) ? data.normal_wallets : [],
    ...Array.isArray(data.bonus_wallets) ? data.bonus_wallets : []
  ];
  let cents = 0;
  let saw = false;
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row;
    if (record.currency !== "CNY") continue;
    const part = moneyCents(record.balance);
    if (part === null) return null;
    cents += part;
    saw = true;
  }
  if (!saw) return null;
  return { currency: "CNY", total: centsToMoney(cents) };
}
function nextRound(previous, next) {
  if (next === null || !Number.isInteger(next) || next < 0) return null;
  if (previous !== null && (!Number.isInteger(previous) || previous < 0 || next < previous)) return null;
  return { round: previous === null ? 0 : next - previous, snapshot: next };
}
function platformProbeScript(url) {
  return `(() => {
    const target = ${JSON.stringify(url)};
    const readToken = () => {
      const keys = ["userToken", "token", "USER_TOKEN"];
      for (const key of keys) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (typeof parsed === "string" && parsed) return parsed;
          if (parsed && typeof parsed.value === "string" && parsed.value) return parsed.value;
          if (parsed && typeof parsed.token === "string" && parsed.token) return parsed.token;
        } catch {
          if (!raw.startsWith("{") && !raw.startsWith("[")) return raw;
        }
      }
      return "";
    };
    const strip = (value) => {
      if (!value || typeof value !== "object") return value;
      if (Array.isArray(value)) return value.map(strip);
      const out = {};
      for (const key of Object.keys(value)) {
        if (key === "api_key" || key === "sensitive_id" || key === "tracking_id" || key === "token") continue;
        out[key] = strip(value[key]);
      }
      return out;
    };
    const token = readToken();
    const headers = { Accept: "application/json", "x-client-platform": "web" };
    if (token) headers.Authorization = "Bearer " + token;
    return fetch(target, { headers, credentials: "include" }).then(async (response) => {
      let body = null;
      try { body = await response.json(); } catch { return { kind: "error" }; }
      const code = body && body.code;
      if (response.status === 401 || code === 40002 || code === 40003) return { kind: "signed-out" };
      return { kind: "body", body: strip(body) };
    }).catch(() => ({ kind: "error" }));
  })()`;
}

// src/shared/release-notes.ts
var RELEASE_NOTES = `\u9CB8\u9C7C\u6B63\u592A 0.1.6

1. \u53BB\u6389\u300C\u52A8\u4F5C\u300D\u83DC\u5355\u3002
2. \u767B\u5F55\u91CC\u4E00\u5F00\u59CB\u662F\u300C\u67E5\u770B\u603B\u7528\u91CF\u300D\u300C\u67E5\u770B\u4ECA\u65E5\u7528\u91CF\u300D\u300C\u67E5\u770B\u672C\u8F6E\u7528\u91CF\u300D\uFF0C\u300C\u67E5\u770B\u4F59\u989D\u663E\u793A\uFF1A\u5173\u300D\u3002\u6253\u5F00\u6216\u5173\u95ED\u540E\uFF0C\u83DC\u5355\u4F1A\u8DDF\u7740\u72B6\u6001\u5207\u6362\u3002
3. \u70B9\u300C\u9000\u51FA\u300D\u65F6\u4F1A\u81EA\u52A8\u9000\u51FA\u767B\u5F55\uFF0C\u5E76\u5173\u6389\u603B\u7528\u91CF\u3001\u4ECA\u65E5\u7528\u91CF\u3001\u672C\u8F6E\u7528\u91CF\u548C\u4F59\u989D\u663E\u793A\u3002\u4E0B\u6B21\u6253\u5F00\u65F6\u8FD9\u4E9B\u90FD\u4E0D\u518D\u663E\u793A\u3002

\u5F00\u53D1\u8005\uFF1AL`;

// src/shared/tasks.ts
function shanghaiClock(now, withSeconds = false) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : void 0,
    hourCycle: "h23"
  }).formatToParts(now);
  const pick2 = (type) => parts.find((part) => part.type === type)?.value ?? "00";
  return withSeconds ? `${pick2("hour")}:${pick2("minute")}:${pick2("second")}` : `${pick2("hour")}:${pick2("minute")}`;
}
function formatElapsed(ms, now = Date.now()) {
  const total = Math.max(0, Math.floor((now - ms) / 1e3));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total % 3600 / 60);
  const seconds = total % 60;
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
function taskBannerText(task, now = Date.now()) {
  if (task.startedAt === null) return null;
  return `${task.name}ing\uFF1A${formatElapsed(task.startedAt, now)}`;
}
function nextTaskSide(side) {
  return side === "right" ? "left" : "right";
}

// src/shared/policy.ts
function allowsRequest(url) {
  return url.startsWith("bluefin:") || url.startsWith("file:") || url.startsWith("devtools:");
}
var SCALES = /* @__PURE__ */ new Set([0.75, 1, 1.25]);
function sanitizeState(input) {
  if (!input || typeof input !== "object") return {};
  const record = input;
  const saved = {};
  if (typeof record.x === "number" && Number.isFinite(record.x)) saved.x = record.x;
  if (typeof record.y === "number" && Number.isFinite(record.y)) saved.y = record.y;
  if (typeof record.scale === "number" && SCALES.has(record.scale)) saved.scale = record.scale;
  if (typeof record.paused === "boolean") saved.paused = record.paused;
  if (typeof record.overlay === "boolean") saved.overlay = record.overlay;
  if (typeof record.usageOverlay === "boolean") saved.usageOverlay = record.usageOverlay;
  if (typeof record.totalShown === "boolean") saved.totalShown = record.totalShown;
  if (typeof record.todayShown === "boolean") saved.todayShown = record.todayShown;
  if (typeof record.roundShown === "boolean") saved.roundShown = record.roundShown;
  if (record.taskSide === "left" || record.taskSide === "right") saved.taskSide = record.taskSide;
  if (typeof record.taskBanners === "boolean") saved.taskBanners = record.taskBanners;
  return saved;
}
function claimInstance(gotLock2) {
  return gotLock2 ? "primary" : "secondary";
}

// src/shared/pack.ts
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

// src/shared/jsonc.ts
function stripJsonc(input) {
  let out = "";
  let i = 0;
  let quote = null;
  let escaped = false;
  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1];
    if (quote) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < input.length && input[i] !== "\n") i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < input.length && !(input[i] === "*" && input[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}
function parseJsonc(input) {
  return JSON.parse(stripJsonc(input));
}

// src/shared/pack.ts
function candidatePackRoots(input) {
  const ordered = [
    input.argvPack,
    input.envPack,
    path.join(input.userData, "\u5F62\u8C61\u5305"),
    path.join(input.resourcesPath, "\u5F62\u8C61\u5305"),
    path.join(input.cwd, "\u5F62\u8C61\u5305"),
    path.join(input.cwd, "pack")
  ];
  const seen = /* @__PURE__ */ new Set();
  const roots = [];
  for (const entry of ordered) {
    if (!entry) continue;
    const resolved = path.resolve(entry);
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    roots.push(resolved);
  }
  return roots;
}
function walk(dir, out) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry);
    let info;
    try {
      info = statSync(full);
    } catch {
      continue;
    }
    if (info.isDirectory()) walk(full, out);
    else out.push(full);
  }
}
function findWebmFiles(root) {
  const files = /* @__PURE__ */ new Map();
  const found = [];
  walk(root, found);
  const preferred = found.filter((file) => file.includes(`${path.sep}assets${path.sep}webm${path.sep}`));
  const pool = preferred.length > 0 ? preferred : found;
  for (const file of pool) {
    if (!file.toLowerCase().endsWith(".webm")) continue;
    const name = path.basename(file, path.extname(file));
    if (!files.has(name)) files.set(name, file);
  }
  return files;
}
function findFirst(root, names) {
  const found = [];
  walk(root, found);
  for (const wanted of names) {
    const hit = found.find((file) => path.basename(file) === wanted);
    if (hit) return hit;
  }
  return null;
}
function resolvePack(roots) {
  for (const root of roots) {
    const files = findWebmFiles(root);
    if (files.size === 0) continue;
    return {
      root,
      files,
      configPath: findFirst(root, ["config.jsonc", "config.json"]),
      licensePath: findFirst(root, ["LICENSE", "LICENSE.txt", "license.txt"]),
      logoPath: findFirst(root, ["logo.png"])
    };
  }
  return null;
}
function asStringList(value, label) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => typeof item !== "string" || item.length === 0)) {
    throw new Error(`${label} \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\u6570\u7EC4`);
  }
  return value;
}
function catalogFromConfig(raw, fallback = UPSTREAM) {
  const parsed = parseJsonc(raw);
  const animations = parsed.animations;
  if (!animations || typeof animations !== "object") return fallback;
  const source = animations;
  const movesRaw = source.moves;
  const defaults = movesRaw?.default ?? {};
  const moves = (movesRaw?.actions ?? []).map((item) => {
    const params = { ...defaults, ...item.params ?? {} };
    return {
      name: String(item.name),
      minDist: Number(params.minDist),
      maxDist: Number(params.maxDist),
      margin: Number(params.margin),
      leadSec: Number(params.leadSec),
      tailSec: Number(params.tailSec)
    };
  });
  const categories = source.categories?.map((category) => ({
    id: String(category.id),
    weight: Number(category.weight),
    noMirror: category.noMirror === true,
    actions: asStringList(category.actions, `\u5206\u7C7B ${String(category.id)}`)
  }));
  const eventsRaw = source.events ?? {};
  const weights = parsed.animationWeights ?? fallback.weights;
  const physics2 = { ...fallback.physics, ...parsed.physics ?? {} };
  return {
    ...fallback,
    weights,
    physics: physics2,
    idle: asStringList(source.idle, "idle"),
    turn: asStringList(source.turn, "turn"),
    drag: asStringList(source.drag, "drag"),
    clicks: asStringList(source.clicks, "clicks"),
    moves,
    categories: categories ?? fallback.categories,
    events: {
      balance: asStringList(eventsRaw.balance, "balance"),
      whisper: asStringList(eventsRaw.whisper, "whisper"),
      workStatus: asStringList(eventsRaw.workStatus, "workStatus")
    }
  };
}
function missingRoleFiles(catalog2, files) {
  return allRoleNames(catalog2).filter((name) => !files.has(name));
}
function packReadiness(catalog2, files) {
  const baseline = expectedAnimationNames(UPSTREAM);
  const missing = baseline.filter((name) => !files.has(name));
  const blockers = [...catalog2.idle, ...catalog2.turn, ...catalog2.drag, ...catalog2.moves.map((move) => move.name)].filter(
    (name) => !files.has(name)
  );
  return {
    runnable: catalog2.idle.every((name) => files.has(name)),
    present: files.size,
    expected: baseline.length,
    missing,
    blockers
  };
}

// src/shared/registry.ts
var ACTION_ROLES = [
  "idle",
  "turn",
  "drag",
  "click",
  "move",
  "action",
  "balance",
  "whisper",
  "work",
  "sleep-enter",
  "sleep-loop",
  "sleep-wake",
  "extra"
];
var MOVE_DEFAULT = { minDist: 60, maxDist: 240, margin: 20, leadSec: 2, tailSec: 2 };
function defaultSleep() {
  return { enter: SLEEP_ENTER, loop: SLEEP_LOOP, wake: SLEEP_WAKE };
}
function createRegistry(baseline = UPSTREAM) {
  return { catalog: baseline, sleep: defaultSleep(), extras: [] };
}
function parseActionExtension(value) {
  const errors = [];
  const record = value && typeof value === "object" ? value : null;
  const raw = record && Array.isArray(record.actions) ? record.actions : null;
  if (!raw) return { actions: [], errors: ["actions.json \u9700\u8981\u4E00\u4E2A actions \u6570\u7EC4"] };
  const actions = [];
  for (const item of raw) {
    const parsed = parseOne(item);
    if (typeof parsed === "string") errors.push(parsed);
    else actions.push(parsed);
  }
  return { actions, errors };
}
function parseOne(value) {
  if (!value || typeof value !== "object") return "\u52A8\u4F5C\u6761\u76EE\u5FC5\u987B\u662F\u5BF9\u8C61";
  const item = value;
  const name = cleanName(item.name);
  if (!name) return "\u52A8\u4F5C\u540D\u5B57\u65E0\u6548\u3002\u4F7F\u7528\u6587\u4EF6\u540D\uFF0C\u4E0D\u8981\u5E26\u8DEF\u5F84\u3002";
  if (typeof item.role !== "string" || !ACTION_ROLES.includes(item.role)) {
    return `${name} \u7684 role \u65E0\u6548`;
  }
  const role = item.role;
  if (role === "action" && (typeof item.category !== "string" || !item.category.trim())) {
    return `${name} \u662F action\uFF0C\u9700\u8981 category`;
  }
  return {
    name,
    role,
    category: typeof item.category === "string" ? item.category.trim() : void 0,
    categoryWeight: numberOrUndefined(item.categoryWeight),
    noMirror: item.noMirror === true,
    minDist: numberOrUndefined(item.minDist),
    maxDist: numberOrUndefined(item.maxDist),
    margin: numberOrUndefined(item.margin),
    leadSec: numberOrUndefined(item.leadSec),
    tailSec: numberOrUndefined(item.tailSec)
  };
}
function numberOrUndefined(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function cleanName(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/\.webm$/i, "");
  if (!trimmed || trimmed.includes("/") || trimmed.includes("\\") || trimmed.includes("..")) return null;
  return trimmed;
}
function registerAction(registry, action) {
  const name = cleanName(action.name);
  if (!name) return registry;
  const removed = removeName(registry.catalog, name);
  const sleep = { ...registry.sleep };
  if (sleep.enter === name) sleep.enter = defaultSleep().enter;
  if (sleep.loop === name) sleep.loop = defaultSleep().loop;
  if (sleep.wake === name) sleep.wake = defaultSleep().wake;
  const next = place(removed, sleep, { ...action, name });
  const extras = registry.extras.filter((extra) => extra !== name);
  if (action.role === "extra" && !extras.includes(name)) extras.push(name);
  return { catalog: next.catalog, sleep: next.sleep, extras: extras.sort() };
}
function loadRegistry(input) {
  let registry = createRegistry(input.baseline ?? UPSTREAM);
  if (input.sleep) registry = { ...registry, sleep: input.sleep };
  for (const action of input.extension?.actions ?? []) registry = registerAction(registry, action);
  const known = /* @__PURE__ */ new Set([...allRoleNames(registry.catalog), registry.sleep.enter, registry.sleep.loop, registry.sleep.wake]);
  const extras = new Set(registry.extras);
  for (const file of input.files ?? []) {
    const name = cleanName(file);
    if (name && !known.has(name)) extras.add(name);
  }
  return { ...registry, extras: [...extras].sort() };
}
function place(catalog2, sleep, action) {
  const name = action.name;
  if (action.role === "idle") return { catalog: { ...catalog2, idle: append(catalog2.idle, name) }, sleep };
  if (action.role === "turn") return { catalog: { ...catalog2, turn: append(catalog2.turn, name) }, sleep };
  if (action.role === "drag") return { catalog: { ...catalog2, drag: append(catalog2.drag, name) }, sleep };
  if (action.role === "click") return { catalog: { ...catalog2, clicks: append(catalog2.clicks, name) }, sleep };
  if (action.role === "move") return { catalog: { ...catalog2, moves: appendMove(catalog2.moves, action) }, sleep };
  if (action.role === "action") return { catalog: { ...catalog2, categories: appendCategory(catalog2.categories, action) }, sleep };
  if (action.role === "balance" || action.role === "whisper" || action.role === "work") {
    const key = action.role === "work" ? "workStatus" : action.role;
    return {
      catalog: { ...catalog2, events: { ...catalog2.events, [key]: append(catalog2.events[key], name) } },
      sleep
    };
  }
  if (action.role === "sleep-enter") return { catalog: catalog2, sleep: { ...sleep, enter: name } };
  if (action.role === "sleep-loop") return { catalog: catalog2, sleep: { ...sleep, loop: name } };
  if (action.role === "sleep-wake") return { catalog: catalog2, sleep: { ...sleep, wake: name } };
  return { catalog: catalog2, sleep };
}
function append(pool, name) {
  return pool.includes(name) ? pool : [...pool, name];
}
function appendMove(moves, action) {
  const base2 = moves[0] ?? MOVE_DEFAULT;
  const spec = {
    name: action.name,
    minDist: action.minDist ?? base2.minDist,
    maxDist: action.maxDist ?? base2.maxDist,
    margin: action.margin ?? base2.margin,
    leadSec: action.leadSec ?? base2.leadSec,
    tailSec: action.tailSec ?? base2.tailSec
  };
  return [...moves.filter((move) => move.name !== action.name), spec];
}
function appendCategory(categories, action) {
  const id = action.category ?? "\u672A\u5206\u7C7B";
  const existing = categories.find((category) => category.id === id);
  if (!existing) {
    return [...categories, { id, weight: action.categoryWeight ?? 1, noMirror: action.noMirror, actions: [action.name] }];
  }
  return categories.map(
    (category) => category.id === id ? { ...category, noMirror: action.noMirror || category.noMirror, actions: append(category.actions, action.name) } : category
  );
}
function removeName(catalog2, name) {
  return {
    ...catalog2,
    idle: catalog2.idle.filter((item) => item !== name),
    turn: catalog2.turn.filter((item) => item !== name),
    drag: catalog2.drag.filter((item) => item !== name),
    clicks: catalog2.clicks.filter((item) => item !== name),
    moves: catalog2.moves.filter((item) => item.name !== name),
    categories: catalog2.categories.map((category) => ({ ...category, actions: category.actions.filter((item) => item !== name) })).filter((category) => category.actions.length > 0),
    events: {
      balance: catalog2.events.balance.filter((item) => item !== name),
      whisper: catalog2.events.whisper.filter((item) => item !== name),
      workStatus: catalog2.events.workStatus.filter((item) => item !== name)
    }
  };
}

// src/shared/product.ts
var PRODUCT_NAME = "\u9CB8\u9C7C\u6B63\u592A";

// src/shared/urls.ts
function clipUrl(name) {
  return `bluefin://clip/${encodeURIComponent(name)}`;
}
function clipNameFromUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "bluefin:" || url.hostname !== "clip") return null;
  const encoded = url.pathname.replace(/^\//, "");
  if (!encoded) return null;
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

// src/shared/update.ts
function compareVersions(left, right) {
  const parse = (version) => (version.match(/\d+/g) ?? []).slice(0, 3).map((part) => Number(part));
  const a = parse(left);
  const b = parse(right);
  const length = Math.max(a.length, b.length, 3);
  for (let index = 0; index < length; index += 1) {
    const av = a[index] ?? 0;
    const bv = b[index] ?? 0;
    if (av !== bv) return av < bv ? -1 : 1;
  }
  return 0;
}
function decideUpdate(current, manifest) {
  if (!manifest || typeof manifest.version !== "string" || !manifest.version.trim()) return "missing";
  return compareVersions(current, manifest.version) < 0 ? "available" : "current";
}
function safeLeafName(name) {
  if (!name || name !== name.trim()) return null;
  if (name.includes("/") || name.includes("\\") || name.includes("..")) return null;
  return name;
}

// src/main/menu-template.ts
function menuItemKind(item) {
  if (item.submenu && item.submenu.length > 0) return "submenu";
  if (item.type === "checkbox") return "checkbox";
  if (item.type === "separator") return "separator";
  return "normal";
}
function loginMenu(input) {
  const refreshEnabled = input.totalShown || input.todayShown || input.roundShown || input.balanceShown;
  return {
    label: "\u767B\u5F55",
    submenu: [
      { id: "platform-login", label: "\u767B\u5F55" },
      { id: "usage-total", label: input.totalShown ? "\u5173\u95ED\u603B\u7528\u91CF" : "\u67E5\u770B\u603B\u7528\u91CF" },
      { id: "usage-today", label: input.todayShown ? "\u5173\u95ED\u4ECA\u65E5\u7528\u91CF" : "\u67E5\u770B\u4ECA\u65E5\u7528\u91CF" },
      { id: "usage-round", label: input.roundShown ? "\u5173\u95ED\u672C\u8F6E\u7528\u91CF" : "\u67E5\u770B\u672C\u8F6E\u7528\u91CF" },
      { id: "overlay-toggle", label: input.balanceShown ? "\u67E5\u770B\u4F59\u989D\u663E\u793A\uFF1A\u5F00" : "\u67E5\u770B\u4F59\u989D\u663E\u793A\uFF1A\u5173" },
      { id: "refresh-data", label: "\u5237\u65B0\u6570\u636E", enabled: refreshEnabled }
    ]
  };
}
function petMenuTemplate(input) {
  return [
    loginMenu(input.login),
    {
      label: "\u5C3A\u5BF8",
      submenu: SIZE_STEPS.map((step) => ({
        id: `size:${step.scale}`,
        label: input.scale === step.scale ? `\u2713 ${step.label}` : step.label
      }))
    },
    { id: input.paused ? "resume" : "pause", label: input.paused ? "\u7EE7\u7EED" : "\u6682\u505C" },
    { id: "reset", label: "\u56DE\u5230\u539F\u4F4D" },
    { id: input.sleeping ? "wake" : "sleep", label: input.sleeping ? "\u8D77\u6765" : "\u7761\u89C9" },
    { id: "quit", label: "\u9000\u51FA" },
    { id: "check-update", label: "\u68C0\u67E5\u66F4\u65B0\u60C5\u51B5" }
  ];
}
function minimalMenu(input) {
  return [loginMenu(input), { id: "open-pack", label: "\u6253\u5F00\u5F62\u8C61\u5305\u6587\u4EF6\u5939" }, { id: "check-update", label: "\u68C0\u67E5\u66F4\u65B0\u60C5\u51B5" }, { id: "quit", label: "\u9000\u51FA" }];
}

// src/main/account-link.ts
import { BrowserWindow, ipcMain, safeStorage } from "electron";
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path2 from "node:path";

// src/main/window-focus.ts
var PET_ALWAYS_ON_TOP_LEVEL = "floating";
var SETTINGS_ALWAYS_ON_TOP_LEVEL = "pop-up-menu";
function petWindowFocusable(platform2, settingsOpen2) {
  if (settingsOpen2) return false;
  return platform2 !== "darwin";
}

// src/shared/account-status.ts
var OFFICIAL_BALANCE_URL = "https://api.deepseek.com/user/balance";
var MODEST_REFRESH_MS = 10 * 60 * 1e3;
var SHANGHAI = "Asia/Shanghai";
var TODAY_USAGE_BLOCKER = "DeepSeek Harness 0.1.7 \u6CA1\u6709\u7ED9\u72EC\u7ACB\u8FDB\u7A0B\u516C\u5F00\u3001\u53EF\u8BA4\u8BC1\u7684\u53EA\u8BFB\u63A5\u53E3\uFF0C\u6309 Asia/Shanghai \u65E5\u5386\u65E5\u6C47\u603B input\u3001output \u548C cache token\u3002\u4F1A\u8BDD\u6295\u5F71\u7F13\u5B58\u3001\u542F\u52A8\u53E3\u4EE4\u3001Cookie \u548C\u63D2\u4EF6\u79C1\u6709\u8DEF\u7531\u90FD\u4E0D\u662F\u8FD9\u4E2A\u63A5\u53E3\u3002\u9CB8\u9C7C\u6B63\u592A\u4E0D\u8BFB\u53D6\u5B83\u4EEC\uFF0C\u4E5F\u4E0D\u4E3A\u4E86\u7EDF\u8BA1\u53BB\u8C03\u7528\u6A21\u578B\u3002DSH \u8FDB\u7A0B\u53EF\u4EE5\u5F00\u7740\uFF0C\u4F46\u90A3\u4E0D\u4F1A\u81EA\u52A8\u628A\u7528\u91CF\u4EA4\u51FA\u6765\u3002";
function planAccountSave(payload) {
  const enabled = payload?.enabled === true;
  const raw = typeof payload?.key === "string" ? payload.key.trim() : "";
  return { enabled, keyToStore: raw.length > 0 ? raw : null };
}
function isOfficialBalanceUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.origin === "https://api.deepseek.com" && parsed.pathname === "/user/balance" && parsed.search === "" && parsed.username === "" && parsed.password === "";
  } catch {
    return false;
  }
}
function shanghaiDate(now) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SHANGHAI,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);
}
function unavailableToday(now) {
  return {
    kind: "today-tokens",
    coverage: "unavailable",
    day: shanghaiDate(now),
    timeZone: SHANGHAI,
    buckets: {},
    sessionCount: null,
    label: "\u4E0D\u53EF\u7528\u3002\u4E0D\u662F 0\uFF0C\u4E5F\u4E0D\u662F\u5168\u5929\u5408\u8BA1\u3002",
    source: null,
    fetchedAt: null,
    blocker: TODAY_USAGE_BLOCKER
  };
}
function parseBalanceBody(value, fetchedAt) {
  if (!value || typeof value !== "object") return { ok: false, reason: "\u4F59\u989D\u54CD\u5E94\u4E0D\u662F\u5BF9\u8C61" };
  const record = value;
  if (!Array.isArray(record.balance_infos)) return { ok: false, reason: "\u4F59\u989D\u54CD\u5E94\u7F3A\u5C11 balance_infos" };
  const accounts = [];
  for (const item of record.balance_infos) {
    if (!item || typeof item !== "object") return { ok: false, reason: "balance_infos \u6709\u65E0\u6548\u6761\u76EE" };
    const row = item;
    for (const key of ["currency", "total_balance", "granted_balance", "topped_up_balance"]) {
      if (typeof row[key] !== "string" || row[key].trim() === "") return { ok: false, reason: `\u4F59\u989D\u6761\u76EE\u7F3A\u5C11 ${key}` };
    }
    accounts.push({
      currency: row.currency,
      total: row.total_balance,
      granted: row.granted_balance,
      toppedUp: row.topped_up_balance,
      scope: "DeepSeek API \u5BC6\u94A5\u8D26\u6237\uFF0C\u4E0D\u533A\u5206\u6A21\u578B"
    });
  }
  return {
    ok: true,
    snapshot: {
      kind: "provider-balance",
      source: OFFICIAL_BALANCE_URL,
      fetchedAt,
      isAvailable: typeof record.is_available === "boolean" ? record.is_available : null,
      accounts,
      note: "\u8FD9\u662F\u4F9B\u5E94\u5546\u8D26\u6237\u4F59\u989D\uFF0C\u4E0D\u662F DeepSeek Harness \u7684\u4F1A\u8BDD\u6216\u9879\u76EE\u7EDF\u8BA1\u3002"
    }
  };
}
function publicAccountStatus(input) {
  const today = unavailableToday(input.now);
  if (!input.enabled) {
    return {
      petIndependent: true,
      animationsNeedDsh: false,
      balanceNeedsDshProcess: false,
      enabled: false,
      hasKey: input.hasKey,
      phase: "disconnected",
      message: input.hasKey ? "\u5DF2\u505C\u6B62\u8BFB\u53D6\u4F59\u989D\u3002\u5BC6\u94A5\u8FD8\u5728\u672C\u673A\uFF0C\u53EA\u6709\u300C\u65AD\u5F00\u300D\u4F1A\u5220\u9664\u5B83\u3002" : "\u4F59\u989D\u8FDE\u63A5\u5DF2\u65AD\u5F00\u3002\u684C\u9762\u5BA0\u7269\u548C\u52A8\u4F5C\u7167\u5E38\u8FD0\u884C\uFF0C\u4E0D\u9700\u8981\u6253\u5F00 DeepSeek Harness\u3002",
      balance: null,
      today
    };
  }
  if (!input.hasKey) {
    return {
      petIndependent: true,
      animationsNeedDsh: false,
      balanceNeedsDshProcess: false,
      enabled: true,
      hasKey: false,
      phase: "unconfigured",
      message: "\u8FD8\u6CA1\u6709\u672C\u673A\u4FDD\u5B58\u7684 API Key\u3002\u9CB8\u9C7C\u6B63\u592A\u4E0D\u4F1A\u8BFB\u53D6 ~/.dsh \u6216\u73B0\u6709\u7684\u5BC6\u94A5\u6587\u4EF6\u3002",
      balance: null,
      today
    };
  }
  return {
    petIndependent: true,
    animationsNeedDsh: false,
    balanceNeedsDshProcess: false,
    enabled: true,
    hasKey: true,
    phase: input.phase,
    message: input.message,
    balance: input.phase === "denied" ? null : input.balance,
    today
  };
}
function redactSecret(text, secret) {
  if (!secret) return text;
  return text.split(secret).join("[redacted]");
}

// src/main/account-link.ts
function installAccountLink(dirname2, userData, hooks) {
  const settingsPath = path2.join(userData, "balance-link.json");
  const keyPath = path2.join(userData, "balance-key.bin");
  let settings = readSettings(settingsPath);
  const keyExists = () => existsSync(keyPath);
  let phase = settings.enabled ? "unconfigured" : "disconnected";
  let message = "";
  let balance = null;
  let timer = null;
  let panel = null;
  const publish = () => {
    const status = current();
    panel?.webContents.send("account-status", status);
    hooks?.onStatus?.(status);
  };
  const current = () => publicAccountStatus({
    enabled: settings.enabled,
    hasKey: keyExists(),
    phase: settings.enabled && keyExists() ? phase : settings.enabled ? "unconfigured" : "disconnected",
    message,
    balance,
    now: /* @__PURE__ */ new Date()
  });
  const raise = () => {
    if (!panel || panel.isDestroyed()) return;
    hooks?.onVisibility?.(true);
    panel.setAlwaysOnTop(true, SETTINGS_ALWAYS_ON_TOP_LEVEL);
    panel.show();
    panel.moveTop();
    panel.focus();
    panel.webContents.focus();
    void panel.webContents.executeJavaScript("document.querySelector('#key')?.focus()").catch(() => void 0);
  };
  const open = () => {
    if (panel && !panel.isDestroyed()) {
      raise();
      publish();
      return;
    }
    panel = new BrowserWindow({
      width: 440,
      height: 640,
      show: false,
      title: `${PRODUCT_NAME} \xB7 \u4F59\u989D\u4E0E\u4ECA\u65E5\u7528\u91CF`,
      resizable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      focusable: true,
      webPreferences: {
        preload: path2.join(dirname2, "preload.cjs"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    });
    panel.setAlwaysOnTop(true, SETTINGS_ALWAYS_ON_TOP_LEVEL);
    panel.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    panel.setMenuBarVisibility(false);
    panel.on("closed", () => {
      panel = null;
      hooks?.onVisibility?.(false);
    });
    panel.once("ready-to-show", raise);
    panel.webContents.on("did-finish-load", publish);
    void panel.loadFile(path2.join(dirname2, "stats.html"));
  };
  const refresh = async () => {
    const key = readKey(keyPath);
    if (!keyExists() || !key) {
      phase = settings.enabled ? "unconfigured" : "disconnected";
      message = settings.enabled ? "\u8FD8\u6CA1\u6709\u672C\u673A\u4FDD\u5B58\u7684 API Key\u3002" : "";
      publish();
      return;
    }
    if (!settings.enabled) {
      settings = { enabled: true };
      writeFileSync(settingsPath, JSON.stringify(settings));
      arm();
    }
    if (!isOfficialBalanceUrl(OFFICIAL_BALANCE_URL)) {
      phase = "error";
      message = "\u4F59\u989D\u5730\u5740\u4E0D\u662F\u5B98\u65B9\u63A5\u53E3\uFF0C\u5DF2\u62D2\u7EDD\u53D1\u9001\u5BC6\u94A5\u3002";
      publish();
      return;
    }
    phase = "refreshing";
    message = "\u6B63\u5728\u8BFB\u53D6\u4F9B\u5E94\u5546\u8D26\u6237\u4F59\u989D\u3002\u8FD9\u4E00\u6B65\u4E0D\u8C03\u7528\u6A21\u578B\u3002";
    publish();
    try {
      const response = await fetch(OFFICIAL_BALANCE_URL, {
        method: "GET",
        redirect: "error",
        headers: { Authorization: `Bearer ${key}`, Accept: "application/json" }
      });
      if (response.status === 401 || response.status === 403) {
        phase = "denied";
        balance = null;
        message = `\u5B98\u65B9\u4F59\u989D\u63A5\u53E3\u62D2\u7EDD\u4E86\u8FD9\u628A\u5BC6\u94A5\uFF08HTTP ${response.status}\uFF09\u3002\u6CA1\u6709\u53EF\u663E\u793A\u7684\u4F59\u989D\u3002`;
        publish();
        return;
      }
      if (!response.ok) {
        phase = balance ? "stale" : "error";
        message = `\u4F59\u989D\u63A5\u53E3\u8FD4\u56DE HTTP ${response.status}\u3002${balance ? "\u4E0B\u9762\u4ECD\u662F\u4E0A\u4E00\u6B21\u8BFB\u5230\u7684\u6570\u5B57\uFF0C\u5E76\u6807\u51FA\u8BFB\u53D6\u65F6\u95F4\u3002" : "\u6CA1\u6709\u4E0A\u4E00\u6B21\u7684\u6570\u5B57\u3002"}`;
        publish();
        return;
      }
      const parsed = parseBalanceBody(await response.json(), (/* @__PURE__ */ new Date()).toISOString());
      if (!parsed.ok) {
        phase = balance ? "stale" : "error";
        message = parsed.reason;
        publish();
        return;
      }
      balance = parsed.snapshot;
      phase = "ready";
      message = "\u4F59\u989D\u6765\u81EA DeepSeek API \u8D26\u6237\u3002\u4ECA\u65E5\u7528\u91CF\u4ECD\u7136\u4E0D\u53EF\u7528\u3002";
      publish();
    } catch (error) {
      phase = balance ? "stale" : "error";
      message = redactSecret(error instanceof Error ? error.message : "\u4F59\u989D\u8BF7\u6C42\u5931\u8D25", key);
      publish();
    }
  };
  const arm = () => {
    if (timer) clearInterval(timer);
    timer = null;
    if (settings.enabled && keyExists()) timer = setInterval(() => void refresh(), MODEST_REFRESH_MS);
  };
  const disconnect = () => {
    settings = { enabled: false };
    writeFileSync(settingsPath, JSON.stringify(settings));
    rmSync(keyPath, { force: true });
    balance = null;
    phase = "disconnected";
    message = "";
    arm();
    publish();
  };
  ipcMain.on("account-open", () => open());
  ipcMain.on("account-refresh", () => void refresh());
  ipcMain.on("account-disconnect", () => disconnect());
  ipcMain.on("account-save", (_event, payload) => {
    const plan = planAccountSave(payload);
    settings = { enabled: plan.enabled };
    writeFileSync(settingsPath, JSON.stringify(settings));
    arm();
    if (plan.keyToStore) {
      const stored = storeKey(keyPath, plan.keyToStore);
      if (!stored.ok) {
        phase = "error";
        message = stored.reason;
        publish();
        return;
      }
    }
    if (!plan.enabled) {
      phase = "disconnected";
      balance = null;
      message = "";
      publish();
      return;
    }
    void refresh();
  });
  return { open, focus: raise, refresh, disconnect, status: current };
}
function readSettings(file) {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return { enabled: parsed.enabled === true };
  } catch {
    return { enabled: false };
  }
}
function storeKey(file, key) {
  if (!safeStorage.isEncryptionAvailable()) {
    return { ok: false, reason: `\u8FD9\u53F0\u7CFB\u7EDF\u4E0D\u80FD\u5B89\u5168\u4FDD\u5B58\u5BC6\u94A5\uFF0C${PRODUCT_NAME}\u6CA1\u6709\u628A\u5BC6\u94A5\u5199\u5230\u78C1\u76D8\u3002` };
  }
  writeFileSync(file, safeStorage.encryptString(key));
  try {
    chmodSync(file, 384);
  } catch {
  }
  return { ok: true };
}
function readKey(file) {
  if (!existsSync(file) || !safeStorage.isEncryptionAvailable()) return null;
  try {
    return safeStorage.decryptString(readFileSync(file));
  } catch {
    return null;
  }
}

// src/main/platform-session.ts
import { BrowserWindow as BrowserWindow2, session } from "electron";
var PARTITION = "persist:bluefin-platform";
function installPlatformSession(hooks) {
  let login = null;
  let busy2 = false;
  let state = {
    signedIn: false,
    expired: false,
    tokens: null,
    message: "\u5C1A\u672A\u767B\u5F55\u5F00\u653E\u5E73\u53F0\u3002\u672A\u767B\u5F55\u65F6\u4E0D\u663E\u793A\u7528\u91CF\u3002"
  };
  const publish = (next) => {
    state = next;
    hooks?.onChange?.(state);
    for (const window of BrowserWindow2.getAllWindows()) {
      if (!window.isDestroyed()) window.webContents.send("platform-status", state);
    }
  };
  const platformSession = () => {
    const stored = session.fromPartition(PARTITION);
    const agent = stored.getUserAgent().replace(/\sElectron\/\S+/, "");
    if (agent !== stored.getUserAgent()) stored.setUserAgent(agent);
    return stored;
  };
  const readOn = async (contents, url) => {
    const result = await contents.executeJavaScript(platformProbeScript(url), true);
    if (!result || result.kind === "error") return { kind: "error" };
    if (result.kind === "signed-out") return { kind: "signed-out" };
    const outcome = platformOutcome(result.body);
    if (outcome === "signed-out") return { kind: "signed-out" };
    if (outcome !== "ok") return { kind: "error" };
    return result;
  };
  const runProbe = async (contents) => {
    const range = shanghaiUsageRange(/* @__PURE__ */ new Date());
    const result = await readOn(contents, platformAmountUrl(range));
    if (result.kind !== "body") return { outcome: result.kind === "signed-out" ? "signed-out" : "error", tokens: null };
    return { outcome: "ok", tokens: sumPlatformAmount(result.body, range.start, range.end) };
  };
  const applyProbe = (probe) => {
    if (probe.outcome === "signed-out") {
      publish({
        signedIn: false,
        expired: state.signedIn || state.expired,
        tokens: null,
        message: state.signedIn || state.expired ? "\u767B\u5F55\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002\u7528\u91CF\u5DF2\u9690\u85CF\u3002" : "\u5C1A\u672A\u767B\u5F55\u5F00\u653E\u5E73\u53F0\u3002\u672A\u767B\u5F55\u65F6\u4E0D\u663E\u793A\u7528\u91CF\u3002"
      });
      return;
    }
    if (probe.outcome !== "ok" || probe.tokens === null) {
      if (!state.signedIn) {
        publish({ signedIn: false, expired: false, tokens: null, message: "\u5C1A\u672A\u767B\u5F55\u5F00\u653E\u5E73\u53F0\u3002\u672A\u767B\u5F55\u65F6\u4E0D\u663E\u793A\u7528\u91CF\u3002" });
        return;
      }
      publish({
        signedIn: true,
        expired: false,
        tokens: null,
        message: "\u6682\u65F6\u8BFB\u4E0D\u5230\u7528\u91CF\uFF0C\u5DF2\u9690\u85CF\u3002\u4E0D\u4F1A\u7528 0 \u4EE3\u66FF\u3002"
      });
      return;
    }
    publish({
      signedIn: true,
      expired: false,
      tokens: probe.tokens,
      message: "\u5DF2\u8BFB\u53D6\u5F00\u653E\u5E73\u53F0\u4ECA\u65E5\u7528\u91CF\uFF08Asia/Shanghai\uFF09\u3002"
    });
  };
  const refresh = async () => {
    if (busy2) return;
    busy2 = true;
    const page = login && !login.isDestroyed() ? login.webContents : null;
    let query = null;
    try {
      const contents = page ?? (query = hiddenWindow()).webContents;
      if (query) await query.loadURL(PLATFORM_ORIGIN);
      applyProbe(await runProbe(contents));
    } catch {
      applyProbe({ outcome: "error", tokens: null });
    } finally {
      busy2 = false;
      if (query && !query.isDestroyed()) query.destroy();
    }
  };
  const hiddenWindow = () => new BrowserWindow2({
    show: false,
    skipTaskbar: true,
    webPreferences: {
      session: platformSession(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  const openLogin = () => {
    if (login && !login.isDestroyed()) {
      login.show();
      login.focus();
      hooks?.onVisibility?.(true);
      return;
    }
    login = new BrowserWindow2({
      width: 980,
      height: 760,
      show: false,
      title: `${PRODUCT_NAME} \xB7 \u767B\u5F55\u5F00\u653E\u5E73\u53F0`,
      autoHideMenuBar: true,
      webPreferences: {
        session: platformSession(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });
    login.setAlwaysOnTop(true, SETTINGS_ALWAYS_ON_TOP_LEVEL);
    login.on("closed", () => {
      login = null;
      hooks?.onVisibility?.(false);
    });
    login.webContents.on("will-navigate", (event, url) => {
      if (!isPlatformPageUrl(url)) event.preventDefault();
    });
    login.webContents.setWindowOpenHandler(({ url }) => {
      if (!isPlatformPageUrl(url)) return { action: "deny" };
      return { action: "allow" };
    });
    login.webContents.on("did-finish-load", () => {
      void refresh();
    });
    login.once("ready-to-show", () => {
      hooks?.onVisibility?.(true);
      login?.show();
      login?.focus();
    });
    void login.loadURL(PLATFORM_ORIGIN);
  };
  const readMany = async (urls) => {
    if (urls.length === 0) return [];
    if (urls.some((url) => !isPlatformPageUrl(url))) return urls.map(() => ({ kind: "error" }));
    const page = login && !login.isDestroyed() ? login.webContents : null;
    let query = null;
    try {
      const contents = page ?? (query = hiddenWindow()).webContents;
      if (query) await query.loadURL(PLATFORM_ORIGIN);
      const results = [];
      for (const url of urls) results.push(await readOn(contents, url));
      return results;
    } catch {
      return urls.map(() => ({ kind: "error" }));
    } finally {
      if (query && !query.isDestroyed()) query.destroy();
    }
  };
  const read = async (url) => (await readMany([url]))[0] ?? { kind: "error" };
  const logout = async () => {
    if (login && !login.isDestroyed()) login.close();
    await platformSession().clearStorageData();
    await platformSession().clearCache();
    publish({
      signedIn: false,
      expired: false,
      tokens: null,
      message: "\u5DF2\u9000\u51FA\u5F00\u653E\u5E73\u53F0\u3002\u7528\u91CF\u5DF2\u9690\u85CF\uFF0CAPI Key \u8FD8\u5728\u3002"
    });
  };
  return {
    openLogin,
    focus: () => {
      if (login && !login.isDestroyed()) login.focus();
    },
    logout,
    refresh,
    read,
    readMany,
    status: () => state
  };
}

// src/main/platform.ts
function platformPolicy(platform2) {
  if (platform2 === "darwin") {
    return {
      id: "darwin",
      trayLocation: "menu-bar",
      skipTaskbar: false,
      pollHitTest: true,
      allWorkspaces: true,
      thickFrame: false
    };
  }
  if (platform2 === "win32") {
    return {
      id: "win32",
      trayLocation: "taskbar-notification-area",
      skipTaskbar: true,
      pollHitTest: true,
      allWorkspaces: false,
      thickFrame: false
    };
  }
  return {
    id: "linux",
    trayLocation: "status-indicator",
    skipTaskbar: false,
    pollHitTest: true,
    allWorkspaces: false,
    thickFrame: false
  };
}
function petWindowChrome(policy2, bounds) {
  return {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    resizable: false,
    movable: false,
    fullscreenable: false,
    skipTaskbar: policy2.skipTaskbar,
    thickFrame: policy2.thickFrame,
    backgroundColor: "#00000000",
    show: false,
    focusable: petWindowFocusable(policy2.id, false)
  };
}
function noticeWindowChrome(bounds) {
  return {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: false,
    frame: true,
    alwaysOnTop: false,
    hasShadow: true,
    resizable: false,
    skipTaskbar: false,
    backgroundColor: "#f4f1ea",
    show: false
  };
}

// src/main/main.ts
var dirname = path3.dirname(fileURLToPath(import.meta.url));
var policy = platformPolicy(process.platform);
var gotLock = app.requestSingleInstanceLock();
if (claimInstance(gotLock) === "secondary") {
  app.quit();
} else {
  protocol.registerSchemesAsPrivileged([
    { scheme: "bluefin", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }
  ]);
  app.whenReady().then(start).catch((error) => {
    console.error(error);
    app.quit();
  });
}
var win = null;
var tray = null;
var catalog = UPSTREAM;
var sleepClips2 = { enter: "\u7761\u89C9-\u5F00\u59CB", loop: "\u7761\u89C9-\u5FAA\u73AF", wake: "\u7761\u89C9-\u8D77\u6765" };
var account = null;
var platform = null;
var settingsOpen = false;
var loginOpen = false;
var trayMenu = null;
var menuOpen = false;
var pack = null;
var pet = initialState(UPSTREAM);
var scale = 1;
var overlayWanted = false;
var totalShown = false;
var todayShown = false;
var roundShown = false;
var totalTokens = null;
var totalFailed = false;
var todayTokens = null;
var todayFailed = false;
var roundTokens = null;
var todaySnapshot = null;
var balanceAmount = null;
var taskSide = "right";
var taskBanners = true;
var tasks = [];
var holding = false;
var taskWindow = null;
var roundWindow = null;
var taskOpen = false;
var roundOpen = false;
var generation = 0;
var busy = false;
var dragging = false;
var grab = { dx: 0, dy: 0 };
var trail = [];
var dragTimer = null;
var throwTimer = null;
var probeTimer = null;
var ignoring = true;
function packRoots() {
  return candidatePackRoots({
    argvPack: readArg("--pack"),
    envPack: process.env.BLUEFIN_PACK,
    userData: app.getPath("userData"),
    resourcesPath: process.resourcesPath,
    cwd: process.cwd()
  });
}
function userPackDir() {
  return path3.join(app.getPath("userData"), "\u5F62\u8C61\u5305");
}
function statePath() {
  return path3.join(app.getPath("userData"), "state.json");
}
function readSaved() {
  try {
    return sanitizeState(JSON.parse(readFileSync2(statePath(), "utf8")));
  } catch {
    return {};
  }
}
function writeSaved(extra) {
  const current = readSaved();
  writeFileSync2(statePath(), JSON.stringify(sanitizeState({ ...current, ...extra }), null, 2));
}
function areas() {
  const displays = screen.getAllDisplays();
  if (displays.length === 0) return [{ x: 0, y: 0, width: 1280, height: 800 }];
  return displays.map((display) => ({
    x: display.workArea.x,
    y: display.workArea.y,
    width: display.workArea.width,
    height: display.workArea.height
  }));
}
function panels() {
  return screen.getAllDisplays().map((display) => ({
    x: display.bounds.x,
    y: display.bounds.y,
    width: display.bounds.width,
    height: display.bounds.height
  }));
}
function primaryArea() {
  const display = screen.getPrimaryDisplay();
  return { x: display.workArea.x, y: display.workArea.y, width: display.workArea.width, height: display.workArea.height };
}
function stage() {
  return windowSize(scale);
}
function characterOrigin() {
  const bounds = win?.getBounds();
  if (!bounds) return { x: 0, y: 0 };
  return stageOrigin(bounds, scale);
}
function placeCharacter(x, y) {
  const frame = frameFor({ x, y }, scale);
  if (!frame || !win) return;
  win.setPosition(Math.round(frame.x), Math.round(frame.y));
}
function context() {
  const origin = characterOrigin();
  return {
    catalog,
    rng: Math.random,
    x: origin.x,
    y: origin.y,
    areas: areas(),
    stageWidth: stage().width,
    extraNames: [...pack?.files.keys() ?? []],
    sleep: sleepClips2
  };
}
function physics() {
  return catalog.physics;
}
function placeInitial() {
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
    area: primaryArea()
  });
  const frame = frameFor(anchor, scale);
  if (!frame) return anchor;
  const clamped = clampWindow(primaryArea(), frame.x, frame.y, frame.width, frame.height);
  return stageOrigin(clamped, scale);
}
var ignoreForward = true;
function panelsOpen() {
  return settingsOpen || loginOpen || taskOpen || roundOpen;
}
function applyIgnore(next, forward = true) {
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
function syncPanelChrome() {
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
function setSettingsOpen(open) {
  settingsOpen = open;
  syncPanelChrome();
}
function setLoginOpen(open) {
  loginOpen = open;
  syncPanelChrome();
}
function playCurrent() {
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
    mirror: mirrorFor(pet.facing)
  });
  if (pet.paused) win.webContents.executeJavaScript("document.querySelector('video')?.pause()").catch(() => void 0);
}
function applyPet(next, replay = false) {
  const changed = next.action !== pet.action || next.loop !== pet.loop || next.facing !== pet.facing;
  const squash = next.squash;
  pet = next;
  if (squash) win?.webContents.send("command", { kind: "squash", amount: squash });
  if (changed || replay) playCurrent();
  const script = pet.paused ? "document.querySelector('video')?.pause()" : "document.querySelector('video')?.play()";
  if (!changed && !replay) win?.webContents.executeJavaScript(script).catch(() => void 0);
  refreshMenu();
}
function stopThrow() {
  if (throwTimer) clearInterval(throwTimer);
  throwTimer = null;
}
function stopDrag() {
  dragging = false;
  busy = false;
  if (dragTimer) clearInterval(dragTimer);
  dragTimer = null;
  if (win && !win.isDestroyed() && !panelsOpen() && !menuOpen) {
    win.setFocusable(petWindowFocusable(process.platform, false));
  }
}
function beginThrow(velocity) {
  stopThrow();
  const size = stage();
  const space = throwSpace(areas(), panels(), size.width, sideAllow(size.width));
  const origin = characterOrigin();
  let state = { x: origin.x, y: origin.y, vx: velocity.vx, vy: velocity.vy };
  let last = Date.now();
  throwTimer = setInterval(() => {
    if (!win) return;
    const now = Date.now();
    const step = throwStepRegion(state, (now - last) / 1e3, space, physics());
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
function dispatch(event) {
  const before = pet;
  const next = reduce(pet, event, context());
  const replay = next.action !== before.action || next.loop !== before.loop || next.facing !== before.facing || event.type === "clip-ended" || event.type === "play" || event.type === "reset";
  applyPet(next, replay);
  if (next.phase !== "throw") stopThrow();
}
function loginState() {
  return { totalShown, todayShown, roundShown, balanceShown: overlayWanted, taskSide };
}
function currentTemplate() {
  const current = pack;
  if (current && current.files.has(catalog.idle[0])) {
    return petMenuTemplate({
      catalog,
      present: new Set(current.files.keys()),
      paused: pet.paused,
      sleeping: pet.phase === "sleep",
      scale,
      login: loginState()
    });
  }
  return minimalMenu(loginState());
}
function refreshMenu() {
  const menu = Menu.buildFromTemplate(currentTemplate().map(toElectron));
  watchMenu(menu);
  trayMenu = menu;
  tray?.setContextMenu(menu);
}
function toElectron(item) {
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
    click: id ? () => onMenu(id) : void 0
  };
}
function beginNativeMenu() {
  menuOpen = true;
  if (!win || win.isDestroyed()) return;
  applyIgnore(true, false);
  if (process.platform === "darwin") win.setAlwaysOnTop(false);
}
function endNativeMenu() {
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
function watchMenu(menu) {
  menu.on("menu-will-show", () => beginNativeMenu());
  menu.on("menu-will-close", () => endNativeMenu());
}
function onMenu(id) {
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
      area: primaryArea()
    });
    const unclamped = frameFor(anchored, scale);
    const frame = unclamped ? { ...clampWindow(primaryArea(), unclamped.x, unclamped.y, unclamped.width, unclamped.height), width: unclamped.width, height: unclamped.height } : { ...anchored, ...size };
    applyWindowBounds(frame);
    const origin = stageOrigin(frame, scale);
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
function applyWindowBounds(bounds) {
  if (!win) return;
  const target = win;
  target.setResizable(true);
  target.setMinimumSize(1, 1);
  target.setMaximumSize(16e3, 16e3);
  target.setBounds({ x: Math.round(bounds.x), y: Math.round(bounds.y), width: bounds.width, height: bounds.height });
  setTimeout(() => {
    if (target.isDestroyed()) return;
    target.setMinimumSize(bounds.width, bounds.height);
    target.setMaximumSize(bounds.width, bounds.height);
    target.setResizable(false);
  }, 80);
}
function applyScale(next) {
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
function pushOverlay() {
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
    balanceAmount
  });
  win.webContents.send("overlay", {
    visible: bubbles.length > 0 || holding || taskBanners && tasks.some((task) => task.startedAt !== null),
    balanceAmount: null,
    usageAmount: null,
    band: overlayBand(scale),
    bubbles,
    hold: holding,
    clock: shanghaiClock(/* @__PURE__ */ new Date()),
    tasks: {
      side: taskSide,
      visible: taskBanners,
      items: tasks.flatMap((task) => {
        const text = taskBannerText(task);
        return text ? [{ id: task.id, text }] : [];
      })
    }
  });
  publishTasks();
}
function publishTasks() {
  const payload = { tasks, now: shanghaiClock(/* @__PURE__ */ new Date()) };
  taskWindow?.webContents.send("tasks", payload);
}
function snapshotPath() {
  return path3.join(app.getPath("userData"), "usage-snapshot.json");
}
function tasksPath() {
  return path3.join(app.getPath("userData"), "tasks.json");
}
function loadPetFiles() {
  try {
    const saved = JSON.parse(readFileSync2(snapshotPath(), "utf8"));
    if (typeof saved.today === "number" && Number.isInteger(saved.today) && saved.today >= 0) todaySnapshot = saved.today;
  } catch {
    todaySnapshot = null;
  }
  try {
    const saved = JSON.parse(readFileSync2(tasksPath(), "utf8"));
    if (Array.isArray(saved.tasks)) {
      tasks = saved.tasks.filter((task) => task && typeof task.id === "string" && typeof task.name === "string");
    }
  } catch {
    tasks = [];
  }
}
function saveSnapshot(value) {
  todaySnapshot = value;
  writeFileSync2(snapshotPath(), JSON.stringify({ today: value }));
}
function saveTasks() {
  writeFileSync2(tasksPath(), JSON.stringify({ tasks }));
}
async function readToday() {
  const range = shanghaiUsageRange(/* @__PURE__ */ new Date());
  const result = await platform?.read(platformAmountUrl(range));
  if (!result || result.kind === "error") return "missing";
  if (result.kind === "signed-out") return "signed-out";
  const total = sumPlatformAmount(result.body, range.start, range.end);
  return total === null ? "missing" : total;
}
async function readTotal() {
  const end = shanghaiUsageRange(/* @__PURE__ */ new Date()).end;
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
async function readBalance() {
  const result = await platform?.read(platformSummaryUrl());
  if (!result || result.kind === "error") return "missing";
  if (result.kind === "signed-out") return "signed-out";
  const balance = platformBalance(result.body);
  if (!balance) return "missing";
  return formatBalanceAmount(balance) ?? "missing";
}
function promptLogin() {
  platform?.openLogin();
}
async function refreshToday(computeRound) {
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
async function refreshTotal() {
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
async function refreshBalance() {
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
async function refreshVisible() {
  if (todayShown || roundShown) await refreshToday(roundShown);
  if (totalShown) await refreshTotal();
  if (overlayWanted) await refreshBalance();
  refreshMenu();
}
function openTaskWindow() {
  if (taskWindow && !taskWindow.isDestroyed()) {
    taskWindow.show();
    taskWindow.focus();
    publishTasks();
    return;
  }
  taskOpen = true;
  syncPanelChrome();
  taskWindow = new BrowserWindow3({
    width: 460,
    height: 640,
    title: `${PRODUCT_NAME} \xB7 \u4EFB\u52A1`,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path3.join(dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  taskWindow.on("closed", () => {
    taskWindow = null;
    taskOpen = false;
    syncPanelChrome();
  });
  taskWindow.webContents.on("did-finish-load", publishTasks);
  void taskWindow.loadFile(path3.join(dirname, "task.html"));
}
function openRoundDialog() {
  if (roundWindow && !roundWindow.isDestroyed()) {
    roundWindow.focus();
    return;
  }
  roundOpen = true;
  syncPanelChrome();
  roundWindow = new BrowserWindow3({
    width: 760,
    height: 320,
    title: `${PRODUCT_NAME} \xB7 \u672C\u8F6E\u7528\u91CF`,
    resizable: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path3.join(dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  roundWindow.on("closed", () => {
    roundWindow = null;
    roundOpen = false;
    syncPanelChrome();
  });
  void roundWindow.loadFile(path3.join(dirname, "round.html"));
}
function showMenu() {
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
  menu.popup({ window: win ?? void 0, callback: close });
}
function checkForUpdate() {
  const current = app.getVersion();
  const folder = path3.join(app.getPath("userData"), "updates");
  const manifestPath = path3.join(folder, "manifest.json");
  let manifest = null;
  if (existsSync2(manifestPath)) {
    try {
      manifest = JSON.parse(readFileSync2(manifestPath, "utf8"));
    } catch {
      manifest = null;
    }
  }
  const decision = decideUpdate(current, manifest);
  if (decision !== "available" || !manifest) {
    void dialog.showMessageBox({
      type: "info",
      title: PRODUCT_NAME,
      message: `\u5F53\u524D\u7248\u672C ${current}`,
      detail: `${RELEASE_NOTES}

${decision === "current" ? "\u5DF2\u7ECF\u662F\u8FD9\u4EFD\u8865\u4E01\u5BF9\u5E94\u7684\u7248\u672C\uFF0C\u4E0D\u5FC5\u91CD\u88C5\u6574\u4E2A\u5E94\u7528\u3002" : "\u6CA1\u6709\u627E\u5230\u66F4\u65B0\u7684\u8865\u4E01\u3002\u628A\u8865\u4E01\u653E\u5230\u672C\u673A\u300C\u66F4\u65B0\u300D\u6587\u4EF6\u5939\u540E\u518D\u68C0\u67E5\u3002\u8865\u4E01\u53EA\u66FF\u6362 app.asar\uFF0C\u4E0D\u5FC5\u91CD\u4E0B\u5927\u7EA6 200MB \u7684\u8FD0\u884C\u65F6\u3002"}`
    });
    return;
  }
  const asarName = safeLeafName(manifest.asar || "app.asar");
  const source = asarName ? path3.join(folder, asarName) : "";
  const target = path3.join(process.resourcesPath, "app.asar");
  if (!asarName || !source || !existsSync2(source) || !existsSync2(target)) {
    void dialog.showMessageBox({
      type: "info",
      title: PRODUCT_NAME,
      message: `\u6E05\u5355\u5199\u7740 ${manifest.version}\uFF0C\u4F46\u8865\u4E01\u6587\u4EF6\u8FD8\u4E0D\u5B8C\u6574\u3002`,
      detail: "\u9700\u8981\u300C\u66F4\u65B0\u300D\u6587\u4EF6\u5939\u91CC\u7684 app.asar\uFF0C\u5E76\u4E14\u5F53\u524D\u8FD0\u884C\u7684\u662F\u5DF2\u5B89\u88C5\u7684\u5E94\u7528\u3002"
    });
    return;
  }
  const choice = dialog.showMessageBoxSync({
    type: "question",
    buttons: ["\u66FF\u6362\u5E76\u91CD\u542F", "\u53D6\u6D88"],
    defaultId: 1,
    cancelId: 1,
    title: PRODUCT_NAME,
    message: `\u53D1\u73B0 ${manifest.version}`,
    detail: `${RELEASE_NOTES}

\u5C06\u66FF\u6362 Resources \u91CC\u7684 app.asar\u3002\u4E0D\u91CD\u65B0\u4E0B\u8F7D Electron\uFF0C\u4E5F\u4E0D\u6539\u52A8\u753B\u3002`
  });
  if (choice !== 0) return;
  copyFileSync(source, target);
  for (const name of manifest.resources ?? []) {
    const leaf = safeLeafName(name);
    if (!leaf) continue;
    const file = path3.join(folder, leaf);
    if (existsSync2(file)) copyFileSync(file, path3.join(process.resourcesPath, leaf));
  }
  app.relaunch();
  app.exit(0);
}
function createWindow() {
  const origin = placeInitial();
  const frame = frameFor(origin, scale);
  const chrome = runnable() && frame ? petWindowChrome(policy, frame) : noticeWindowChrome({ ...centerOnPrimary(560, 520), width: 560, height: 520 });
  win = new BrowserWindow3({
    ...chrome,
    title: PRODUCT_NAME,
    webPreferences: {
      preload: path3.join(dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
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
        text: readiness ? `\u5DF2\u6536\u5230 ${readiness.present} / ${readiness.expected} \u4E2A\u539F\u59CB\u52A8\u753B\uFF0C\u5B57\u8282\u6CA1\u6709\u6539\u8FC7\u3002\u81EA\u52A8\u751F\u6D3B\u5148\u4E0D\u5F00\u59CB\uFF0C\u56E0\u4E3A\u5F85\u673A\u3001\u8F6C\u5411\u3001\u62D6\u62FD\u6216\u8D70\u8DEF\u8FD8\u4E0D\u9F50\u3002\u4E0D\u4F1A\u7528\u522B\u7684\u753B\u9762\u9876\u4E0A\uFF0C\u4E5F\u4E0D\u4F1A\u53BB\u6539 DeepSeek Harness \u91CC\u7684\u6587\u4EF6\u3002` : "\u8FD9\u662F\u79BB\u7EBF\u684C\u9762\u5BA0\u7269\uFF0CmacOS \u548C Windows \u7528\u540C\u4E00\u5957\u7A0B\u5E8F\u3002\u4E0D\u4F1A\u8FDE DeepSeek Harness\uFF0C\u4E5F\u4E0D\u4F1A\u7528\u522B\u7684\u56FE\u4EE3\u66FF\u539F\u52A8\u753B\u3002\u8BF7\u628A 109 \u4E2A\u539F\u59CB VP9 \u900F\u660E WebM \u653E\u8FDB\u5F62\u8C61\u5305\u540E\u518D\u6253\u5F00\u3002",
        paths: readiness ? readiness.blockers : packRoots()
      });
      return;
    }
    win?.webContents.send("bootstrap", { mode: "pet" });
    pushOverlay();
    playCurrent();
  });
  void win.loadFile(path3.join(dirname, "index.html"));
  win.show();
}
function centerOnPrimary(width, height) {
  const area = primaryArea();
  return clampWindow(area, area.x + (area.width - width) / 2, area.y + (area.height - height) / 2, width, height);
}
function loadTrayImage() {
  const colorIcon = nativeImage.createFromPath(path3.join(dirname, "tray-icon.png"));
  if (!colorIcon.isEmpty()) return colorIcon;
  const fallback = nativeImage.createFromPath(path3.join(dirname, "tray.png"));
  const sized = fallback.isEmpty() ? fallback : fallback.resize({ width: 22, height: 22 });
  if (process.platform === "darwin" && !sized.isEmpty()) sized.setTemplateImage(true);
  return sized;
}
function openTrayMenu() {
  refreshMenu();
  if (!trayMenu) return;
  beginNativeMenu();
  const point = screen.getCursorScreenPoint();
  trayMenu.popup({ x: point.x, y: point.y, callback: () => endNativeMenu() });
}
function createTray() {
  tray = new Tray(loadTrayImage());
  tray.setToolTip(PRODUCT_NAME);
  refreshMenu();
  if (process.platform === "darwin") return;
  tray.on("click", openTrayMenu);
}
function cursorInWindow() {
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
    contentHeight: bounds.height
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
      band: overlayBand(scale)
    })
  };
}
function installHitProbe() {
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
function installIpc() {
  ipcMain2.on("quit", () => app.quit());
  ipcMain2.on("open-pack-dir", () => {
    mkdirSync(userPackDir(), { recursive: true });
    void shell.openPath(userPackDir());
  });
  ipcMain2.on("probe-result", (_event, hit) => {
    if (busy || panelsOpen() || !win) return;
    applyIgnore(!hit);
    if (process.platform === "darwin") win.setFocusable(hit);
  });
  ipcMain2.on("platform-login", () => platform?.openLogin());
  ipcMain2.on("platform-logout", () => void platform?.logout());
  ipcMain2.on("platform-query", () => {
    todayShown = true;
    writeSaved({ todayShown });
    void refreshToday(false);
    refreshMenu();
  });
  ipcMain2.on("job-add", (_event, name) => {
    const trimmed = typeof name === "string" ? name.trim().slice(0, 24) : "";
    if (!trimmed) return;
    tasks.push({ id: `${Date.now()}`, name: trimmed, startedAt: null });
    saveTasks();
    publishTasks();
  });
  ipcMain2.on("job-start", (_event, id) => {
    tasks = tasks.map((task) => task.id === id && task.startedAt === null ? { ...task, startedAt: Date.now() } : task);
    taskBanners = true;
    saveTasks();
    writeSaved({ taskBanners });
    publishTasks();
    pushOverlay();
  });
  ipcMain2.on("job-close", () => taskWindow?.close());
  ipcMain2.on("round-confirm", () => {
    roundWindow?.close();
    todayShown = true;
    roundShown = true;
    writeSaved({ todayShown, roundShown });
    void refreshToday(true);
    refreshMenu();
  });
  ipcMain2.on("round-cancel", () => roundWindow?.close());
  ipcMain2.on("clip-ended", (_event, token) => {
    if (holding || token !== generation || pet.paused) return;
    dispatch({ type: "clip-ended", roll: Math.random() });
  });
  ipcMain2.on("clip-time", (_event, payload) => {
    if (!win || payload.token !== generation || !pet.move || pet.phase !== "chain" || pet.paused || dragging) return;
    const next = movePosition(pet.move, payload.time, payload.duration || 10);
    const center = windowCenter(next.x, next.y, stage().width);
    const clampedCenter = clampPointToRegion(areas(), center.cx, center.cy);
    const topLeft = topLeftFromCenter(clampedCenter.x, clampedCenter.y, stage().width);
    placeCharacter(topLeft.x, topLeft.y);
  });
  ipcMain2.on("context-menu", () => showMenu());
  ipcMain2.on("pointer", (_event, payload) => {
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
async function start() {
  if (process.platform === "win32") app.setAppUserModelId("local.bluefin.pet");
  app.setName(PRODUCT_NAME);
  session2.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    if (allowsRequest(details.url)) callback({});
    else callback({ cancel: true });
  });
  protocol.handle("bluefin", async (request) => {
    const name = clipNameFromUrl(request.url);
    const file = name ? pack?.files.get(name) : void 0;
    if (!file) return new Response("missing", { status: 404 });
    const data = readFileSync2(file);
    return new Response(new Uint8Array(data), { headers: { "content-type": "video/webm" } });
  });
  pack = resolvePack(packRoots());
  let baseline = UPSTREAM;
  if (pack?.configPath) {
    try {
      baseline = catalogFromConfig(readFileSync2(pack.configPath, "utf8"));
      const missing = missingRoleFiles(baseline, pack.files);
      if (missing.length > 0) console.error(`\u5F62\u8C61\u5305\u914D\u7F6E\u5F15\u7528\u4E86\u7F3A\u5931\u6587\u4EF6\uFF1A${missing.join("\u3001")}`);
    } catch (error) {
      console.error(error);
    }
  }
  const extensionPath = pack ? findFirst(pack.root, ["actions.json"]) : null;
  let extension = parseActionExtension({ actions: [] });
  if (extensionPath) {
    try {
      extension = parseActionExtension(parseJsonc(readFileSync2(extensionPath, "utf8")));
    } catch (error) {
      extension = { actions: [], errors: [String(error)] };
    }
  }
  for (const problem of extension.errors) console.error(problem);
  const registry = loadRegistry({ baseline, extension, files: pack?.files.keys() });
  catalog = registry.catalog;
  sleepClips2 = registry.sleep;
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
    console.error(`\u5F62\u8C61\u5305\u672A\u9F50\uFF1A${readiness.present}/${readiness.expected}\uFF0C\u81EA\u52A8\u751F\u6D3B\u6682\u4E0D\u5F00\u59CB\u3002\u7F3A\uFF1A${readiness.blockers.join("\u3001")}`);
  }
  account = installAccountLink(dirname, app.getPath("userData"), {
    onVisibility: setSettingsOpen,
    onStatus: () => pushOverlay()
  });
  platform = installPlatformSession({
    onVisibility: setLoginOpen,
    onChange: () => pushOverlay()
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
  }, 1e3);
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
var quitCleanupStarted = false;
async function finishQuit() {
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
  }
  app.quit();
}
function runnable() {
  return !!pack && pack.files.has(catalog.idle[0]);
}
function clampOntoScreen() {
  if (!win || !pack) return;
  const origin = characterOrigin();
  const center = windowCenter(origin.x, origin.y, stage().width);
  const clamped = clampPointToRegion(areas(), center.cx, center.cy);
  const topLeft = topLeftFromCenter(clamped.x, clamped.y, stage().width);
  placeCharacter(topLeft.x, topLeft.y);
}
function readArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index >= 0) return process.argv[index + 1];
  return void 0;
}
//# sourceMappingURL=main.js.map
