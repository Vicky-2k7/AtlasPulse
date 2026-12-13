# Testing

Updated: 2026-12-13 · Phase 1

Phase 1 has no server, so the test suite covers the frontend: pure helpers, the location store, routing,
and the full interaction surface in a real browser. Provider, API and auth levels arrive with the phases
that create them.

## 1. Commands

```bash
npm run typecheck   # tsc -b, strict
npm run lint        # eslint . (zero warnings allowed)
npm run test        # vitest run
npm run build       # vite build
node scripts/verify-ui.mjs   # Playwright, needs the dev server
node scripts/capture.mjs     # screenshots, needs the dev server
```

`BASE_URL` overrides the default `http://127.0.0.1:5173`.

## 2. Current results

| Check | Result |
| --- | --- |
| TypeScript (`tsc -b`) | Pass, 0 errors |
| ESLint | Pass, 0 errors, 0 warnings |
| Vitest | 48 tests in 5 files, all pass |
| Production build | Pass; main 353 kB (110 kB gzip), map chunk 156 kB, air page 13 kB |
| Playwright UX suite | 120 checks pass, 0 console errors |
| Screenshots | 30 captured, no failed requests apart from ignored tile noise |

## 3. Unit and component tests

**`src/features/saved/useSavedLocations.test.tsx`** — coordinate validation; add and list; select a new
location; first location becomes default; switch selection and default; name-only location; delete a
location and move the selection; remove all; legacy array migration; update in place.

**`src/features/locations/locationForm.test.ts`** — name-only accepted; coordinate pair accepted; one
coordinate rejected; out-of-range rejected; non-numeric rejected; short name rejected; whitespace and
empty optionals normalised.

**`src/features/search/searchIndex.test.ts`** — page ranking, keyword match, saved-place match, empty query.

**`src/theme/ThemeProvider.test.tsx`** — default theme, toggle, persistence.

**`src/App.test.tsx`** — every route renders its own heading, plus the 404 and the state gallery.

## 4. Browser checks (`scripts/verify-ui.mjs`)

1. All 19 URLs return 200 and render the expected `h1`.
2. Every sidebar link navigates and renders its heading.
3. Landing CTA, theme toggle and persistence, command palette find and empty state.
4. Location flow: add with coordinates, reload persistence, add a second place without coordinates,
   persistence after a full browser restart (checked once with a persistent Playwright profile),
   air-quality hand-off, change the selection, survive navigation, set default, delete, default fallback,
   invalid coordinate error, no dead station-search control.
5. Currency validation and named result state.
6. Dashboard hide and reset.
7. News window filter; country search and reset.
8. Map add-a-place and marker count.
9. Mobile drawer navigation and the new landing mobile menu.
10. No horizontal overflow at 375, 768, 1024 and 1440 px on every route.

The suite fails on any console error or page error.

## 5. Manual review

Screenshots are reviewed after each capture: dashboard, personal dashboard, air quality (with and
without a location), add-location dialog, saved locations, map, news, countries, profile, mobile air
quality, mobile dialog, mobile landing, tablet weather and light theme.

## 6. Deliberate limits

- The suite does not test a real provider, because no provider is connected.
- Vision, colour contrast and motion are reviewed by eye and by token choice; there is no automated axe
  run yet.
- Touch gestures beyond the drawer and the map are not tested.
- No test weakens an assertion to pass.

## 7. Later phases

Phase 2 adds Worker route tests, two-account isolation, CSRF and header checks. Phase 3 adds provider
adapter tests with recorded fixtures and a network-marked live check. Phase 6 runs the full security
checklist and a cross-browser pass.
