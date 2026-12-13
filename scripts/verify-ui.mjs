import { chromium } from 'playwright';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173';

const NAV = [
  ['/dashboard', 'World at a glance'],
  ['/my-dashboard', 'Your dashboard'],
  ['/news', 'Live news explorer'],
  ['/weather', 'Weather explorer'],
  ['/currency', 'Currency converter'],
  ['/earthquakes', 'Earthquake monitor'],
  ['/map', 'World map'],
  ['/countries', 'Country explorer'],
  ['/air', 'Air-quality explorer'],
  ['/space', 'Space discovery'],
  ['/assistant', 'Ask AtlasPulse'],
  ['/profile', 'Profile'],
  ['/saved', 'Saved locations'],
  ['/settings', 'Settings'],
  ['/about', 'About AtlasPulse and its sources'],
];

const results = [];
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => window.localStorage.clear());

const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error' && !message.text().includes('tile')) errors.push(message.text());
});

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, status: 'pass' });
  } catch (error) {
    results.push({ name, status: 'fail', detail: error instanceof Error ? error.message : String(error) });
  }
}

async function addLocation(label, lat, lon, trigger = 'Add location') {
  await page.getByRole('button', { name: trigger }).first().click();
  await page.getByLabel('Display name').fill(label);
  if (lat !== undefined) await page.getByLabel('Latitude').fill(lat);
  if (lon !== undefined) await page.getByLabel('Longitude').fill(lon);
  await page.getByRole('button', { name: /save (location|changes)/i }).click();
  await page.waitForTimeout(250);
}

// 1. Direct navigation, every route by URL, plus the two legal pages and the 404.
const URLS = [
  ...NAV,
  ['/privacy', 'Privacy policy'],
  ['/terms', 'Terms of service'],
  ['/dev/states', 'Design system and state gallery'],
  ['/does-not-exist', 'That route is not on the map'],
];

for (const [path, heading] of URLS) {
  await check(`url ${path}`, async () => {
    const response = await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
    if (!response || response.status() !== 200) throw new Error(`HTTP ${response?.status() ?? 'none'}`);
    await page.getByRole('heading', { level: 1, name: heading }).waitFor({ timeout: 8000 });
  });
}

// 2. Sidebar link clicks, one after another.
await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
const sidebar = page.locator('aside[aria-label="Main navigation"]');
for (const [path, heading] of NAV) {
  await check(`sidebar click ${path}`, async () => {
    await sidebar.locator(`a[href="${path}"]`).click();
    await page.waitForURL(`**${path}`);
    await page.getByRole('heading', { level: 1, name: heading }).waitFor({ timeout: 6000 });
  });
}

// 3. Landing to dashboard CTA.
await check('landing CTA opens dashboard', async () => {
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: /explore the platform/i }).click();
  await page.waitForURL('**/dashboard');
  await page.getByRole('heading', { level: 1, name: 'World at a glance' }).waitFor();
});

// 4. Theme toggle changes the document theme and persists after reload.
await check('theme toggle persists', async () => {
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole('button', { name: /switch to (light|dark) theme/i }).click();
  await page.waitForTimeout(150);
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  if (before === after) throw new Error(`theme did not change (${before})`);
  await page.reload({ waitUntil: 'networkidle' });
  const reloaded = await page.evaluate(() => document.documentElement.dataset.theme);
  if (reloaded !== after) throw new Error(`theme not persisted, expected ${after} got ${reloaded}`);
  if (after !== 'dark') await page.getByRole('button', { name: /switch to dark theme/i }).click();
});

// 5. Global search: keyboard shortcut, typing, filtering, Enter navigation.
await check('search finds a page and opens it', async () => {
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Control+k');
  const input = page.getByLabel('Search AtlasPulse');
  await input.waitFor();
  await input.fill('currency');
  await page.getByRole('option', { name: /currency/i }).first().waitFor();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/currency');
});

await check('search shows an honest empty state', async () => {
  await page.keyboard.press('Control+k');
  const input = page.getByLabel('Search AtlasPulse');
  await input.fill('zzzz-not-a-page');
  await page.getByText(/no local matches/i).waitFor({ timeout: 4000 });
  await page.keyboard.press('Escape');
});

// 6. Location management: add, reload, add a second, change, default, delete.
await check('add a location with coordinates', async () => {
  await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });
  await addLocation('Test Harbour', '51.5', '-0.12');
  await page.getByText('Test Harbour').first().waitFor();
  const badge = await page.getByText('51.50°N 0.12°W').first().isVisible();
  if (!badge) throw new Error('coordinates were not shown');
});

await check('location survives a page reload', async () => {
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByText('Test Harbour').first().waitFor();
});

await check('add a second location without coordinates', async () => {
  await addLocation('Second Place');
  await page.getByText('Second Place').first().waitFor();
  await page.getByText('Coordinates not set').first().waitFor();
});

await check('air quality opens the last selected location and explains missing coordinates', async () => {
  await page.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
  await page.getByText('This location has no coordinates').waitFor();
  await page.getByRole('button', { name: 'Add coordinates' }).waitFor();
});

await check('location selector changes the selected place', async () => {
  const value = await page
    .locator('#location-toolbar-select option')
    .filter({ hasText: 'Test Harbour' })
    .getAttribute('value');
  if (!value) throw new Error('Test Harbour is not in the selector');
  await page.getByLabel('Location', { exact: true }).selectOption(value);
  await page.waitForTimeout(250);
  await page.getByText('51.50°N 0.12°W').first().waitFor();
  await page.getByRole('link', { name: /open map/i }).waitFor();
});

await check('selected location survives navigation', async () => {
  await page.getByRole('link', { name: 'Weather', exact: true }).first().click();
  await page.waitForURL('**/weather');
  await page.getByText('Test Harbour').first().waitFor();
});

await check('set default location, then delete it', async () => {
  await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Set Second Place as default' }).click();
  await page.waitForTimeout(200);
  const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem('atlaspulse.saved-locations')));
  if (stored.defaultId !== stored.items.find((item) => item.label === 'Second Place').id) {
    throw new Error('default location was not stored');
  }
  await page.getByRole('button', { name: 'Remove Second Place' }).click();
  await page.waitForTimeout(250);
  if (await page.getByText('Second Place').count()) throw new Error('location was not removed');
  const after = await page.evaluate(() => JSON.parse(window.localStorage.getItem('atlaspulse.saved-locations')));
  if (after.defaultId !== after.items.find((item) => item.label === 'Test Harbour').id) {
    throw new Error('default did not fall back after deletion');
  }
});

await check('invalid coordinates show a readable error', async () => {
  await page.getByRole('button', { name: 'Add location' }).click();
  await page.getByLabel('Display name').fill('Bad Point');
  await page.getByLabel('Latitude').fill('120');
  await page.getByLabel('Longitude').fill('0');
  await page.getByRole('button', { name: 'Save location' }).click();
  await page.getByText(/latitude must be between/i).waitFor();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  if (await page.getByText('Bad Point').count()) throw new Error('invalid location was saved');
});

await check('air quality keeps location management independent of the API key', async () => {
  await page.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Add location' }).first().waitFor();
  if (await page.getByText(/search stations/i).count()) throw new Error('a dead station-search control is still shown');
  if (await page.getByRole('button', { name: 'Search stations' }).count()) throw new Error('station search button still exists');
  await page.getByText(/provider key not configured/i).first().waitFor();
});

// 7. Currency form validates a bad amount, and a good one reaches a labelled state.
await check('currency amount validation', async () => {
  await page.goto(`${BASE}/currency`, { waitUntil: 'networkidle' });
  await page.getByLabel('Amount').fill('abc');
  await page.getByRole('button', { name: 'Convert' }).click();
  await page.getByRole('alert').first().waitFor();
});

await check('currency convert reaches a named state', async () => {
  await page.getByLabel('Amount').fill('100');
  await page.getByRole('button', { name: 'Convert' }).click();
  await page.getByText(/not connected|Frankfurter|no rate/i).first().waitFor();
});

// 8. Dashboard layout controls.
await check('dashboard widget hide persists', async () => {
  await page.goto(`${BASE}/my-dashboard`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Customise layout' }).click();
  await page.getByRole('button', { name: 'Hide', exact: true }).first().click();
  await page.waitForTimeout(200);
  const stored = await page.evaluate(() => window.localStorage.getItem('atlaspulse.dashboard-widgets'));
  if (!stored || !JSON.parse(stored).hidden.length) throw new Error('hidden widget was not stored');
});

await check('dashboard reset restores every widget', async () => {
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.waitForTimeout(250);
  const stored = await page.evaluate(() => window.localStorage.getItem('atlaspulse.dashboard-widgets'));
  if (stored && JSON.parse(stored).hidden.length) throw new Error('reset did not restore the widgets');
});

// 9. News and country filters change real state.
await check('news window filter updates the feed subtitle', async () => {
  await page.goto(`${BASE}/news`, { waitUntil: 'networkidle' });
  await page.getByLabel('Window').selectOption('7d');
  await page.getByText(/last 7d/i).first().waitFor();
});

await check('country search and reset work', async () => {
  await page.goto(`${BASE}/countries`, { waitUntil: 'networkidle' });
  await page.getByLabel('Search countries').fill('zzz');
  await page.getByText(/no countries in the snapshot/i).waitFor();
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByText(/0 of 0 in the local snapshot/i).waitFor();
});

// 10. Map: add a place through the map page and fly to it.
await check('map adds a place and lists it', async () => {
  await page.goto(`${BASE}/map`, { waitUntil: 'networkidle' });
  await addLocation('Map Point', '48.85', '2.35', 'Add a place');
  await page.getByText('Map Point').first().waitFor();
  const markerCount = await page.getByText(/Markers: \d+/).first().textContent();
  if (!markerCount || !/Markers: [1-9]/.test(markerCount)) throw new Error(`marker count not updated: ${markerCount}`);
});

// 11. Mobile navigation drawer opens and navigates.
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mobilePage = await mobile.newPage();
await mobilePage.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
await check('mobile menu navigation', async () => {
  await mobilePage.getByRole('button', { name: 'Open navigation' }).click();
  const menu = mobilePage.getByRole('dialog', { name: 'Navigation menu' });
  await menu.waitFor();
  await menu.locator('a[href="/currency"]').click();
  await mobilePage.waitForURL('**/currency');
  await mobilePage.getByRole('heading', { level: 1, name: 'Currency converter' }).waitFor();
});

await check('mobile landing menu works', async () => {
  await mobilePage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await mobilePage.getByRole('button', { name: 'Open menu' }).click();
  const menu = mobilePage.getByRole('navigation', { name: 'Landing mobile' });
  await menu.getByRole('link', { name: 'Sources' }).waitFor();
  await menu.locator('a[href="/dashboard"]').click();
  await mobilePage.waitForURL('**/dashboard');
});

// 12. No horizontal overflow at common widths.
for (const width of [375, 768, 1024, 1440]) {
  const probe = await browser.newContext({ viewport: { width, height: 900 } });
  const probePage = await probe.newPage();
  await probePage.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
  for (const [path] of [...NAV, ['/air', 'Air-quality explorer']]) {
    await check(`no horizontal overflow ${width}px ${path}`, async () => {
      await probePage.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
      await probePage.getByRole('heading', { level: 1 }).first().waitFor();
      const overflow = await probePage.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (overflow > 1) throw new Error(`overflows by ${overflow}px`);
    });
  }
  await probe.close();
}

await browser.close();

const failed = results.filter((item) => item.status === 'fail');
console.log(JSON.stringify({ total: results.length, passed: results.length - failed.length, failed, consoleErrors: errors }, null, 2));
process.exit(failed.length === 0 && errors.length === 0 ? 0 : 1);
