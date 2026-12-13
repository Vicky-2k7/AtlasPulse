# Interaction audit

Date: 2026-12-13 · Scope: Phase 1 frontend · Build: v0.3.0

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
| Search palette (`⌘K`, `Ctrl+K`, `/`) | Debounced search of pages and saved places, arrows, Enter, Escape, recent searches | Works |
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
| Provider status list | Read-only rows | Unavailable |

## News

| Element | Behaviour | Status |
| --- | --- | --- |
| Search field + Search | Stores the query and shows the named not-connected state with the query | Works |
| Clear query (×) | Clears the query and the result state | Works |
| Topic tabs | Change the query label and result state | Works |
| Window select | Changes the window and the subtitle | Works |
| "More filters" | Dead disabled button | Removed |
| Country / domain inputs | Dead disabled inputs | Removed; described in the Filters panel |
| Filters panel | Lists the filters that arrive with the feed | Unavailable |

## Weather

| Element | Behaviour | Status |
| --- | --- | --- |
| Location selector | Changes the selected place for the explorer | Works |
| Add location | Opens the shared add dialog | Works |
| Manage | Opens `/saved` | Works |
| °C / °F segmented control | Changes units, stored | Works |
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
| Amount field | Validates number, range and empty input | Works |
| From / To selects | Change the pair | Works |
| Swap | Swaps the pair | Works |
| Convert | Validates, then shows the named not-connected result with the pair | Works |
| Reference table | Read-only not-connected state | Unavailable |

## Earthquakes

| Element | Behaviour | Status |
| --- | --- | --- |
| Window, minimum magnitude, place | Update the query and the table subtitle immediately | Works |
| Apply | Dead disabled button | Removed |
| Reset (new) | Restores the default filters | Works |
| Event table | Empty state names USGS | Unavailable |

## World map

| Element | Behaviour | Status |
| --- | --- | --- |
| Zoom controls | Leaflet zoom | Works |
| Add a place | Shared add dialog; the marker appears at the coordinates | Works |
| Place row | Selects and flies to the point | Works |
| Default (new) | Sets the default place | Works |
| Remove | Deletes the place, marker disappears | Works |
| Place without coordinates | Row disabled with a reason | Unavailable |
| Overlay switches | Dead, disabled | Removed; replaced by a labelled list |
| Tile attribution | Live link to OpenStreetMap | Works |

## Countries

| Element | Behaviour | Status |
| --- | --- | --- |
| Search countries | Filters the local snapshot (empty in Phase 1) | Works |
| Region select | Filters the snapshot | Works |
| Compare | Dead disabled button | Removed |
| Reset (new) | Clears search and region | Works |
| Comparison selects and button | Dead, disabled | Removed; replaced by a Phase 3 panel |

## Space

| Element | Behaviour | Status |
| --- | --- | --- |
| Date field | Changes the requested date and the label | Works |
| Load date | Applies the date and shows the not-connected state | Works |
| Open on NASA | Dead disabled button | Removed; replaced by a note |

## AI assistant

| Element | Behaviour | Status |
| --- | --- | --- |
| Composer | Validates non-empty input | Works |
| Send | Replies with the explicit "no model configured" message; no fake answer | Works |
| Suggestion chips | Fill the composer | Works |
| Model cards | Descriptive only | Unavailable |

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
| Reduce motion, compact tables, build badges | Change and persist | Works |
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
