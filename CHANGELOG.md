# Changelog

## Unreleased

No changes yet.

## 0.1.0 — 2026-12-28

First public release. The API may change before 1.0; see the [versioning policy](docs/releasing.md#version-policy).

### Views and layout

- Day, week, work-week, month, agenda and N-day vertical views, with multiple resource columns for each date.
- Timed, all-day, overlapping, multi-day and background events. An event that spans midnight keeps one ID and its original start and end.
- Month view with continuous multi-day bars, configurable fixed weeks, and either an accessible overflow dialog or inline expansion.
- Optional `timeGridGuides`: midnight-aligned lines, labels or boundary ticks with custom label rendering and theme tokens.
- `timeGutterMarkers` for shared time-gutter markers, and `hideEmptyAllDayRow` to hide the all-day row when it is empty.

### Interaction

- Slot selection, event dragging, start/end resizing, auto-scroll, external drops, touch support and keyboard operation.
- A click selects the slot under the pointer, and a drag selects every slot it touches. Set `dragSelection: "nearest"` to snap dragged ranges to the nearest boundary instead.
- Selection and resizing can continue past midnight, with the following day's hours and events shown until the gesture ends.
- Data can refresh during a pointer gesture; a conflicting edit cancels the gesture.
- `onSelectEvent` receives the event and, as its third argument, the activated segment's date and anchor.

### Localization and styling

- IANA time zones, locale formatting, translated messages (including `messages.timeColumnInstruction`) and RTL.
- Light, dark and system themes, CSS variables, and rendering and style callbacks.
- The opt-in `fc-event-surface` class separates a timed card's appearance from its hit area; grip tokens customize the resize handles.

### Packages

- Framework-independent core and DOM renderer, with optional React 18+ and Vue 3.3+ adapters that support framework-native custom content.
- React's `renderReactToolbar` receives the calendar navigation context.
- ESM only, with type declarations and source maps.
