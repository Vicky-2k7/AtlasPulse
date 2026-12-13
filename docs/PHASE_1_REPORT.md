# Phase 1 report — frontend foundation and usability pass

Date: 2026-12-13 · Version 0.3.0 · Status: complete, awaiting approval

Phase 2 has not started. There is no backend, database, authentication or provider call in this build.

## 1. Problems found

1. The air-quality page had no way to add a place. The saved-place select was empty, station search was
   disabled, and the page offered no next step.
2. The selected place was not stored. Every page reset to the first saved place.
3. The add dialog accepted only a label and coordinates. There was no place name, note, edit or default.
4. Several controls looked functional but did nothing: station search, news "More filters", country
   compare, earthquake "Apply", map overlay switches, profile sign-in, export and delete, space permalink.
5. Disabled inputs and buttons appeared on news, countries and profile pages with no explanation of what
   would enable them.
6. The switch knob rendered outside its track on the personal dashboard and settings.
7. Air quality, countries and saved locations had large empty areas and repeated card shapes.
8. The header looked like it crossed the content in screenshots.
9. The landing page had no navigation on mobile.
10. The selected location was repeated as a dead end on the map and the weather page had a second,
    inconsistent coordinate form.

## 2. Changes implemented

### Location management

- One store (`src/features/saved/useSavedLocations.ts`) with `{version, items, defaultId, selectedId}`,
  migration from the old array, and a change event that keeps every open surface in sync.
- `LocationDialog` for add and edit: display name, optional city or place text, optional latitude and
  longitude, optional note. Validation is pure and tested.
- `LocationToolbar`: selector, saved count, default state, add and manage actions. Used by air quality
  and weather.
- Saved locations page: use, default, edit, remove, remove all with confirmation, filter, empty states.
- Works with no API key. Copy states clearly that saving, geocoding and readings are separate steps.

### Air quality

- Header: title, provider badges, current place, manage and add actions.
- Toolbar: selector, add, manage.
- Main: station overview with search radius, nearest station and distance; PM2.5 and PM10 panels; last
  measurement strip; nearby stations table; 24-hour history frames.
- Sidebar: data chain with three separate statuses, how to read, freshness, coverage, provider.
- Two honest empty states: no place at all, and a place without coordinates.

### Dead controls

| Page | Before | Now |
| --- | --- | --- |
| Air | Disabled station field and button | Removed; provider explanation |
| News | Disabled "More filters" and inputs | Removed; filter list with Phase 3 badge |
| Countries | Disabled compare button and selects | Reset button; Phase 3 panel |
| Earthquakes | Disabled Apply | Live filters and a working Reset |
| Map | Three disabled overlay switches | Labelled overlay list |
| Profile | Disabled sign-in, export, delete | Phase 2 badges, no dead button |
| Space | Disabled permalink button | Labelled note |
| Weather | Second coordinate form | Shared dialog only |

The full element-by-element record is in [qa/interaction-audit.md](qa/interaction-audit.md).

### Visual and layout

- Asymmetric air-quality layout with a station overview strip, two pollutant panels, a data table and a
  five-part sidebar, so the page does not read as one repeated card.
- Map workspace: larger map, lighter dark tiles, overlay panel, place list with default and remove.
- Cards in the country, currency, map, settings and dashboard layouts use `items-start` so they no longer
  stretch to a neighbour's height.
- Buttons keep one height per size; row actions use the small ghost size.
- Screenshots switched to viewport capture. The header overlap was a capture artefact; element boxes
  show the header at the top of the main column and content below it.

## 3. Location management test results

| Requirement | Result |
| --- | --- |
| Add a location with coordinates | Pass |
| Add a location with a name only | Pass |
| Location appears in the selector | Pass |
| Survives refresh | Pass |
| Survives route changes | Pass |
| Survives browser restart | Pass (Playwright closed the browser, relaunched the same profile, place still present) |
| Add multiple locations | Pass |
| Change the selected location | Pass |
| Delete a location | Pass |
| Default moves after delete | Pass |
| Set a default location | Pass |
| Manual coordinate validation | Pass: range, non-numeric, half pair, short name |
| Missing OpenAQ key does not block saving | Pass |
| No fabricated station or reading | Pass: named states only |

## 4. Responsive results

Checked widths: 375, 768, 1024, 1440 px.

| Area | Result |
| --- | --- |
| Dashboard and personal dashboard grid | 1 column, 2 columns, then sidebar; no gaps |
| Sidebar | Fixed at 1024 and up, drawer below |
| Header controls | Search collapses to an icon, profile label hidden on mobile |
| Forms and dialog | Full-width fields, dialog scrolls and fits inside the viewport |
| Tables | Horizontal scroll inside the card only |
| Location toolbar | Stacks, then rows at 768 |
| Air-quality action row | Stacked on mobile after the review fix |
| Horizontal overflow | 0 px on every route at every width |

## 5. Build and test results

| Check | Result |
| --- | --- |
| `tsc -b` | Pass |
| `eslint .` | Pass, 0 warnings |
| `vitest run` | 48 tests, 5 files, pass |
| `vite build` | Pass |
| `verify-ui.mjs` | 120 of 120 checks, 0 console errors |
| `capture.mjs` | 30 screenshots, no problems |

## 6. File structure

```
src/
  App.tsx, App.test.tsx, main.tsx, index.css
  assets/logo.svg
  components/
    brand/Logo.tsx
    dashboard/WidgetBlock.tsx
    layout/AppShell.tsx CommandPalette.tsx Footer.tsx LegalLayout.tsx MobileNav.tsx Sidebar.tsx Topbar.tsx
    map/MapCanvas.tsx
    ui/Badge Button Card ChartFrame DataTable Dialog Field Kbd Page Provenance States Switch Tabs
  data/nav.ts
  features/
    dashboard/widgets.ts
    locations/LocationDialog.tsx LocationToolbar.tsx locationForm.ts locationForm.test.ts
    preferences/usePreferences.ts
    saved/useSavedLocations.ts useSavedLocations.test.tsx
    search/searchIndex.ts searchIndex.test.ts useRecentSearches.ts
  hooks/useClock.ts
  lib/cn.ts env.ts format.ts storage.ts
  pages/About AirQuality Assistant Countries Currency Dashboard DevStates Earthquakes Landing
        MyDashboard News NotFound Privacy Profile SavedLocations Settings Space Terms Weather WorldMap
  theme/ThemeProvider.tsx ThemeProvider.test.tsx
scripts/capture.mjs verify-ui.mjs
docs/qa/interaction-audit.md verify-ui.json capture.json
docs/screenshots/*.png
```

## 7. Screenshots

`docs/screenshots/` contains 30 images. Key ones:

- 01 landing, 02 dashboard, 03 personal dashboard
- 08 map, 09 countries, 10 air quality with a location
- 13 profile, 15 settings
- 21 light theme, 22 mobile dashboard, 23 mobile menu
- 26 add-location dialog, 27 saved locations, 28 air quality with no location
- 29 mobile air quality, 30 mobile add-location dialog

## 8. Known limitations

- No accounts or server sync. Data lives in one browser profile.
- No provider data. Every panel shows its named not-connected state.
- City text is not geocoded. Coordinates are manual until Nominatim is integrated.
- The map shows only saved places; overlays need their providers.
- The assistant cannot answer; no model is configured.
- The name is not cleared for trademark use, and `atlaspulse.app` belongs to a third party.

## 9. Housekeeping check

Run before the Phase 1 close.

| Item | Result |
| --- | --- |
| Persistence after a real browser restart | Pass: Playwright closed the browser, relaunched the same profile, and the place was still on the air-quality page |
| Dead clickable controls | None in the product. Gallery button specimens are now labelled as static |
| Documentation | Version 0.3.0 in `package.json`, `package-lock.json`, app footer, settings, about and changelog |
| Temporary files | Removed `scripts/zoom.mjs`, the switch zoom image and the TypeScript build-info files; they are now ignored |
| Unused dependencies | Removed `recharts`; no source file imported it |
| GitHub readiness | `git init` on `main`, 125 files tracked, `.gitignore` and `.gitattributes` in place, no build output or local state tracked |
| Checks after cleanup | Typecheck, lint, 48 tests and build pass; 120 browser checks pass; 30 screenshots captured with no problems |

No commit was made and nothing was pushed.

## 10. Approval

Phase 1 is ready for review. Phase 2 will not start until the user approves this phase.
