export function clipUrl(name: string): string {
  return `bluefin://clip/${encodeURIComponent(name)}`;
}

export function clipNameFromUrl(raw: string): string | null {
  let url: URL;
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
