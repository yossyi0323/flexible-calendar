import type {
  CalendarConfig,
  CalendarEvent,
  Column,
  DateKey,
  DateRange,
  EventChange,
  SlotSelection,
  View,
  Segment,
  PositionedSegment,
} from "../core/index.js";
export type Content = string | Node;
export interface Messages {
  today: string;
  close: string;
  previous: string;
  next: string;
  allDay: string;
  timeColumnInstruction?: string;
  noEvents: string;
  day: string;
  week: string;
  "work-week": string;
  month: string;
  agenda: string;
  vertical: string;
  more: (count: number) => string;
}
export interface ToolbarContext {
  date: Date;
  view: View;
  label: string;
  views: readonly View[];
  navigate: (action: "previous" | "today" | "next") => void;
  setView: (view: View) => void;
}
export interface EventSelectionContext {
  /** First displayed date of the activated segment, in the calendar time zone. */
  date: DateKey;
  /** The event button. Measure during the callback, before any calendar update. */
  anchor: HTMLButtonElement;
}
export interface ElementStyle {
  className?: string;
  style?: Partial<CSSStyleDeclaration>;
}
export interface TimeGridGuides {
  /** Wall-clock minutes, anchored to each midnight. Default 180; must divide 1440. */
  interval?: number;
  /** Default "lines". Labels and ticks can also be combined with lines via CSS. */
  style?: "lines" | "labels" | "ticks";
  /** Fresh, decorative text/DOM content for each label (not React/Vue content). */
  renderLabel?: (context: {
    column: Column;
    minute: number;
    dayOffset: number;
  }) => Content;
}
export interface CalendarOptions<
  E extends CalendarEvent = CalendarEvent,
> extends CalendarConfig<E> {
  height?: number | string;
  hourHeight?: number;
  hideEmptyAllDayRow?: boolean;
  /** Shared, non-interactive markers positioned in local wall-clock minutes. */
  timeGutterMarkers?: (columns: readonly Column[]) => readonly {
    minute: number;
    content: Content;
  }[];
  /** Optional column-local wall-clock guides; omitted or false disables them. */
  timeGridGuides?: false | TimeGridGuides;
  columnWidth?: number;
  theme?: "light" | "dark" | "auto";
  direction?: "ltr" | "rtl";
  toolbar?: boolean;
  customViewRenderers?: Readonly<
    Record<
      string,
      (context: {
        document: Document;
        dates: readonly DateKey[];
        events: readonly E[];
        renderEvent: (event: E, date: DateKey) => HTMLElement;
        selectSlot: (selection: SlotSelection) => void;
        changeEvent: (change: EventChange<E>) => void;
      }) => Content
    >
  >;
  renderToolbar?: (context: ToolbarContext) => Content;
  formats?: {
    time?: (date: Date) => string;
    day?: (date: Date) => string;
    period?: (start: Date, end: Date, view: View) => string;
  };
  dayLayoutAlgorithm?:
    | "no-overlap"
    | "overlap"
    | ((segments: readonly Segment<E>[]) => PositionedSegment<E>[]);
  views?: readonly View[];
  selectable?: boolean;
  /** Enable blank-area touch dragging; false keeps native touch scrolling and tap-to-select. */
  touchSelection?: boolean;
  /**
   * How dragging over empty time slots picks the range: every slot the pointer
   * touched (`touched`, default) or the nearest `step` boundaries (`nearest`).
   */
  dragSelection?: "touched" | "nearest";
  editable?: boolean;
  resizable?: boolean;
  selectedEventId?: string | null;
  scrollToMinute?: number;
  monthMaxEvents?: number;
  monthOverflow?: "popup" | "expand";
  messages?: Partial<Messages>;
  backgroundEvents?: readonly E[];
  now?: () => Date;
  /** DOM lifecycle hooks, used by framework adapters to manage content mounts. */
  onBeforeRender?: (context: { partial: boolean }) => void;
  onRender?: () => void;
  renderEvent?: (event: E, context: { view: View; date: DateKey }) => Content;
  renderColumnHeader?: (column: Column) => Content;
  eventStyle?: (event: E) => ElementStyle;
  columnStyle?: (column: Column) => ElementStyle;
  dayStyle?: (date: DateKey) => ElementStyle;
  onSelectSlot?: (selection: SlotSelection) => void;
  onSelecting?: (selection: SlotSelection) => boolean | void;
  onSelectEvent?: (
    event: E,
    source: MouseEvent | KeyboardEvent,
    context: EventSelectionContext,
  ) => void;
  onDoubleClickEvent?: (event: E, source: MouseEvent) => void;
  onEventChange?: (change: EventChange<E>) => void;
  /** Return false to reject a move/resize. Events are always controlled by the caller. */
  canChangeEvent?: (change: EventChange<E>) => boolean;
  onNavigate?: (date: Date, view: View) => void;
  onViewChange?: (view: View) => void;
  onRangeChange?: (range: DateRange, view: View) => void;
  onDrillDown?: (date: Date, view: View) => void;
  onShowMore?: (events: readonly E[], date: DateKey) => void;
  /** Native HTML5 external drop. Return an event from application-owned drag data. */
  getExternalEvent?: (transfer: DataTransfer) => E | null;
  onExternalDrop?: (change: EventChange<E>) => void;
}
export interface CalendarHandle<E extends CalendarEvent = CalendarEvent> {
  update: (options: Partial<CalendarOptions<E>>) => void;
  /** Replace the full option set, clearing callbacks/options no longer present. */
  setOptions: (options: CalendarOptions<E>) => void;
  destroy: () => void;
  scrollToTime: (minute: number) => void;
  getOptions: () => Readonly<CalendarOptions<E>>;
}
