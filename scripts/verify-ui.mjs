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

// GDELT is answered with a fixture for the whole run so that pages which load
// headlines outside the dedicated news test do not depend on external DNS.
const gdeltMatcher = /api\.gdeltproject\.org\/api\/v2\/context\/context/;
let gdeltQuery = '';
let gdeltTimespan = '';
const gdeltHandler = (route) => {
  const url = new URL(route.request().url());
  gdeltQuery = url.searchParams.get('query') ?? '';
  gdeltTimespan = url.searchParams.get('timespan') ?? '';
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ articles: [{ url: 'https://news.example/energy', title: 'Fixture coverage result', seendate: '20261214T101500Z', domain: 'news.example', language: 'English', sourcecountry: 'United States', sentence: 'A provider matched this sentence.' }] }),
  });
};
await context.route(gdeltMatcher, gdeltHandler);

// The dashboard loads today's NASA APOD entry. Answer APOD with a fixture for
// the whole run so pages outside the NASA test do not depend on the external
// feed or on today's entry having been published. The NASA tests register a
// page-level handler that takes precedence and is unrouted afterwards.
const apodDefaultMatcher = /science\.nasa\.gov\/wp-json\/wp\/v2\/apod-basic\//;
const apodDefaultHandler = (route) => {
  const requested = new URL(route.request().url()).pathname.split('/').at(-1) ?? '';
  const date = /^\d{6}$/.test(requested) ? `20${requested.slice(0, 2)}-${requested.slice(2, 4)}-${requested.slice(4, 6)}` : '2026-12-14';
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([{ date, title: 'Fixture APOD entry', permalink: 'https://apod.nasa.gov/apod/astropix.html', media_type: 'image', explanation: 'Fixture entry for deterministic UI checks.', credit: 'Fixture astronomer', url: '/demo-apod.svg', hdurl: '/demo-apod.svg' }]),
  });
};
await context.route(apodDefaultMatcher, apodDefaultHandler);
// Video fixtures point here; answer them so the media element does not log a DNS error.
await context.route('https://images.example/apod.mp4', (route) => route.fulfill({ status: 200, contentType: 'video/mp4', body: Buffer.from('') }));

// Start from clean local data now that provider fixtures are active.
await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => window.localStorage.clear());

const errors = [];
const failedRequests = [];
let expectedMockProviderErrors = false;
page.on('pageerror', (error) => errors.push(error.message));
page.on('requestfailed', (request) => {
  failedRequests.push(`${request.failure()?.errorText ?? 'failed'} ${request.url()}`);
});
page.on('console', (message) => {
  if (message.type() !== 'error') return;
  const text = message.text();
  const source = message.location()?.url ?? '';
  // Tile-provider noise is not an application error; record it separately.
  if (source.includes('tile.openstreetmap.org') || text.includes('tile')) return;
  if (expectedMockProviderErrors && text.includes('503')) return;
  errors.push(text);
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
  ['/', 'One world. One signal.'],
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

await check('landing section anchors and footer legal links navigate', async () => {
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  const nav = page.getByRole('navigation', { name: 'Landing' });
  for (const [label, target] of [['Platform', 'platform'], ['Sources', 'sources'], ['Data standard', 'standard']]) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await page.waitForURL(`**/#${target}`);
    await page.locator(`#${target}`).waitFor();
  }
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
  await page.waitForURL('**/privacy');
  await page.getByRole('heading', { level: 1, name: 'Privacy policy' }).waitFor();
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

await check('search traps keyboard focus and restores its trigger', async () => {
  const trigger = page.getByRole('button', { name: 'Open global search' });
  await trigger.click();
  const input = page.getByLabel('Search AtlasPulse');
  await input.waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Search AtlasPulse');
  await page.keyboard.press('Shift+Tab');
  const trapped = await page.evaluate(() => {
    const active = document.activeElement;
    return active !== null && active.getAttribute('aria-label') !== 'Search AtlasPulse' && !!active.closest('[role="dialog"][aria-label="Global search"]');
  });
  if (!trapped) throw new Error('Shift+Tab escaped the search dialog');
  await page.keyboard.press('Tab');
  if (!(await input.evaluate((element) => element === document.activeElement))) throw new Error('Tab did not wrap to search input');
  await page.keyboard.press('Escape');
  await page.getByRole('dialog', { name: 'Global search' }).waitFor({ state: 'detached' });
  if (!(await trigger.evaluate((element) => element === document.activeElement))) throw new Error('focus did not return to the search trigger');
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

await check('saved-place filter, edit and clear-filter actions', async () => {
  await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });
  await page.getByLabel('Filter saved places').fill('Second Place');
  await page.getByText('Second Place').first().waitFor();
  if (await page.locator('ul li').filter({ hasText: 'Test Harbour' }).count()) throw new Error('saved-place filter left an unrelated row visible');
  await page.getByLabel('Filter saved places').fill('');
  await page.getByRole('button', { name: 'Edit Test Harbour' }).click();
  await page.getByLabel('Note').fill('Edited during interaction audit');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Edited during interaction audit').waitFor();
  await page.getByLabel('Filter saved places').fill('missing-place-probe');
  await page.getByRole('button', { name: 'Clear filter' }).click();
  if (await page.getByLabel('Filter saved places').inputValue()) throw new Error('clear filter did not reset the query');
});

await check('dashboard globe renders, zooms and rotates with the keyboard', async () => {
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  const canvas = page.locator('canvas[aria-label^="Interactive Earth globe"]');
  await canvas.waitFor();
  await page.getByRole('button', { name: 'Zoom in globe' }).click();
  await page.getByRole('button', { name: 'Zoom out globe' }).click();
  await page.getByRole('button', { name: 'Reset globe view' }).click();
  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  await page.getByText('Earth observation').first().waitFor();
});

await check('duplicate saved location is rejected with a clear message', async () => {
  await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Add location' }).click();
  await page.getByLabel('Display name').fill('Test Harbour');
  await page.getByLabel('Latitude').fill('51.5');
  await page.getByLabel('Longitude').fill('-0.12');
  await page.getByRole('button', { name: 'Save location' }).click();
  await page.getByText(/already exists/i).first().waitFor();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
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

const weatherMatcher = /api\.open-meteo\.com\/v1\/forecast/;
const weatherHandler = (route) => route.fulfill({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({
    timezone: 'Europe/London',
    current: { time: '2026-12-14T10:00', temperature_2m: 9, apparent_temperature: 7, relative_humidity_2m: 80, wind_speed_10m: 12, precipitation: 0, weather_code: 3 },
    current_units: { temperature_2m: '°C', wind_speed_10m: 'km/h', precipitation: 'mm' },
    hourly: { time: ['2026-12-14T10:00'], temperature_2m: [9], precipitation_probability: [10], weather_code: [3] },
    daily: { time: ['2026-12-14'], weather_code: [3], temperature_2m_max: [10], temperature_2m_min: [5], precipitation_sum: [1], sunrise: ['2026-12-14T08:00'], sunset: ['2026-12-14T16:00'] },
  }),
});
await page.route(weatherMatcher, weatherHandler);
await check('weather uses provider data and converts the saved temperature preference', async () => {
  await page.getByRole('link', { name: 'Weather', exact: true }).first().click();
  await page.waitForURL('**/weather');
  await page.getByText('Overcast').first().waitFor();
  let text = await page.locator('main').innerText();
  if (!/9\.0\s+°C/.test(text)) throw new Error(`provider temperature was not rendered in Celsius: ${JSON.stringify(text.slice(0, 900))}`);
  if (await page.getByText('Overcast', { exact: true }).count() < 2) throw new Error('condition metric did not render the weather-code label');
  await page.getByRole('img', { name: 'Hourly temperature for Test Harbour' }).waitFor();
  await page.getByRole('button', { name: '°F' }).click();
  text = await page.locator('main').innerText();
  if (!/48\.2\s+°F/.test(text)) throw new Error(`temperature preference did not convert the provider value: ${JSON.stringify(text.slice(0, 900))}`);
});
await page.unroute(weatherMatcher, weatherHandler);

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

const geocodingMatcher = /geocoding-api\.open-meteo\.com\/v1\/search/;
const geocodingHandler = (route) => route.fulfill({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({ results: [{ id: 1, name: 'Oslo', latitude: 59.9139, longitude: 10.7522, country: 'Norway', country_code: 'NO', admin1: 'Oslo', population: 709_000 }] }),
});
await page.route(geocodingMatcher, geocodingHandler);
await check('place search fills validated coordinates', async () => {
  await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Add location' }).click();
  await page.getByLabel('Display name').fill('Oslo probe');
  await page.getByLabel('City or place').fill('Oslo');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: /Oslo, Oslo, Norway/ }).click();
  if (await page.getByLabel('Latitude').inputValue() !== '59.9139') throw new Error('latitude was not filled from the selected result');
  if (await page.getByLabel('Longitude').inputValue() !== '10.7522') throw new Error('longitude was not filled from the selected result');
  await page.getByRole('button', { name: 'Save location' }).click();
  await page.getByText('Oslo probe').first().waitFor();
  await page.getByRole('button', { name: 'Remove Oslo probe' }).click();
});
await page.unroute(geocodingMatcher, geocodingHandler);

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
  await page.getByText(/reference rate is not available|reference rate dated/i).first().waitFor();
});

await check('currency swap changes both pair selectors without submitting', async () => {
  await page.getByRole('button', { name: 'Swap currencies' }).click();
  if (await page.getByLabel('From', { exact: true }).inputValue() !== 'USD') throw new Error('base currency did not swap');
  if (await page.getByLabel('To', { exact: true }).inputValue() !== 'EUR') throw new Error('quote currency did not swap');
});

const quakePreferenceMatcher = /earthquake\.usgs\.gov\/fdsnws\/event\/1\/query/;
const quakePreferenceHandler = (route) => route.fulfill({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({ type: 'FeatureCollection', features: [{ id: 'prefs-probe-1', properties: { time: Date.now(), mag: 3.1, place: 'Preference Probe', tsunami: 0, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/prefs-probe-1' }, geometry: { coordinates: [0, 0, 10] } }] }),
});
await page.route(quakePreferenceMatcher, quakePreferenceHandler);
await check('distance, phase-label and reduced-motion preferences apply and persist', async () => {
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Miles' }).click();
  await page.getByRole('switch', { name: 'Show widget status labels' }).click();
  await page.getByRole('switch', { name: 'Reduce animated detail' }).click();
  await page.waitForFunction(() => document.documentElement.dataset.reducedData === 'true');
  const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem('atlaspulse.preferences')));
  if (stored.distanceUnit !== 'mi' || stored.showPhaseBadges !== false || stored.reducedData !== true) {
    throw new Error(`preference values were not persisted: ${JSON.stringify(stored)}`);
  }
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  if (await page.getByText('Active', { exact: true }).count()) throw new Error('phase labels remain visible after disabling them');
  if (await page.evaluate(() => document.documentElement.dataset.reducedData) !== 'true') throw new Error('reduced-motion preference did not apply after navigation');
  await page.goto(`${BASE}/earthquakes`, { waitUntil: 'networkidle' });
  await page.getByText('6.2 mi').first().waitFor();
});
await page.unroute(quakePreferenceMatcher, quakePreferenceHandler);

const frankfurterMatcher = /api\.frankfurter\.dev\/v2\//;
const frankfurterHandler = (route) => {
  const url = new URL(route.request().url());
  const date = '2026-12-14';
  const source = { key: 'ECB', date, rate: 1.25 };
  if (url.pathname.includes('/rate/')) {
    const path = url.pathname.split('/');
    const base = path.at(-2);
    const quote = path.at(-1);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ date, base, quote, rate: 1.25, providers: [source] }) });
  }
  const base = url.searchParams.get('base') ?? 'EUR';
  const quotes = (url.searchParams.get('quotes') ?? 'USD').split(',').filter((quote) => quote !== base);
  const rows = quotes.map((quote) => ({ date, base, quote, rate: 1.25, providers: [source] }));
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
};
await page.route(frankfurterMatcher, frankfurterHandler);
await check('currency converts from provider rate and exposes contributor details', async () => {
  await page.goto(`${BASE}/currency`, { waitUntil: 'networkidle' });
  await page.getByLabel('From', { exact: true }).selectOption('GBP');
  await page.getByLabel('To', { exact: true }).selectOption('JPY');
  await page.getByLabel('Amount').fill('100');
  await page.getByRole('button', { name: 'Convert' }).click();
  await page.getByText('125JPY', { exact: true }).waitFor();
  const text = await page.locator('main').innerText();
  if (!text.includes('1.25 JPY per GBP')) throw new Error('conversion did not use the returned reference rate');
  await page.getByText('Rate contributors (1)').click();
  await page.getByText('ECB', { exact: true }).waitFor();
  await page.getByRole('img', { name: 'Thirty-day GBP to JPY reference exchange rate' }).waitFor();
});
await page.unroute(frankfurterMatcher, frankfurterHandler);

// 8. Dashboard layout controls.
await check('dashboard widget hide persists', async () => {
  await page.goto(`${BASE}/my-dashboard`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Customise layout' }).click();
  await page.getByRole('button', { name: 'Hide', exact: true }).first().click();
  await page.waitForTimeout(200);
  const stored = await page.evaluate(() => window.localStorage.getItem('atlaspulse.dashboard-widgets'));
  if (!stored || !JSON.parse(stored).hidden.length) throw new Error('hidden widget was not stored');
});

await check('dashboard move and finish-customising actions persist widget order', async () => {
  await page.goto(`${BASE}/my-dashboard`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Customise layout' }).click();
  await page.getByRole('button', { name: 'Move Global news down' }).click();
  await page.waitForFunction(() => {
    const stored = JSON.parse(window.localStorage.getItem('atlaspulse.dashboard-widgets') ?? '{}');
    return stored.order?.[1] === 'quakes' && stored.order?.[2] === 'news';
  });
  await page.getByRole('button', { name: 'Finish customising' }).click();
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

await check('news rejects malformed country and domain filters', async () => {
  await page.goto(`${BASE}/news`, { waitUntil: 'networkidle' });
  await page.getByLabel('Country').fill('U');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByText(/country must be a two-letter ISO code/i).waitFor();
  await page.getByLabel('Country').fill('DE');
  await page.getByLabel('Domain').fill('reuters.com/news');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByText(/enter a domain such as reuters.com/i).waitFor();
});

await check('news search submits query and provider filters', async () => {
  await page.goto(`${BASE}/news`, { waitUntil: 'networkidle' });
  await page.getByLabel('Search coverage').fill('energy security');
  await page.getByLabel('Country').fill('US');
  await page.getByLabel('Domain').fill('reuters.com');
  await page.getByLabel('Window').selectOption('7d');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('link', { name: 'Fixture coverage result' }).waitFor();
  if (!gdeltQuery.includes('energy security') || !gdeltQuery.includes('sourcecountry:US') || !gdeltQuery.includes('domain:reuters.com')) {
    throw new Error(`provider query did not include submitted filters: ${gdeltQuery}`);
  }
  if (gdeltTimespan !== '7d') throw new Error(`time window was not submitted: ${gdeltTimespan}`);
  const countLabel = await page.getByText(/\d+ results/).first().textContent();
  if (countLabel?.includes('$')) throw new Error(`unexpected currency prefix in result count: ${countLabel}`);
  await page.getByRole('button', { name: 'Clear search' }).click();
  if (await page.getByLabel('Country').inputValue()) throw new Error('clear search did not reset the country filter');
  await page.getByRole('tab', { name: 'Climate' }).click();
  await page.getByRole('link', { name: 'Fixture coverage result' }).waitFor();
  if (!/climate/i.test(gdeltQuery)) throw new Error(`topic tab did not update the GDELT query: ${gdeltQuery}`);
});

await check('country explorer explains its secure key requirement without a dead search', async () => {
  await page.goto(`${BASE}/countries`, { waitUntil: 'networkidle' });
  await page.getByText('Server key required').first().waitFor();
  if (await page.getByLabel('Search countries').count()) throw new Error('country search is shown without a connected dataset');
  await page.getByText(/country search can run/i).waitFor();
});

const apodMatcher = /science\.nasa\.gov\/wp-json\/wp\/v2\/apod-basic\//;
let requestedApodDate = '';
let retryApodRequests = 0;
const apodHandler = (route) => {
  const url = new URL(route.request().url());
  requestedApodDate = url.pathname.split('/').at(-1) ?? '';
  if (requestedApodDate === '261212') {
    retryApodRequests += 1;
    if (retryApodRequests < 3) return route.fulfill({ status: 503, body: 'temporary provider failure' });
  }
  if (requestedApodDate === '261215') {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ date: '2026-12-15', title: 'Resolved image entry', permalink: 'https://apod.nasa.gov/apod/ap261215.html', media_type: 'image', explanation: 'An image entry.', credit: 'Example astronomer', url: 'https://science.nasa.gov/image-article/demo-page/', hdurl: 'https://images.example/hd-sky.jpg', basic_html: '<meta property="og:image" content="https://images.example/og.jpg">' }),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([{ date: `20${requestedApodDate.slice(0, 2)}-${requestedApodDate.slice(2, 4)}-${requestedApodDate.slice(4, 6)}`, title: requestedApodDate === '261212' ? 'Recovered APOD entry' : 'Historical sky entry', permalink: 'https://apod.nasa.gov/apod/ap261213.html', media_type: 'video', explanation: 'A dated astronomy entry.', credit: 'Example astronomer', url: 'https://images.example/apod.mp4' }]),
  });
};
await page.route(apodMatcher, apodHandler);
await check('space date search requests the selected NASA entry', async () => {
  await page.goto(`${BASE}/space`, { waitUntil: 'networkidle' });
  await page.getByLabel('Picture date').fill('2026-12-13');
  await page.getByRole('button', { name: 'Load date' }).click();
  await page.getByText('Historical sky entry').waitFor();
  if (requestedApodDate !== '261213') throw new Error(`NASA request used the wrong date: ${requestedApodDate}`);
  await page.getByText('Example astronomer').first().waitFor();
});

await page.route('https://images.example/hd-sky.jpg', (route) => route.fulfill({
  status: 200,
  contentType: 'image/png',
  body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z1ZkAAAAASUVORK5CYII=', 'base64'),
}));
await check('space renders the resolved hdurl image, not the article page url', async () => {
  await page.goto(`${BASE}/space`, { waitUntil: 'networkidle' });
  await page.getByLabel('Picture date').fill('2026-12-15');
  await page.getByRole('button', { name: 'Load date' }).click();
  const image = page.locator('img[src="https://images.example/hd-sky.jpg"]');
  await image.waitFor();
  if (await page.locator('img[src*="image-article"]').count()) throw new Error('space used the article page as an image');
});
await page.unroute('https://images.example/hd-sky.jpg');

await check('NASA provider failures show an error and manual retry recovers', async () => {
  expectedMockProviderErrors = true;
  try {
    await page.getByLabel('Picture date').fill('2026-12-12');
    await page.getByRole('button', { name: 'Load date' }).click();
    await page.getByRole('button', { name: 'Retry' }).waitFor();
    if (retryApodRequests !== 2) throw new Error(`expected one bounded retry before the error state, got ${retryApodRequests} requests`);
    await page.getByRole('button', { name: 'Retry' }).click();
    await page.getByText('Recovered APOD entry').waitFor();
    if (retryApodRequests !== 3) throw new Error(`manual retry did not issue a fresh request, got ${retryApodRequests} requests`);
  } finally {
    expectedMockProviderErrors = false;
  }
});
await page.unroute(apodMatcher, apodHandler);

await check('AtlasPulse Intelligence demo mode answers with labelled facts and sources', async () => {
  await page.goto(`${BASE}/assistant`, { waitUntil: 'networkidle' });
  await page.getByText('AtlasPulse Intelligence Demo Mode').first().waitFor();
  await page.getByText('Demo mode — answers use the built-in sample dataset').waitFor();
  await page.getByRole('button', { name: 'Explain the strongest earthquake this week' }).first().click();
  await page.getByText('Demo answer').first().waitFor();
  await page.getByText(/No AI model was called/i).first().waitFor();
  await page.getByText(/magnitude 6\.1/i).first().waitFor();
  await page.getByText('Verified facts in the dataset').first().waitFor();
  await page.getByText('Sources').first().waitFor();
  await page.getByText('Demonstration briefing').first().waitFor();
});

await check('assistant composer sends a question and supports a follow-up', async () => {
  await page.goto(`${BASE}/assistant`, { waitUntil: 'networkidle' });
  await page.getByLabel('Your question').fill('What changed in the currency reference rates?');
  await page.getByRole('button', { name: 'Send' }).click();
  await page.getByText(/1 EUR = .* USD/).first().waitFor();
  await page.getByRole('button', { name: 'New conversation' }).click();
  await page.getByText('AtlasPulse Intelligence', { exact: true }).first().waitFor();
});

const quakeFilterMatcher = /earthquake\.usgs\.gov\/fdsnws\/event\/1\/query/;
let requestedMinimumMagnitude = '';
const fixtureQuakes = [
  { id: 'filter-chile', time: Date.now(), mag: 3.2, place: 'Chile', tsunami: 0, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/filter-chile', coordinates: [-70, -30, 10] },
  { id: 'filter-japan', time: Date.now() - 20_000, mag: 5.1, place: 'Japan', tsunami: 1, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/filter-japan', coordinates: [140, 36, 20] },
  { id: 'filter-alaska', time: Date.now() - 30_000, mag: 4.7, place: 'Alaska', tsunami: 0, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/filter-alaska', coordinates: [-150, 60, 30] },
];
const quakeFilterHandler = (route) => {
  const url = new URL(route.request().url());
  requestedMinimumMagnitude = url.searchParams.get('minmagnitude') ?? '';
  const minimum = Number(requestedMinimumMagnitude);
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ type: 'FeatureCollection', features: fixtureQuakes.filter((event) => event.mag >= minimum).map((event) => ({ id: event.id, properties: { time: event.time, mag: event.mag, place: event.place, tsunami: event.tsunami, url: event.url }, geometry: { coordinates: event.coordinates } })) }),
  });
};
await page.route(quakeFilterMatcher, quakeFilterHandler);
await check('earthquake time, magnitude, place, sorting and reset affect real results', async () => {
  await page.goto(`${BASE}/earthquakes`, { waitUntil: 'networkidle' });
  await page.getByLabel('Window').selectOption('7d');
  await page.getByLabel('Minimum magnitude').selectOption('4.5');
  await page.getByText('Japan').first().waitFor();
  if (await page.locator('table tbody tr').count() !== 2) throw new Error('minimum-magnitude filter did not remove the small event');
  if (requestedMinimumMagnitude !== '4.5') throw new Error(`USGS did not receive minmagnitude=4.5: ${requestedMinimumMagnitude}`);
  await page.getByLabel('Place contains').fill('Chile');
  await page.getByText('No events match this place').waitFor();
  await page.getByLabel('Minimum magnitude').selectOption('0');
  await page.getByLabel('Place contains').fill('');
  await page.getByLabel('Sort by').selectOption('strongest');
  const firstRow = await page.locator('table tbody tr').first().innerText();
  if (!firstRow.includes('Japan')) throw new Error(`strongest-first sort did not reorder the events: ${firstRow}`);
  await page.getByRole('button', { name: 'Reset' }).click();
  if (await page.getByLabel('Window').inputValue() !== '24h') throw new Error('reset did not restore the default window');
  await page.getByRole('row').filter({ hasText: 'Chile' }).waitFor();
  await page.getByRole('img', { name: 'Earthquake count by magnitude band' }).waitFor();
  if (requestedMinimumMagnitude !== '2.5') throw new Error(`reset did not restore the default USGS magnitude: ${requestedMinimumMagnitude}`);
});
await page.unroute(quakeFilterMatcher, quakeFilterHandler);

// 10. Map: add a place through the map page and fly to it.
await check('map adds a place and lists it', async () => {
  await page.goto(`${BASE}/map`, { waitUntil: 'networkidle' });
  await addLocation('Map Point', '48.85', '2.35', 'Add a place');
  await page.getByText('Map Point').first().waitFor();
  const markerCount = await page.getByText(/Places: \d+/).first().textContent();
  if (!markerCount || !/Places: [1-9]/.test(markerCount)) throw new Error(`place count not updated: ${markerCount}`);
  const row = page.locator('aside li').filter({ hasText: 'Map Point' }).first();
  await row.locator('button').first().click();
  await page.waitForFunction(() => {
    const state = JSON.parse(window.localStorage.getItem('atlaspulse.saved-locations') ?? '{}');
    return state.selectedId === state.items?.find((item) => item.label === 'Map Point')?.id;
  });
  // Selecting a place flies the map to zoom 6. Let that animation finish so the
  // zoom-control check measures a settled map.
  await page.waitForTimeout(1000);
  await row.getByRole('button', { name: 'Set Map Point as default' }).click();
  await page.waitForFunction(() => {
    const state = JSON.parse(window.localStorage.getItem('atlaspulse.saved-locations') ?? '{}');
    return state.defaultId === state.items?.find((item) => item.label === 'Map Point')?.id;
  });
  await row.getByRole('button', { name: 'Remove Map Point' }).click();
  await page.getByText('Map Point').waitFor({ state: 'detached' });
});

await check('Leaflet zoom controls change the map tile zoom', async () => {
  // Wait until the fly-to animation from the previous test has settled.
  await page.waitForTimeout(400);
  const firstTile = page.locator('.leaflet-tile').first();
  await firstTile.waitFor();
  const beforeUrl = await firstTile.getAttribute('src');
  if (!beforeUrl) throw new Error('no map tile URL was rendered');
  const zoomFromUrl = (url) => new URL(url).pathname.split('/').filter(Boolean)[0];
  const beforeZoom = zoomFromUrl(beforeUrl);
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.waitForFunction((zoom) => Array.from(document.querySelectorAll('.leaflet-tile')).some((tile) => {
    const level = new URL(tile.src).pathname.split('/').filter(Boolean)[0];
    return Number(level) === Number(zoom) + 1;
  }), beforeZoom);
  await page.getByRole('button', { name: 'Zoom out' }).click();
  await page.waitForFunction((zoom) => Array.from(document.querySelectorAll('.leaflet-tile')).some((tile) => {
    const level = new URL(tile.src).pathname.split('/').filter(Boolean)[0];
    return level === zoom;
  }), beforeZoom);
});

const usgsMatcher = /earthquake\.usgs\.gov\/fdsnws\/event\/1\/query/;
const usgsHandler = (route) => route.fulfill({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({ type: 'FeatureCollection', features: [{ id: 'map-probe-1', properties: { time: Date.now(), mag: 5.4, place: 'North of Sumatra', tsunami: 0, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/map-probe-1' }, geometry: { coordinates: [96, 3, 10] } }] }),
});
await page.route(usgsMatcher, usgsHandler);
await check('earthquake map layer fetches and draws USGS events', async () => {
  await page.goto(`${BASE}/map`, { waitUntil: 'networkidle' });
  await page.getByRole('switch', { name: 'Show earthquake markers' }).click();
  await page.waitForURL(/layer=earthquakes/);
  await page.getByText(/1 USGS events shown/).waitFor();
  await page.getByLabel('Magnitude 5.4 earthquake, North of Sumatra').waitFor();
  await page.getByRole('switch', { name: 'Show earthquake markers' }).click();
  await page.waitForURL(/\/map$/);
});
await page.unroute(usgsMatcher, usgsHandler);

await check('offline demo mode labels sample data across pages and turns off again', async () => {
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
  await page.getByRole('switch', { name: 'Offline demo mode' }).click();
  await page.getByText('Demo mode is on').first().waitFor();
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  await page.getByText(/Demo mode is on\./).first().waitFor();
  await page.getByText('Demo dataset active').waitFor();
  await page.goto(`${BASE}/countries`, { waitUntil: 'networkidle' });
  await page.getByLabel('Search countries').fill('India');
  await page.getByRole('button', { name: /India/ }).first().click();
  await page.getByText('Demo profile').first().waitFor();
  await page.getByText(/3,287,263/).first().waitFor();
  await page.goto(`${BASE}/weather`, { waitUntil: 'networkidle' });
  await page.getByText('Demo dataset').first().waitFor();
  await page.getByText('Local time').waitFor();
  await page.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
  await page.getByText('Demo data', { exact: true }).first().waitFor();
  await page.getByText('Demo data notice').waitFor();
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
  await page.getByRole('switch', { name: 'Offline demo mode' }).click();
  await page.getByText('Live mode').first().waitFor();
});

await check('reset all local data requires confirmation and can be cancelled', async () => {
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reset all local data' }).click();
  await page.getByRole('dialog', { name: 'Reset all local data?' }).waitFor();
  await page.getByRole('button', { name: 'Cancel' }).click();
  const stored = await page.evaluate(() => window.localStorage.getItem('atlaspulse.saved-locations'));
  if (!stored || !JSON.parse(stored).items.some((item) => item.label === 'Test Harbour')) throw new Error('cancelled reset changed saved data');
});

await check('settings reset defaults and clear search history affect only their state', async () => {
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Control+k');
  await page.getByLabel('Search AtlasPulse').fill('currency');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/currency');
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
  const recentKey = await page.evaluate(() => Object.keys(window.localStorage).find((key) => key === 'atlaspulse.recent-searches') ?? null);
  if (!recentKey || !JSON.parse(await page.evaluate((key) => window.localStorage.getItem(key), recentKey) ?? '[]').length) {
    throw new Error('command palette did not persist its recent search');
  }
  await page.getByRole('button', { name: 'Reset to defaults' }).click();
  const preferences = await page.evaluate(() => JSON.parse(window.localStorage.getItem('atlaspulse.preferences') ?? '{}'));
  if (preferences.distanceUnit !== 'km' || preferences.temperatureUnit !== 'celsius' || !preferences.showPhaseBadges || preferences.reducedData) {
    throw new Error(`preference reset did not restore defaults: ${JSON.stringify(preferences)}`);
  }
  await page.getByRole('button', { name: 'Clear search history' }).click();
  if (await page.evaluate((key) => window.localStorage.getItem(key), recentKey) !== null) throw new Error('clear search history left recent searches stored');
  const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem('atlaspulse.saved-locations') ?? '{}'));
  if (!saved.items?.some((item) => item.label === 'Test Harbour')) throw new Error('clearing search history changed saved locations');
});

await check('confirmed reset clears application preferences', async () => {
  await page.getByRole('button', { name: 'Reset all local data' }).click();
  await page.getByRole('button', { name: 'Reset local data' }).click();
  await page.waitForTimeout(300);
  const remaining = await page.evaluate(() => Object.keys(window.localStorage).filter((key) => key.startsWith('atlaspulse.')));
  if (remaining.length) throw new Error(`application data remains: ${remaining.join(', ')}`);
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
  // The layout sweep must not depend on external DNS: answer GDELT with the fixture.
  await probePage.route(gdeltMatcher, gdeltHandler);
  await probePage.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
  for (const [path] of URLS) {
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
console.log(JSON.stringify({ total: results.length, passed: results.length - failed.length, failed, consoleErrors: errors, failedRequests }, null, 2));
process.exit(failed.length === 0 && errors.length === 0 ? 0 : 1);
