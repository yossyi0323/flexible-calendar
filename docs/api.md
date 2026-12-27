# API

All entry points ship strict TypeScript declarations. ESM only; use an ESM-aware bundler or Node ESM. The generated declaration files are authoritative for complete signatures.

## Entry points

| Import                          | Exports                                                                                                                                |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `@yossyi0323/flexible-calendar` | Event/config types, civil-date operations, column building, event splitting, overlap layout, move/resize calculations, schema adapters |
| `…/dom`                         | `createCalendar`, DOM options and handle types, `englishMessages`                                                                      |
| `…/react`                       | Generic `Calendar<E>`, `CalendarProps`, shared option/event types                                                                      |
| `…/vue`                         | Vue `Calendar`, shared option/event types                                                                                              |
| `…/style.css`                   | Scoped styles and all three theme modes                                                                                                |

## Data

```ts
interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resourceId?: string | readonly string[];
  allDay?: boolean;
  color?: string;
  editable?: boolean;
}
interface Resource {
  id: string;
  title: string;
  color?: string;
}
```

Event IDs must be unique in the supplied array, including across resources. Add your own fields by extending `CalendarEvent`; callbacks and renderers preserve the original typed object. If several external calendars can have the same ID, use a composite UI ID and retain the external ID in another field. No ID is synthesized during day splitting.

The end is **exclusive**, including for all-day events. Events with invalid dates or `end <= start` throw `RangeError`. Use explicit offset-bearing timestamps for instants and `atMinute(dateKey, minute, zone)` for calendar wall times.

`adaptEvents(records, accessors)` accepts typed property names or accessor functions and returns events with the original object in `source`. `adaptResources` does the same for resource records. This lets an application preserve its own schema without runtime field-name guessing.

## Core configuration

| Option                   | Default     | Meaning                                                   |
| ------------------------ | ----------- | --------------------------------------------------------- |
| `events`                 | required    | Read-only array of events; the library never mutates it   |
| `date`                   | required    | Anchor date in the display time zone                      |
| `view`                   | `week`      | `day`, `week`, `work-week`, `month`, `agenda`, `vertical` |
| `days`                   | `3`         | Number of dates in vertical/agenda views (1–366)          |
| `weekStartsOn`           | `1`         | 0 = Sunday through 6 = Saturday                           |
| `timeZone`               | host zone   | IANA display time zone                                    |
| `locale`                 | `en-US`     | Locale for Intl formatting                                |
| `resources`              | none        | Columns repeated for every date in time views             |
| `resourcesForDate`       | none        | Override resources for each ISO date key                  |
| `minMinute`, `maxMinute` | `0`, `1440` | Visible wall-clock bounds                                 |
| `step`                   | `30`        | Selection, keyboard and pointer snap increment in minutes |

Month displays the enclosing 4–6 weeks (`monthFixedWeeks: true` forces six); work-week excludes Saturday/Sunday after applying the chosen week start. `vertical` starts exactly on the anchor date. Week and work-week start at the enclosing week's boundary. Agenda lists the anchor date and following `days - 1` dates.

When resources are present, time views show events whose resource ID matches the column. Without resources, all events appear regardless of their resource assignment. Month and agenda show all supplied events. A resource ID array displays one input event in multiple columns; month renders one continuous bar per intersecting week, and agenda lists it once per intersecting date. A drag to another column proposes that target as the new assignment; use the original event in the callback if your application needs a different reassignment rule. Resource IDs are independent from dates; empty per-date resources produce a single ungrouped column for that date.

## DOM options

- **Geometry:** `height` (680px), `hourHeight` (64px), `columnWidth` (minimum 160px), `scrollToMinute`, `monthMaxEvents` (3 visible event lanes), `monthOverflow` (`"popup"`, or `"expand"` for inline expansion).
- **Appearance:** `theme: 'light' | 'dark' | 'auto'`, `direction: 'ltr' | 'rtl'`, `messages`, `selectedEventId`, `backgroundEvents`, `now`.
- **Formatting:** `formats.time(date)`, `formats.day(date)`, `formats.period(start, exclusiveEnd, view)` override default Intl labels.
- **Layout:** `dayLayoutAlgorithm` accepts `no-overlap` (default), `overlap`, or a function from clipped segments to normalized positions.
- **Controls:** `toolbar` (true), `renderToolbar(context)`, `views` (all built-in views), `selectable` (true), `editable` (true), `resizable` (true), `touchSelection` (false), `dragSelection` (`"touched"`, or `"nearest"`; see [Callbacks](#callbacks)).
- **Rendering:** `renderEvent(event, { view, date })`, `renderColumnHeader(column)` return text or a caller-created DOM node. Text is never interpreted as HTML. Nodes are trusted application content; do not interpolate untrusted HTML.
- **Styling:** `eventStyle(event)`, `columnStyle(column)`, `dayStyle(dateKey)` return `{ className?, style? }`. Column styling can supply a date-specific gradient without querying private DOM structure.
- **Lifecycle:** `onBeforeRender({ partial })`, `onRender` let integrations clean up and attach custom content. When `partial` is true, unaffected nodes remain mounted; only dispose content whose nodes were removed. Month popup changes also notify `onRender`. Do not synchronously update calendar options from these hooks; that would trigger recursive rendering.

Custom content sits inside event buttons; avoid nested buttons/links/form controls. `renderReactEvent` and `renderReactColumnHeader` accept React nodes and preserve context. For a JSX toolbar, pass `renderReactToolbar={(context) => <Toolbar {...context} />}`. Its `ToolbarContext` type is exported by the React and DOM entry points. The component can read app providers and use `label`, `date`, `view`, `views`, `navigate("previous" | "today" | "next")` and `setView(view)`. When both toolbar renderers are supplied, the React renderer takes precedence. See [the React example](../examples/react.tsx) for controlled navigation with design-system buttons. Vue exposes `event` and `columnHeader` slots. DOM render callbacks remain available in both wrappers.

A toolbar can use the package’s React entry point directly.

```tsx
import {
  Calendar,
  type ToolbarContext,
} from "@yossyi0323/flexible-calendar/react";

function ScheduleToolbar({ label, navigate }: ToolbarContext) {
  return (
    <nav aria-label="Calendar navigation">
      <button type="button" onClick={() => navigate("previous")}>
        Previous
      </button>
      <strong>{label}</strong>
      <button type="button" onClick={() => navigate("next")}>
        Next
      </button>
    </nav>
  );
}

// Inside your schedule component
return (
  <Calendar
    {...options}
    renderReactToolbar={(ctx) => <ScheduleToolbar {...ctx} />}
  />
);
```

## Callbacks

`onSelectSlot(selection)` receives `{ start, end, resourceId?, allDay, action, box? }`. `action` is `click`, `select` or `keyboard`; pointer selections include viewport `box.clientX/clientY` (also `x/y`). In time views, a click selects the slot under the pointer. A drag selects every slot it touches by default; with `dragSelection: "nearest"`, both ends snap to the nearest `step` boundary instead. With 30-minute steps, dragging from 20:50 to 21:50 selects 20:30–22:00 by default and 21:00–22:00 with `"nearest"`. The drag preview shows the same range. Selection belongs to the resource where the gesture started, even when it spans dates. `onSelecting(selection)` may return false to veto selection and marks the drag preview as invalid.

`onSelectEvent(event, nativeEvent, { date, anchor })` receives the original event, the browser event, and the activated segment. Existing two-argument handlers continue to work. `date` is the first displayed date of that segment in the calendar time zone. `anchor` is its event button, including for keyboard activation or when several columns contain the same event ID. Measure it during the callback, before a render or a month overflow popup closing. `onDoubleClickEvent(event, nativeEvent)` receives a native double-click.

For example, an app can position its editor beside the activated button using viewport coordinates. Enter and Space follow the same path as a click.

```tsx
<Calendar
  {...options}
  onSelectEvent={(event, _source, { date, anchor }) => {
    const { left, bottom } = anchor.getBoundingClientRect();
    setEditor({ event, date, style: { position: "fixed", left, top: bottom } });
  }}
/>
```

`onEventChange(change)` receives `{ event, start, end, resourceId?, allDay, action }`. Actions are `move`, `resize-start`, `resize-end`. Both bounds are real instants. The library only proposes a change; call `update({ events })` or update framework state to accept it. When changing to an ungrouped column, an absent `resourceId` means to remove the prior resource ID. `canChangeEvent(change)` may return false to reject it before notification.

For asynchronous saves, keep the old array until success, or apply an optimistic array and restore it on failure. Backend failures cannot cause hidden internal state divergence because there is no internal event store.

`onNavigate(date, view)`, `onViewChange(view)`, `onRangeChange({start,end}, view)` notify navigation. Range end is exclusive. The range callback fires initially and when view, zone or range changes. The DOM instance manages its current date/view until overridden with `update`; wrappers reapply explicitly supplied props/options. Keep date/view in application state and handle callbacks if the application controls navigation.

`onDrillDown(date, 'day')` overrides the default date-header transition to day view. `onShowMore(events, dateKey)` overrides the built-in overflow popup or inline expansion. The popup lists every event on that date, supports Escape, and returns focus to the overflow button. `getExternalEvent(dataTransfer)` and `onExternalDrop(change)` support native HTML5 drag sources; applications own payload validation and insertion.

## Instance

```ts
const handle = createCalendar(host, options);
handle.update({ events }); // shallow merge partial options
handle.setOptions(nextOptions); // full replacement, clears omitted optional settings
handle.scrollToTime(9 * 60);
handle.getOptions(); // shallow snapshot; event records remain caller-owned
handle.destroy(); // idempotent, cancels timers and gestures, removes own root
```

Use an empty host element owned by your component. Multiple calendars on the page are independent. Update after destroy throws. The root engine and module imports are SSR-safe; actual DOM mounting requires a document. React and Vue mount during their client lifecycle and destroy during unmount.

## Keyboard and touch

- Tab focuses controls, events, all-day cells, month days and time columns.
- Focus a time column: Up/Down changes time by `step`, Home/End chooses visible bounds, Left/Right changes column, Enter/Space selects a slot.
- Focus an event: Enter/Space activates; Alt+Up/Down moves by a step, Alt+Left/Right moves to an adjacent column/day; Alt+Shift+Up/Down resizes the end. `editable: false` or event-level `editable: false` disables changes.
- Escape cancels a pointer gesture. Pointer cancellation/window blur also aborts without emitting a change.
- Touch defaults to native empty-area panning and tap selection; events can be dragged. Set `touchSelection: true` for empty-area range dragging, at the cost of native panning in the grid. Use the gutter or scrollbar to scroll in that mode.

## CSS contract

The public theme tokens are `--fc-bg`, `--fc-surface`, `--fc-text`, `--fc-muted`, `--fc-border`, `--fc-accent`, `--fc-today`, `--fc-event-color`, `--fc-event-text`, and `--fc-now`. Set these on `.fc-calendar` or a more specific selector. The stylesheet is entirely `.fc-` scoped. Structural class names are currently an implementation detail; use renderer/style callbacks for application extensions.

### Column shading and timed cards

Return a CSS background from `columnStyle`. The calendar paints its slot lines over the background and scales their spacing with `step` and `hourHeight`.

```ts
columnStyle: (column) => ({
  style: {
    backgroundImage: column.resourceId === "plan"
      ? "linear-gradient(transparent, color-mix(in srgb, var(--fc-accent) 12%, transparent))"
      : "none",
  },
}),
eventStyle: () => ({ className: "fc-event-surface schedule-card" }),
```

The public `fc-event-surface` class enables a separately painted surface on timed cards. `--fc-event-inset` accepts CSS inset shorthand and changes the visible gap while the button retains its calendar position, pointer bounds and keyboard focus outline. Midnight continuation edges follow the inset surface. Use the following tokens on your own class.

```css
.schedule-card {
  --fc-event-inset: 1px;
  --fc-event-fill: var(--fc-surface);
  --fc-event-surface-text: var(--fc-text);
  --fc-event-border: 1px solid var(--fc-muted);
  --fc-event-radius: 4px;
  --fc-event-hover-filter: none;
  --fc-event-selection-ring: inset 0 0 0 2px var(--fc-accent);
  --fc-resize-grip-width: 24px;
  --fc-resize-grip-thickness: 2px;
  --fc-resize-grip-color: var(--fc-text);
}
```

The selection ring accepts a CSS box-shadow and appears on the event matching `selectedEventId`. The three grip tokens also work on standard timed cards. They style the centered hover indicator at either edge. The pointer target spans the full width and uses up to 7px at each end, capped at 30% of the card height to keep short events selectable.

Choose **Styled schedule** in the playground and switch between light and dark themes. “Research & notes” shares a lane boundary with “Handoff” at 11:00 and overlaps “Design the next chapter” before 10:30. “Across midnight” shows both continuation edges in adjacent dates.

## Custom views

Register a pure range/navigation definition in `customViews` and its DOM rendering function in `customViewRenderers`, then set `view` to that key. Custom names appear in the default toolbar; `views` can restrict the offered list.

```ts
customViews: {
  summary: {
    label: 'Summary',
    dates: (date, zone) => [dateKey(date, zone)],
    navigate: (date, direction, zone) => shiftDate(date, direction, zone),
  },
},
customViewRenderers: {
  summary: ({ document, dates, events, renderEvent }) => {
    const list = document.createElement('div');
    for (const event of events) list.append(renderEvent(event, dates[0]!));
    return list;
  },
},
```

The renderer also receives `selectSlot` and `changeEvent` functions that run the standard validation/veto callbacks. It owns its custom layout, keyboard and pointer behavior. `renderEvent` creates a normal accessible event button with standard activation behavior. Custom range functions must return 1–366 unique, ascending ISO date keys; invalid ranges fail validation. Import `dateKey` and `shiftDate` from the root entry.

## Updates and rendering

Use immutable event records: replace a changed record and pass a new array. Also replace changed resource, background-event, format and style options rather than mutating nested objects. This includes application-specific fields read by custom renderers.

Event-only updates in time views replace affected date/resource columns and preserve other columns, headers and the scroll container. Structural options, month and agenda use a full view render with scroll/focus restoration. Changes to renderer callback identity also cause a full render. The renderer is not virtualized; see [measured performance](performance.md).

An update during a pointer gesture is queued until completion or cancellation. If the dragged event is removed or its interval/resource changes, the gesture is cancelled and the incoming update is applied. `getOptions()` reports the currently applied options, not the queued options.

When the time grid ends at midnight (`maxMinute: 1440`), starting a timed end-resize or empty-slot pointer selection temporarily adds the following day’s hours below midnight. Continue downward with edge auto-scroll to reach 01:00, 02:00 and later; `+1` labels identify the following day. The extension covers one additional day and shows supplied timed events for each column’s next date and resource, including events that continue across midnight. These temporary event labels do not receive focus or intercept the pointer. Release commits the real next-day instant; Escape cancels and restores the normal axis. Multi-day events still render as date-specific fragments after the gesture, with their original ID. Restricted grids ending earlier than midnight keep their configured bounds. Tab into a column or use its arrow keys to show the keyboard time cursor. Starting a pointer gesture clears that cursor.

## Shared time gutter and all-day row

`timeGutterMarkers(columns)` returns markers for the shared time axis. Supply a local minute and either text or a fresh DOM node per marker. The callback receives the visible date/resource columns on each full render, so an application can choose which date supplies a sunrise or shift boundary. Only minutes in `[minMinute, maxMinute)` appear. Use non-interactive content. For example, this icon inherits the theme text color and has a screen-reader label.

```ts
timeGutterMarkers: () => {
  const icon = document.createElement("span");
  icon.textContent = "☀";
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", "Shift begins at 07:30");
  return [{ minute: 450, content: icon }];
},
```

Set `hideEmptyAllDayRow: true` to show the all-day row only when a displayed date/resource contains an all-day event. The default keeps empty cells available for slot selection. With the option enabled, offer a “New all-day event” action in your toolbar or editor and add the resulting event to `events`. The row appears when that event is in a visible column.

Use `messages.timeColumnInstruction` to translate the keyboard hint in each selectable timed column's accessible name. The date and resource label precede this hint.

### Column-local time guides

`timeGridGuides` is opt-in for day/week/work-week/vertical grids. Omit it or set
`false` for no major guides. Existing selection-step rules remain unchanged.

```ts
timeGridGuides: { interval: 180, style: "labels" }
// Alternatives: { interval: 360, style: "lines" } or { style: "ticks" }
```

`interval` defaults to 180 minutes and must be a positive integer divisor of
1440 (e.g. 60, 180 or 360). Guides align to local midnight, independently of
`step` and `minMinute`. Only positions in `[minMinute, maxMinute)` are rendered.
They follow `hourHeight`, each resource column, horizontal scrolling, event-only
updates, and temporary next-day hours during overnight gestures.

`style` defaults to `"lines"`; `"labels"` repeats 24-hour wall-clock labels just
below each position, while `"ticks"` draws short accents at both column edges.
The grid uses a fixed wall-clock axis even on DST dates: missing/repeated hours
retain their ordinary positions, rather than using elapsed time since midnight.
Default labels intentionally format minute numbers directly (including missing
hours), and next-day labels have a `+1` suffix.

For custom label content, use `renderLabel({ column, minute, dayOffset })` inside
`timeGridGuides`. `column` is the original visible date/resource column;
`minute` is 0–1439 and `dayOffset` is 0 normally or 1 in extended hours. Return
text or a fresh DOM node per call. This DOM callback is also available through
the React/Vue options; it does not accept framework virtual nodes. Render only
decorative content: the entire layer is inert, hidden from assistive technology,
and excluded from pointer/touch hit testing and keyboard focus.

The public CSS classes are `.fc-time-guides`, `.fc-time-guide`,
`.fc-time-guide-lines`, `.fc-time-guide-labels`, `.fc-time-guide-label`, and
`.fc-time-guide-ticks`. Custom properties are `--fc-guide-color` (defaults to
theme muted text), `--fc-guide-width` (1px), `--fc-guide-opacity` (0.45, lines/ticks),
`--fc-guide-font-size` (10px), and `--fc-guide-tick-size` (6px). For example,
add a `border-top` to `.fc-time-guide-labels` to combine labels with lines.
Guides are clipped to the column, behind event content, and use a separate layer
so `columnStyle` background images remain intact. Both built-in themes are supported.
