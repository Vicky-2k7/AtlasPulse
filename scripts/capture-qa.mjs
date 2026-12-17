import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

/**
 * Capture live-mode QA screenshots that demonstrate the location search,
 * modeled air-quality estimate and live country explorer. It uses the real
 * public providers (no fixtures) and writes to docs/screenshots/qa/.
 */
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const OUT = 'docs/screenshots/qa';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const report = { focusHeld: true, screenshots: [], errors: [] };
page.on('pageerror', (error) => report.errors.push(error.message));

await page.goto(`${BASE}/saved`, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => window.localStorage.clear());
await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle' });

await page.getByRole('button', { name: 'Add location' }).first().click();
const cityInput = page.getByLabel('City or place');
await cityInput.click();
for (const character of 'Hyderabad') {
  await cityInput.press(character);
  await page.waitForTimeout(70);
  if ((await page.evaluate(() => document.activeElement?.id)) !== 'location-place') {
    report.focusHeld = false;
    break;
  }
}
await page.getByRole('option', { name: /Hyderabad, Telangana, India/ }).first().waitFor({ timeout: 15000 });
if ((await page.evaluate(() => document.activeElement?.id)) !== 'location-place') report.focusHeld = false;
await page.screenshot({ path: `${OUT}/01-location-suggestions.png` });
report.screenshots.push('01-location-suggestions.png');

await page.getByRole('option', { name: /Hyderabad, Telangana, India/ }).first().click();
report.resolved = {
  latitude: await page.getByLabel('Latitude').inputValue(),
  longitude: await page.getByLabel('Longitude').inputValue(),
  timezoneVisible: await page.getByText(/Timezone: Asia\/Kolkata/).isVisible(),
};
await page.screenshot({ path: `${OUT}/02-location-resolved.png` });
report.screenshots.push('02-location-resolved.png');

await page.getByRole('button', { name: 'Save location' }).click();
await page.getByRole('button', { name: 'Remove Hyderabad' }).waitFor();
await page.screenshot({ path: `${OUT}/03-saved-locations.png` });
report.screenshots.push('03-saved-locations.png');

await page.goto(`${BASE}/weather`, { waitUntil: 'networkidle' });
await page.getByText('Hyderabad').first().waitFor();
await page.screenshot({ path: `${OUT}/04-weather-live.png` });
report.screenshots.push('04-weather-live.png');

await page.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
await page.getByText('Modeled estimate, not a station measurement.').waitFor();
await page.getByText('Ground-station measurements').first().waitFor();
await page.screenshot({ path: `${OUT}/05-air-quality-modeled.png`, fullPage: true });
report.screenshots.push('05-air-quality-modeled.png');

await page.goto(`${BASE}/countries`, { waitUntil: 'networkidle' });
await page.getByText('Live dataset').first().waitFor({ timeout: 15000 });
await page.getByLabel('Search countries').fill('India');
await page.getByRole('heading', { name: /India/ }).first().waitFor();
await page.screenshot({ path: `${OUT}/06-countries-live.png`, fullPage: true });
report.screenshots.push('06-countries-live.png');

await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
await page.getByText('Hyderabad').first().waitFor();
await page.screenshot({ path: `${OUT}/07-dashboard-live.png` });
report.screenshots.push('07-dashboard-live.png');

const storage = await context.storageState();
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: storage });
const mobilePage = await mobile.newPage();
await mobilePage.goto(`${BASE}/air`, { waitUntil: 'networkidle' });
await mobilePage.getByText('Modeled estimate, not a station measurement.').waitFor();
await mobilePage.screenshot({ path: `${OUT}/08-mobile-air-quality.png`, fullPage: true });
report.screenshots.push('08-mobile-air-quality.png');
await mobile.close();

await browser.close();
console.log(JSON.stringify(report, null, 2));
if (!report.focusHeld || report.resolved?.latitude !== '17.38405' || !report.resolved?.timezoneVisible) {
  process.exit(1);
}
