// Renders the PNG icons from app/icon.svg and app/icon-maskable.svg (run tools/make_icons.py first).
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL("../", import.meta.url);
const b = await chromium.launch();
const p = await b.newPage();
for (const [src, out, size] of [["icon.svg", "icon-180.png", 180], ["icon.svg", "icon-192.png", 192], ["icon.svg", "icon-512.png", 512], ["icon-maskable.svg", "icon-maskable-512.png", 512]]) {
  const svg = readFileSync(new URL(`app/${src}`, root), "utf8");
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await p.screenshot({ path: new URL(`app/${out}`, root).pathname, omitBackground: true });
  console.log("wrote", out);
}
await b.close();
