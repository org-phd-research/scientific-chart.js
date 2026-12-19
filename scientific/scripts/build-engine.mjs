import { build } from "esbuild";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const dir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(dir, "..");
const source =
  process.env.CHART_SOURCE ||
  (existsSync(resolve(root, "src/index.ts"))
    ? resolve(root, "src/index.ts")
    : resolve(root, "vendor/chartjs/source/index.ts"));
if (!existsSync(source))
  throw new Error(
    "Chart.js source not found. Place scientific/ in a Chart.js checkout or set CHART_SOURCE to its src/index.ts.",
  );
await build({
  entryPoints: [source],
  bundle: true,
  format: "esm",
  target: "es2022",
  nodePaths: [resolve(dir, "node_modules"), resolve(root, "node_modules")],
  outfile: resolve(dir, "src/chart-engine.js"),
  banner: {
    js: "/*! Bundled from the adjacent Chart.js source tree. Chart.js Contributors, MIT license. */",
  },
});
console.log("Scientific engine built from", source);
