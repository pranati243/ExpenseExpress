// Draws the pictures iOS shows while it starts the installed app (public/launch) from the
// loader in index.html, so the two match. Run after changing the loader:
//   npx -p playwright node scripts/launch-images.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

// Width, height, pixel density and the height of the clock strip, for each iPhone screen (portrait).
const SCREENS = [
  [440, 956, 3, 62],
  [430, 932, 3, 59],
  [428, 926, 3, 47],
  [420, 912, 3, 68],
  [414, 896, 3, 48],
  [414, 896, 2, 48],
  [414, 736, 3, 20],
  [402, 874, 3, 62],
  [393, 852, 3, 59],
  [390, 844, 3, 47],
  [375, 812, 3, 50],
  [375, 667, 2, 20],
  [320, 568, 2, 20],
];

const html = readFileSync('index.html', 'utf8');
const style = html.match(/<style>[\s\S]*?<\/style>/)[0];
const loader = html.match(/<div id="loader"[\s\S]*?(?=\s*<div id="root">)/)[0];
const browser = await chromium.launch();
const links = [];
for (const [w, h, dpr, top] of SCREENS) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await page.setContent(`${style}<style>*{animation:none!important}#loader{padding-top:${top}px;box-sizing:border-box}</style>${loader}`);
  const file = `launch/${w * dpr}x${h * dpr}.png`;
  await page.screenshot({ path: `public/${file}` });
  await page.close();
  links.push(`    <link rel="apple-touch-startup-image" href="${file}" media="screen and (device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)" />`);
}
await browser.close();
writeFileSync('index.html', html.replace(/( *<link rel="apple-touch-startup-image"[^>]*>\n)*(?= *<script>\n)/, links.join('\n') + '\n'));
