# Design

## Visual language

Vistara uses a dark-first aesthetic — `dark` class is applied at the root `<html>` element. The palette is neutral with a single accent colour (primary) used for interactive elements and progress indicators.

**Typeface:** Geist Sans (variable font, loaded via `next/font`).

**Component library:** shadcn/ui configured with the `@base-ui/react` primitive layer (not Radix UI). This means some Radix-specific props (`asChild`, `type="multiple"`) do not exist — use base-ui equivalents (`multiple` on Accordion).

## Layout

- **Nav** is sticky at the top with a subtle backdrop blur. Links highlight the active route.
- **Main content** is constrained to `max-w-7xl` and padded `container mx-auto px-4`.
- Search and import pages additionally constrain to `max-w-3xl` since they are list/form UIs.

## Watchlist grid

Cards use a `2/3` aspect ratio (standard poster proportion). The grid is responsive:

| Breakpoint | Columns |
|---|---|
| default (mobile) | 2 |
| sm (640 px) | 3 |
| md (768 px) | 4 |
| lg (1024 px) | 5 |
| xl (1280 px) | 6 |

Each card shows:
- Poster image (or a fallback icon)
- Watch progress bar at the bottom of the poster for shows
- Title (2-line clamp)
- Status badge
- Episode count for shows
- Up to 2 mood tags

The delete button only appears on hover (`group-hover`) to keep cards clean.

## Status colours

| Status | Colour |
|---|---|
| Plan to Watch | Blue |
| Watching | Yellow/amber |
| Watched | Green |
| Dropped | Red |

## Detail page

The hero section overlays the backdrop image with a left-to-right gradient (`from-background → transparent`) so text remains readable regardless of backdrop colour. The poster floats over it as a raised card with a shadow.

Ratings (IMDB, RT, Metacritic, TMDB) are shown inline in their respective brand colours (yellow, red, green, yellow) using `RatingBadges`.

## Mood tags

Moods are a fixed set of 10 options (defined in `src/lib/types.ts`). They appear as pill toggles — outlined when off, filled primary when selected. This design appears in three places: the add dialog, the detail page, and the Mood Pick page.

## Episode tracker

Seasons are collapsed by default in an Accordion. Each season header shows watched/total count and a "Mark all watched" button. Individual episodes are rows with a custom checkbox (not a native `<input type="checkbox">`) to allow the full row to be clickable.

Checked episodes get a strikethrough title to reinforce the "done" state visually.

## Mood Pick page

Mood presets are displayed as a pill grid. A free-text input below allows describing any mood not in the preset list. Submitting calls Claude and shows a card grid of results — the same `WatchlistCard` component reused from the home page.

## Import wizard

Three-stage flow: upload → preview → done.

- **Upload**: drag-and-drop area with a file picker fallback. Instructions for Google Takeout are shown inline.
- **Preview**: matched items are listed with checkboxes, poster thumbnails, and matched-from title when it differs. Unmatched titles are shown as grey pills at the bottom.
- **Done**: success state with item count and two CTAs.

## Loading states

All async data fetching shows skeleton loaders (animate-pulse divs matching the shape of the eventual content) rather than spinners, so the layout does not shift on load.

## Accessibility notes

- Interactive rows (episode list, import preview) use `onClick` on a `div`. These should be converted to `<button>` elements in a future pass for keyboard and screen reader support.
- Color alone is not the only signal for status — the label text is always present alongside the coloured badge.
