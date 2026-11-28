export interface TaskItem {
  id: string;
  name: string;
  startedAt: number | null;
}

export function shanghaiClock(now: Date, withSeconds = false): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hourCycle: "h23",
  }).formatToParts(now);
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return withSeconds ? `${pick("hour")}:${pick("minute")}:${pick("second")}` : `${pick("hour")}:${pick("minute")}`;
}

export function formatElapsed(ms: number, now = Date.now()): string {
  const total = Math.max(0, Math.floor((now - ms) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function taskBannerText(task: TaskItem, now = Date.now()): string | null {
  if (task.startedAt === null) return null;
  return `${task.name}ing：${formatElapsed(task.startedAt, now)}`;
}

export function nextTaskSide(side: "left" | "right"): "left" | "right" {
  return side === "right" ? "left" : "right";
}

export function taskSideLabel(side: "left" | "right"): "左显示" | "右显示" {
  return side === "right" ? "左显示" : "右显示";
}
