/** 去掉 JSONC 注释，保留字符串里的斜杠。足够读取形象包配置，不执行配置里的任何代码。 */
export function stripJsonc(input: string): string {
  let out = "";
  let i = 0;
  let quote: '"' | "'" | null = null;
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

export function parseJsonc(input: string): unknown {
  return JSON.parse(stripJsonc(input));
}
