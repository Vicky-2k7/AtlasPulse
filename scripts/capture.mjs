import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const OUT = 'docs/screenshots';

const PLACES = JSON.stringify({
  version: 2,
  items: [
    { id: 'p-lisbon', label: 'Lisbon', placeName: 'Lisbon, Portugal', latitude: 38.7223, longitude: -9.1393, note: 'Atlantic weather watch', createdAt: 1765000000000 },
    { id: 'p-tokyo', label: 'Tokyo', placeName: 'Tokyo, Japan', latitude: 35.6762, longitude: 139.6503, createdAt: 1765000100000 },
    { id: 'p-nairobi', label: 'Nairobi', placeName: 'Nairobi, Kenya', latitude: -1.2921, longitude: 36.8219, createdAt: 1765000200000 },
    { id: 'p-reykjavik', label: 'Reykjavík', placeName: 'Reykjavík, Iceland', latitude: 64.1466, longitude: -21.9426, note: 'North Atlantic', createdAt: 1765000300000 },
  ],
  defaultId: 'p-lisbon',
  selectedId: 'p-lisbon',
});

const PAGES = [
  ['01-landing', '/'],
  ['02-dashboard', '/dashboard'],
  ['03-my-dashboard', '/my-dashboard'],
  ['04-news', '/news'],
  ['05-weather', '/weather'],
  ['06-currency', '/currency'],
  ['07-earthquakes', '/earthquakes'],
  ['08-map', '/map'],
  ['09-countries', '/countries'],
  ['10-air', '/air'],
  ['11-space', '/space'],
  ['12-assistant', '/assistant'],
  ['13-profile', '/profile'],
  ['14-saved', '/saved'],
  ['15-settings', '/settings'],
  ['16-about', '/about'],
  ['17-privacy', '/privacy'],
  ['18-terms', '/terms'],
  ['19-design-system', '/dev/states'],
];

const problems = [];

async function seed(context, theme = 'dark') {
  await context.addInitScript(
    ([places, themeName]) => {
      window.localStorage.setItem('atlaspulse.saved-locations', places);
      window.localStorage.setItem('atlaspulse.theme', JSON.stringify(themeName));
    },
    [PLACES, theme],
  );
}

async function shoot(page, name, fullPage = false) {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  console.log(`captured ${name}`);
}

const browser = await chromium.launch();
await mkdir(OUT, { recursive: true });

// Desktop, dark
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await seed(desktop);
const page = await desktop.newPage();
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
page.on('requestfailed', (request) => {
  const url = request.url();
  if (!url.includes('tile.openstreetmap.org')) problems.push(`request failed: ${url}`);
});

for (const [name, path] of PAGES) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'visible', timeout: 8000 });
  await shoot(page, name);
}

// Location management
await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Add location' }).click();
await page.getByRole('dialog').waitFor();
await page.getByLabel('Display name').fill('Cape Town');
await page.getByLabel('City or place').fill('Cape Town, South Africa');
await page.getByLabel('Latitude').fill('-33.9249');
await page.getByLabel('Longitude').fill('18.4241');
await page.waitForTimeout(300);
await shoot(page, '26-location-dialog');
await page.getByRole('button', { name: 'Cancel' }).click();
await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });
await shoot(page, '27-saved-management');

// Empty air-quality page: still useful without a location or a key
const empty = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const emptyPage = await empty.newPage();
await emptyPage.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
await emptyPage.getByRole('heading', { level: 1 }).first().waitFor();
await shoot(emptyPage, '28-air-empty');
await empty.close();

// Search overlay with a real query
await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
await page.keyboard.press('Control+k');
await page.getByLabel('Search AtlasPulse').waitFor();
await page.getByLabel('Search AtlasPulse').fill('weather');
await page.waitForTimeout(500);
await shoot(page, '20-search-overlay');
await page.keyboard.press('Escape');

// Light theme dashboard, switched through the real control
await page.getByRole('button', { name: /switch to light theme/i }).click();
await page.waitForTimeout(250);
const themeNow = await page.evaluate(() => document.documentElement.dataset.theme);
if (themeNow !== 'light') problems.push(`theme toggle produced ${themeNow}`);
await shoot(page, '21-dashboard-light');

// Mobile
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await seed(mobile);
const mobilePage = await mobile.newPage();
mobilePage.on('pageerror', (error) => problems.push(`mobile pageerror: ${error.message}`));
await mobilePage.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
await mobilePage.getByRole('heading', { level: 1 }).first().waitFor();
await shoot(mobilePage, '22-mobile-dashboard');
await mobilePage.getByRole('button', { name: 'Open navigation' }).click();
await mobilePage.waitForTimeout(400);
await shoot(mobilePage, '23-mobile-menu');
await mobilePage.keyboard.press('Escape');
await mobilePage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await mobilePage.getByRole('heading', { level: 1 }).first().waitFor();
await shoot(mobilePage, '24-mobile-landing');
await mobilePage.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
await mobilePage.getByRole('heading', { level: 1 }).first().waitFor();
await shoot(mobilePage, '29-mobile-air');
await mobilePage.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });
await mobilePage.getByRole('button', { name: 'Add location' }).click();
await mobilePage.getByRole('dialog').waitFor();
await shoot(mobilePage, '30-mobile-location-dialog');

// Tablet
const tablet = await browser.newContext({ viewport: { width: 834, height: 1112 } });
await seed(tablet);
const tabletPage = await tablet.newPage();
await tabletPage.goto(`${BASE}/weather`, { waitUntil: 'networkidle' });
await tabletPage.getByRole('heading', { level: 1 }).first().waitFor();
await shoot(tabletPage, '25-tablet-weather');

console.log(JSON.stringify({ problems }, null, 2));
await browser.close();
