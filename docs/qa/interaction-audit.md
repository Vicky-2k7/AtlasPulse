# Interaction audit

Date: 2026-12-14 · Scope: all prototype routes and provider interactions · Build: v0.3.0

Rule used for every element: it either performs its real action, or it is shown as a labelled
unavailable state. No control accepts a click and does nothing. No control simulates success.

Status key: **Works** = real local behaviour · **Unavailable** = visibly labelled, not a button ·
**Removed** = was a dead control, now gone.

## Global

| Element | Behaviour | Status |
| --- | --- | --- |
| Sidebar links (15) | Route change, active state | Works |
| Sidebar "Build stage" block | Static status text, not a control | Unavailable |
| Breadcrumb links | Route change | Works |
| Theme toggle | Switches theme, persists, applies to maps and charts | Works |
| Search field (header) | Opens palette on click | Works |
| Search palette (`⌘K`, `Ctrl+K`, `/`) | Debounced search of local pages and saved places, arrows, Enter, Escape, recent searches; no external-source search is claimed | Works |
| Profile button in header | Opens `/profile` | Works |
| Mobile menu button | Opens drawer, focus trap, Escape closes | Works |
| Footer links | Route change | Works |
| Skip link | Moves focus to main content | Works |

## Landing

| Element | Behaviour | Status |
| --- | --- | --- |
| Nav links (Platform, Sources, Data standard) | In-page anchors | Works |
| About link | Opens `/about` | Works |
| Theme toggle | Switches theme | Works |
| Open dashboard (header + hero) | Opens `/dashboard` | Works |
| See the source list | Opens `/about` | Works |
| Mobile menu (new) | Opens a menu with the four links and the dashboard CTA | Works |

## Dashboard and personal dashboard

| Element | Behaviour | Status |
| --- | --- | --- |
| Personalise | Opens `/my-dashboard` | Works |
| Open map | Opens `/map` | Works |
| Saved location row | Selects the place; star marks the default | Works |
| Add / Remove saved place | Opens the add dialog / deletes the place | Works |
| Manage | Opens `/saved` | Works |
| Customise layout | Toggles edit mode | Works |
| Hide / Show switch | Hides or shows a widget, stored | Works |
| Move up / down | Reorders widgets, stored | Works |
| Reset | Restores the default layout | Works |
| Widget "Open" links | Open the route for that widget | Works |
| Provider status list | Reports live, loading, stale, unavailable and not-yet-fetched provider states | Works |

## News

| Element | Behaviour | Status |
| --- | --- | --- |
| Search field + Search | Queries GDELT Context using the submitted phrase and provider filters | Works |
| Clear search (×) / Clear search | Clears query and country/domain filters | Works |
| Topic tabs | Submit a topic-specific GDELT query | Works |
| Window select | Changes the actual requested time window | Works |
| Country input | Validates a two-letter ISO code and filters provider query | Works |
| Domain input | Validates a host name and filters provider query | Works |
| Active filters / source notes | Shows applied filter values, attribution, freshness and rate-limit guidance | Works |

## Weather

| Element | Behaviour | Status |
| --- | --- | --- |
| Location selector | Changes the selected place and requests its forecast when coordinates exist | Works |
| Add location | Opens the shared add dialog | Works |
| Manage | Opens `/saved` | Works |
| °C / °F segmented control | Converts current, hourly and daily values; preference is stored | Works |
| Edit location (no-coordinate state) | Opens the dialog with the place loaded | Works |
| Air-quality link | Opens `/air` | Works |
| Dead inline "Use coordinates" form | Duplicate of the dialog | Removed |

## Air quality

| Element | Behaviour | Status |
| --- | --- | --- |
| Add location (header + toolbar + empty state) | Opens the shared add dialog | Works |
| Location selector | Changes the selected place | Works |
| Manage / Manage locations | Opens `/saved` | Works |
| Edit location | Opens the dialog with the place loaded | Works |
| Open map | Opens `/map` | Works |
| Add coordinates (no-coordinate state) | Opens the edit dialog | Works |
| Station search field + button | Dead without a key | Removed |
| Provider note | Explains the missing OpenAQ key | Unavailable |

## Currency

| Element | Behaviour | Status |
| --- | --- | --- |
| Amount field | Rejects malformed, negative and oversized values | Works |
| From / To selects | Change the rate, history and table pair | Works |
| Swap | Swaps the pair without claiming a converted result | Works |
| Convert | Uses a current Frankfurter v2 reference rate when available | Works |
| Rate detail / contributor disclosure | Shows provider date, blended-source contributors and attribution | Works |
| Rate series and currency table | Render fetched daily rate history and major-pair data | Works |

## Earthquakes

| Element | Behaviour | Status |
| --- | --- | --- |
| Window and minimum magnitude | Change the USGS request parameters | Works |
| Place filter and sort | Filter and sort the returned USGS events | Works |
| Reset | Restores window, minimum magnitude, place and sort defaults | Works |
| Event table, statistics, chart | Render the normalized USGS response | Works |
| Event links | Open the original USGS event record | Works |

## World map

| Element | Behaviour | Status |
| --- | --- | --- |
| Zoom controls | Leaflet zoom | Works |
| Add a place | Shared add dialog; the marker appears at the coordinates | Works |
| Place row | Selects and flies to a saved coordinate | Works |
| Default | Sets the default place | Works |
| Remove | Deletes the place and marker | Works |
| Place without coordinates | Row disabled with a reason | Unavailable |
| Earthquake marker switch | Fetches/toggles recent USGS events on the map | Works |
| Base map | OpenStreetMap raster tiles with visible attribution | Works |
| Tile attribution | Live link to OpenStreetMap | Works |

## Countries

| Element | Behaviour | Status |
| --- | --- | --- |
| Country search and comparison | Not offered without a secure REST Countries v5 integration | Unavailable; no dead controls |
| Provider/setup note | Explains the required server key and current absence of data | Works |

## Space

| Element | Behaviour | Status |
| --- | --- | --- |
| Picture date | Validates the supported APOD date range | Works |
| Load date | Requests the selected NASA APOD record | Works |
| Retry | Repeats a failed NASA request | Works |
| Official entry / media links | Open NASA's source page or linked original media | Works |

## AI assistant

| Element | Behaviour | Status |
| --- | --- | --- |
| Composer | Accepts a session-local question and supports Enter / Shift+Enter | Works |
| Send | Records the prompt in page memory and explains no model call was made | Works |
| Suggestion chips | Fill the composer | Works |
| Model and context cards | Describe setup state; no provider is called | Unavailable |

## Profile

| Element | Behaviour | Status |
| --- | --- | --- |
| Manage saved places | Opens `/saved` | Works |
| Open settings | Opens `/settings` | Works |
| Read the privacy page | Opens `/privacy` | Works |
| Sign in | Dead disabled button | Removed; Phase 2 badge |
| Export / Delete account | Dead disabled buttons | Removed; Phase 2 badges |

## Saved locations

| Element | Behaviour | Status |
| --- | --- | --- |
| Add location | Shared dialog | Works |
| Filter places | Filters by name, place text and note | Works |
| Clear filter | Clears the filter | Works |
| Use | Selects the place | Works |
| Default | Sets the default place | Works |
| Edit | Opens the dialog with values loaded | Works |
| Remove | Deletes the place | Works |
| Remove all | Confirmation dialog, then clears everything | Works |
| View on map / Air quality | Route change | Works |

## Settings

| Element | Behaviour | Status |
| --- | --- | --- |
| Theme radio group | Changes and persists the theme | Works |
| Temperature / wind units | Change and persist | Works |
| Reduce motion, compact tables, phase labels, temperature/distance units | Change and persist | Works |
| Reset local data | Confirmation, then clears every AtlasPulse key | Works |
| State gallery link | Opens `/dev/states` | Works |

## About, Privacy, Terms, 404, gallery

| Element | Behaviour | Status |
| --- | --- | --- |
| Provider links | Open the provider site in a new tab | Works |
| Table of contents (legal) | In-page anchors | Works |
| 404 links | Back to the dashboard or the map | Works |
| Gallery controls | Tabs work; button specimens are labelled as static and perform no action | Works / Unavailable (gallery only) |

## Navigation and overlap investigation

The header band seen across screenshots was a capture artifact, not a layout bug.

- Cause: Playwright full-page capture composites the sticky, blurred header again at an offset.
- Evidence: viewport screenshots at 1440×900 show the header at `top: 0`, height 56 px, and no overlap; element boxes confirm content starts below it.
- Fix for the record: screenshots are now viewport captures.
- Sidebar is fixed at `lg` and above; the main column starts at 248 px with no overlap.
- Sticky header uses `position: sticky` inside the main column only; cards scroll under it, as intended.
- Mobile: drawer is a modal dialog with its own scroll; Escape closes it; no content is covered after it closes.

## Current data and verification status

| Area | Result | Evidence / limitation |
| --- | --- | --- |
| Navigation | Pass | Direct route and sidebar checks cover every current route; 404, legal and gallery routes included. |
| Search | Pass / limited | Local command search, Open-Meteo place search and GDELT search are functional. Country search is not offered until REST Countries v5 has a server key. |
| Filters | Pass / limited | GDELT topic/time/country/domain and USGS time/magnitude/place/sort controls affect requests or results. Country database filters are unavailable with the unconfigured provider. |
| Forms | Pass | Location validation and persistence, currency validation, news filter validation, settings, and NASA date selection are exercised. |
| API integrations | Pass / limited | Public-source adapters have fixture success/error/retry/stale tests and separate live availability probes. Credentialed REST Countries/OpenAQ success cannot be tested without keys. |
| Charts | Pass | Weather, currency-history and earthquake charts render from provider-shaped results. |
| Maps | Pass / limited | Saved markers and the USGS earthquake layer are interactive; map tile availability depends on OpenStreetMap's public service. |
| Responsive UI | Pass for overflow | Every audited route is checked at 375, 768, 1024 and 1440 CSS pixels for horizontal overflow. This is not a complete assistive-technology review. |
| Privacy/security boundary | Pass for current prototype | No server credentials are present in browser code; no model request is made; saved preferences are device-local. |

Controls requiring an unconfigured provider are shown as setup information without active search or submit controls. The State Gallery contains static examples; those specimen buttons are labelled and are not product actions.
