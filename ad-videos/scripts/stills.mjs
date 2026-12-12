import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "path";
const [comp, outDir, ...times] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browserExecutable = "/opt/pw-browsers/chromium";
const composition = await selectComposition({ serveUrl, id: comp, browserExecutable });
for (const t of times) {
  await renderStill({ composition, serveUrl, output: `${outDir}/${comp}_${t}.png`, frame: Math.round(parseFloat(t) * 30), browserExecutable, scale: 0.5 });
  console.log(t);
}
