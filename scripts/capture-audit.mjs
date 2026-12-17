import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

/**
 * Captures the audit screenshot set under docs/screenshots/audit/.
 * Runs with the built-in Demo Mode on so every page shows labelled sample
 * content without depending on external providers.
 */
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const OUT = 'docs/screenshots/audit';

const PREFS = JSON.stringify({
  temperatureUnit: 'celsius',
  distanceUnit: 'km',
  showPhaseBadges: true,
  reducedData: false,
  demoMode: true,
});

const PLACES = JSON.stringify({
  version: 2,
  items: [
    { id: 'p-lisbon', label: 'Lisbon', placeName: 'Lisbon, Portugal', latitude: 38.7223, longitude: -9.1393, note: 'Atlantic weather watch', createdAt: 1765000000000 },
    { id: 'p-tokyo', label: 'Tokyo', placeName: 'Tokyo, Japan', latitude: 35.6762, longitude: 139.6503, createdAt: 1765000100000 },
    { id: 'p-nairobi', label: 'Nairobi', placeName: 'Nairobi, Kenya', latitude: -1.2921, longitude: 36.8219, createdAt: 1765000200000 },
    { id: 'p-reykjavik', label: 'Reykjavík', placeName: 'Reykjavík, Iceland', latitude: 64.1466, longitude: -21.9426, note: 'North Atlantic', createdAt: 1765000300000 },
    { id: 'p-sydney', label: 'Sydney', placeName: 'Sydney, Australia', latitude: -33.8688, longitude: 151.2093, createdAt: 1765000400000 },
  ],
  defaultId: 'p-lisbon',
  selectedId: 'p-lisbon',
});

const problems = [];

async function seed(context, withPlaces) {
  await context.addInitScript(
    ([prefs, places, usePlaces]) => {
      window.localStorage.setItem('atlaspulse.preferences', prefs);
      if (usePlaces) window.localStorage.setItem('atlaspulse.saved-locations', places);
    },
    [PREFS, PLACES, withPlaces],
  );
}

async function open(context, path) {
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('tile')) problems.push(`${path} console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`${path} pageerror: ${error.message}`));
  page.on('requestfailed', (request) => {
    const url = request.url();
    if (!url.includes('tile.openstreetmap.org')) problems.push(`${path} request failed: ${url}`);
  });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'visible', timeout: 15000 });
  return page;
}

async function shoot(page, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`captured ${name}`);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

// Desktop without saved locations: global dashboard.
const empty = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await seed(empty, false);
const globalPage = await open(empty, '/dashboard');
await globalPage.getByText('Demo dataset active').waitFor();
await shoot(globalPage, '01-global-dashboard');
await empty.close();

// Desktop with saved locations.
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await seed(desktop, true);

const dashboard = await open(desktop, '/dashboard');
await dashboard.getByText('Demo dataset active').waitFor();
await dashboard.getByText('Lisbon').first().waitFor();
await shoot(dashboard, '02-dashboard-saved-locations');

await dashboard.getByRole('button', { name: /Demo: 120 km east of Sendai, Japan/ }).click();
await dashboard.getByText('Seismic signal').first().waitFor();
await shoot(dashboard, '03-globe-earthquake');
await dashboard.close();

for (const [name, path, ready] of [
  ['04-personal-dashboard', '/my-dashboard', null],
  ['05-news', '/news', null],
  ['06-weather', '/weather', null],
  ['07-currency', '/currency', null],
  ['08-earthquakes', '/earthquakes', null],
  ['09-world-map', '/map', null],
  ['10-space', '/space', null],
  ['11-countries', '/countries', null],
  ['12-air-quality', '/air', null],
  ['13-atlaspulse-intelligence', '/assistant', null],
]) {
  const page = await open(desktop, path);
  if (path === '/countries') {
    const india = page.getByRole('button', { name: /India/ }).first();
    if (await india.count()) await india.click();
    await page.waitForTimeout(300);
  }
  if (path === '/map') {
    await page.locator('.leaflet-tile-loaded').first().waitFor({ timeout: 15000 }).catch(() => {});
  }
  await shoot(page, name);
  await page.close();
}
await desktop.close();

// Mobile dashboard.
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await seed(mobile, true);
const mobilePage = await open(mobile, '/dashboard');
await mobilePage.getByText('Demo dataset active').waitFor();
await shoot(mobilePage, '14-mobile-dashboard');
await mobile.close();

await browser.close();
console.log(JSON.stringify({ problems }, null, 2));
if (problems.length) process.exitCode = 1;
