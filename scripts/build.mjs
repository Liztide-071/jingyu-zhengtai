import * as esbuild from "esbuild";
import { cpSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
mkdirSync(dist, { recursive: true });

const common = {
  bundle: true,
  sourcemap: true,
  target: "es2022",
};

await esbuild.build({
  ...common,
  entryPoints: [path.join(root, "src/main/main.ts")],
  platform: "node",
  format: "esm",
  outfile: path.join(dist, "main.js"),
  external: ["electron"],
  packages: "bundle",
});

await esbuild.build({
  ...common,
  entryPoints: [path.join(root, "src/preload/preload.ts")],
  platform: "node",
  format: "cjs",
  outfile: path.join(dist, "preload.cjs"),
  external: ["electron"],
});

for (const name of ["renderer", "stats", "task", "round"]) {
  await esbuild.build({
    ...common,
    entryPoints: [path.join(root, `src/renderer/${name}.ts`)],
    platform: "browser",
    format: "iife",
    outfile: path.join(dist, `${name}.js`),
  });
}

for (const file of ["index.html", "stats.html", "task.html", "round.html"]) {
  cpSync(path.join(root, "src/renderer", file), path.join(dist, file));
}

const assets = path.join(root, "src/assets");
cpSync(assets, dist, { recursive: true });

console.log("build ok -> dist/");
