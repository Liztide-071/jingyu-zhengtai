export interface UpdateManifest {
  version: string;
  asar?: string;
  resources?: string[];
}

export function compareVersions(left: string, right: string): number {
  const parse = (version: string) => (version.match(/\d+/g) ?? []).slice(0, 3).map((part) => Number(part));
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

export function decideUpdate(current: string, manifest: UpdateManifest | null): "missing" | "current" | "available" {
  if (!manifest || typeof manifest.version !== "string" || !manifest.version.trim()) return "missing";
  return compareVersions(current, manifest.version) < 0 ? "available" : "current";
}

/** 补丁文件名只能是目录里的一层，避免把路径写到应用外面。 */
export function safeLeafName(name: string): string | null {
  if (!name || name !== name.trim()) return null;
  if (name.includes("/") || name.includes("\\") || name.includes("..")) return null;
  return name;
}
