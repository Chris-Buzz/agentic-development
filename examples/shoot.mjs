// Takes one screenshot of each example page for the gallery: examples/<example>/<variant>.png.
// Each page is opened from disk at 1440x900, the same desktop size as the deck's Demo 2 screenshots,
// and only the first screen is captured, which is what a visitor sees before scrolling.
// Usage: node examples/shoot.mjs
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

// Playwright is found from the folder named in PLAYWRIGHT_HOME (any project with playwright installed), else from here
const require = createRequire(`${process.env.PLAYWRIGHT_HOME || process.cwd()}/package.json`);
const { chromium } = require('playwright');

/** Folder this script lives in. */
const here = path.dirname(fileURLToPath(import.meta.url));

/** Desktop viewport for every screenshot, in CSS pixels. */
const VIEWPORT = { width: 1440, height: 900 };

/** Time to let web fonts and entry animations settle before the screenshot, in milliseconds. */
const SETTLE_MS = 2500;

const examples = JSON.parse(fs.readFileSync(path.join(here, 'examples.json'), 'utf8'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: VIEWPORT });

// Visit every run's page and save its first screen beside its folder
for (const example of examples) {
  for (const run of example.runs) {
    const file = path.join(here, example.folder, run.folder, 'index.html');
    await page.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
    await page.waitForTimeout(SETTLE_MS);
    const out = path.join(here, example.folder, `${run.folder}.png`);
    await page.screenshot({ path: out });
    console.log('shot', path.relative(here, out));
  }
}
await browser.close();
