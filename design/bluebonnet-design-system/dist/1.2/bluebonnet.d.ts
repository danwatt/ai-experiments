import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, ReactElement } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = brand fill; accent = accent fill (one per view); secondary = outlined; quiet = text only; danger = destructive. Default "primary". */
  variant?: "primary" | "accent" | "secondary" | "quiet" | "danger";
  /** "md" is 40px tall, "sm" is 32px. Default "md". */
  size?: "md" | "sm";
  /** Shows a spinner, sets aria-busy and disables the button. Keep the label; it says what is happening. */
  loading?: boolean;
  children: ReactNode;
}

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Visible label. Required: placeholders never replace it. */
  label: ReactNode;
  /** Helper text under the control, linked with aria-describedby. */
  hint?: ReactNode;
  /** Error message. Marks the field invalid and replaces nothing: the hint stays. */
  error?: ReactNode;
  /** A textarea instead of an input, for anything longer than a sentence. */
  multiline?: boolean;
  /** Extra class on the control itself (the input), not the wrapper. */
  controlClassName?: string;
}

export interface ChoiceProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** "radio" for one of a set; give them all the same `name`. Default "checkbox". */
  type?: "checkbox" | "radio";
  /** The text beside the box. */
  label: ReactNode;
  /** A second, muted line under the label. */
  hint?: ReactNode;
}

export interface BadgeProps {
  /** The look: a category (brand, accent, highlight, accent-2), a state (success, warning, danger) or neutral. The flower names are older words for the first four. Default "neutral". */
  tone?: "neutral" | "brand" | "accent" | "highlight" | "accent-2" | "bluebonnet" | "paintbrush" | "firewheel" | "winecup" | "success" | "warning" | "danger";
  /** A dot before the words. Use it for a state, so the state isn't only a color. */
  dot?: boolean;
  /** One to three words. */
  children: ReactNode;
}

export interface AlertProps {
  /** Sets the color and the icon. `warning` and `danger` get `role="alert"`, the others `role="status"`. Default "info". */
  tone?: "info" | "success" | "warning" | "danger";
  /** One sentence that makes sense alone. */
  title?: ReactNode;
  /** What to do next. */
  children?: ReactNode;
}

export interface TabsProps {
  /** The tabs, in order. `content` is the panel. */
  items: { id: string; label: ReactNode; content: ReactNode }[];
  /** Accessible name for the tab list. */
  label?: string;
  /** The tab open at the start when it keeps its own state. Without it, the first. */
  defaultId?: string;
  /** The open tab, when you keep the state. */
  value?: string;
  /** Called with the `id` of the tab picked. */
  onChange?: (id: string) => void;
}

export interface TableColumn<Row> {
  /** The field to read from each row, and the column's name in a sort. */
  key: string;
  /** The head. */
  label: ReactNode;
  /** Makes the head a sort button. Default false. */
  sortable?: boolean;
  /** Sort by this instead of the field: the number behind a formatted date, say. */
  sortValue?: (row: Row) => string | number;
  /** Right-aligned, for numbers. Default false. */
  numeric?: boolean;
  /** Draws the cell. Without it the field is shown as is. */
  render?: (row: Row) => ReactNode;
}
export interface TableProps<Row = Record<string, unknown>> {
  /** The columns, left to right. */
  columns: TableColumn<Row>[];
  /** The rows. Give each an `id`. */
  rows: Row[];
  /** What the table shows, and for when. */
  caption?: ReactNode;
  /** Tighter rows and smaller type, for dense data. Default false. */
  compact?: boolean;
  /** The sort at the start, when the table sorts its own rows. */
  defaultSort?: TableSort;
  /** The sort, when you keep it and order `rows` yourself, as a table with pages has to. null for unsorted. */
  sort?: TableSort | null;
  /** Called when a head is pressed. A third press on the same head gives null. */
  onSort?: (sort: TableSort | null) => void;
}
export type TableSort = { key: string; dir: "ascending" | "descending" };

export interface SelectOption {
  /** What the form sends. */
  value: string;
  /** What the reader sees. */
  label: ReactNode;
  /** Shown but can't be picked. */
  disabled?: boolean;
}
export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  /** Visible label. */
  label: ReactNode;
  /** Helper text under the control, linked with aria-describedby. */
  hint?: ReactNode;
  /** Error message. Marks the field invalid; the hint stays. */
  error?: ReactNode;
  /** Strings or `{ value, label }`. */
  options?: (string | SelectOption)[];
  /** Hidden first option, such as "Choose a county", shown until the person chooses. Not a label. */
  placeholder?: string;
  /** Extra class on the `<select>` itself, not the wrapper. */
  controlClassName?: string;
  /** `<option>` or `<optgroup>` elements, after any `options`. */
  children?: ReactNode;
}

export interface SpinnerProps {
  /** `md` is 20px, `lg` is 32px. Default "md". */
  size?: "md" | "lg";
  /** What a screen reader hears. Pass null when the text beside it already says it. Default "Loading". */
  label?: string | null;
}
export interface SkeletonProps {
  /** A line of text, a plain block, or a circle. Default "text". */
  shape?: "text" | "block" | "circle";
  /** With shape `text`: this many stacked lines, the last one shorter. Width and height are ignored. Default 1. */
  lines?: number;
  /** Width, in px as a number or any CSS length as a string. */
  width?: number | string;
  /** Height, in px as a number or any CSS length as a string. */
  height?: number | string;
}

export interface DialogProps {
  /** Whether the dialog is showing. You own this. */
  open: boolean;
  /** Called on Escape and on a click outside the dialog. Set `open` to false in it. */
  onClose: () => void;
  /** The decision, as a question when there is one. Also the dialog's accessible name. */
  title: ReactNode;
  /** What will happen. */
  children: ReactNode;
  /** The footer buttons, main action last. */
  actions?: ReactNode;
}
export interface TooltipProps {
  /** The words in the tip. */
  text: ReactNode;
  /** The control: exactly one element that takes focus. */
  children: ReactElement;
}
export interface PopoverProps {
  /** The button's text, and the panel's accessible name. */
  label: string;
  /** The button's look. Default "secondary". */
  variant?: ButtonProps["variant"];
  /** Which side of the button the panel lines up with. Use `end` near the right edge. Default "start". */
  align?: "start" | "end";
  /** What the panel holds. */
  children: ReactNode;
}
export interface PaginationProps {
  /** The page on show, counting from 1. */
  page: number;
  /** How many pages there are. */
  pageCount: number;
  /** Called with the page to show. */
  onChange: (page: number) => void;
  /** Accessible name for the nav. Default "Pagination". */
  label?: string;
}

export interface NavLink {
  /** The link's text. */
  label: string;
  /** Where it goes. */
  href: string;
  /** This is the page on show. */
  current?: boolean;
}
export interface NavbarProps {
  /** The site's name. */
  brand: ReactNode;
  /** Where the name goes. Default "/". */
  brandHref?: string;
  /** The top-level pages, in order. */
  links: NavLink[];
  /** Accessible name for the nav. Default "Main". */
  label?: string;
  /** What sits at the right end: one button, or the theme switch. */
  children?: ReactNode;
}
export interface BreadcrumbsProps {
  /** From the top down. The last item is the current page. */
  items: { label: string; href?: string }[];
  /** Accessible name for the nav. Default "Breadcrumb". */
  label?: string;
}
export interface SideNavLink extends NavLink {
  /** A count at the right of the link. */
  badge?: ReactNode;
  /** Color of the badge. Default "neutral". */
  badgeTone?: BadgeProps["tone"];
}
export interface SideNavSection {
  /** A plain heading over the group. */
  heading?: string;
  /** The pages, in order. */
  links: SideNavLink[];
}
export interface SideNavProps {
  /** Groups of links. */
  sections: SideNavSection[];
  /** Accessible name for the nav. Default "Section". */
  label?: string;
}

export interface ToastProps {
  /** Sets the color and the icon. `warning` and `danger` get `role="alert"`, the others `role="status"`. Default "info". */
  tone?: "info" | "success" | "warning" | "danger";
  /** What happened, in a few words. */
  title?: ReactNode;
  /** One more line, when it helps. */
  children?: ReactNode;
  /** One small button, such as Undo. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds before `onDismiss` is called. The clock stops while the pointer or focus is on the toast. 0 keeps it until dismissed. Default 6000. */
  duration?: number;
  /** Called when the time is up or the × is pressed. Without it there is no × and no timer. */
  onDismiss?: () => void;
}
export interface ToasterProps {
  /** The toasts on screen, oldest first. `message` is the body; the rest matches Toast. */
  toasts: { id: string | number; tone?: ToastProps["tone"]; title?: ReactNode; message?: ReactNode; action?: ToastProps["action"]; duration?: number }[];
  /** Called with a toast's id when it should go. Take it out of `toasts`. */
  onDismiss: (id: string | number) => void;
}

export interface StatProps {
  /** The name of the measure. */
  label: ReactNode;
  /** The number, already formatted. */
  value: ReactNode;
  /** The unit, smaller and muted after the number. */
  unit?: ReactNode;
  /** The change in words, such as "24% from 828 in 2025". */
  delta?: ReactNode;
  /** Which way `delta` went: an arrow, and a word for screen readers. */
  trend?: "up" | "down" | "flat";
  /** Whether the change is good or bad. Up is not always good, so leave it out when it isn't clear. */
  tone?: "success" | "danger";
  /** A muted line at the bottom. */
  note?: ReactNode;
  /** The comparison that gives the number meaning: "10 days before the Apr 6 average". */
  compare?: ReactNode;
  /** A bar to `value` with a tick at `ref`, both 0 to 1. */
  meter?: { value: number; ref: number };
  /** A sparkline under the value. */
  spark?: SparklineProps;
  /** Draw the meter and sparkline in the story color (chart-focus). */
  focus?: boolean;
}
export interface StatStripProps {
  /** Accessible name for the group. */
  label?: string;
  /** Extra class on the strip. */
  className?: string;
  /** Three or four `<Stat>`s. */
  children?: ReactNode;
}
export interface SparklineProps {
  /** The values in order. null leaves the point out. */
  values: (number | null)[];
  /** What a screen reader says. Leave it out only when the text beside it says the same. */
  label?: string;
  /** The bottom of the scale. Left out, the lowest value. */
  min?: number;
  /** The top of the scale. Left out, the highest value. */
  max?: number;
  /** Shade a normal range: [low, high]. */
  band?: [number, number];
  /** A dot on the last value. Default true. */
  dot?: boolean;
  /** More classes. */
  className?: string;
}
export interface ReportHeaderProps {
  /** Topic · place, set in small caps. */
  kicker?: ReactNode;
  /** The headline: the finding, not the topic. Drawn as the page's `<h1>`. */
  title: ReactNode;
  /** One or two sentences under the headline. */
  dek?: ReactNode;
  /** The byline's parts, joined with dots: author, date published, data as of. */
  byline?: ReactNode[];
  /** Extra class on the header, such as `bb-head--compact`. */
  className?: string;
  /** Anything after the byline. */
  children?: ReactNode;
}
export interface TakeawayProps {
  /** The small heading, and the accessible name. Default "The short version". */
  label?: string;
  /** The findings, three or four of them. */
  items: ReactNode[];
  /** Number the findings instead of marking them with a dash. */
  ordered?: boolean;
  /** Extra class on the box. */
  className?: string;
}
export interface CaveatProps {
  /** The small heading. Default "What this doesn't show". */
  label?: string;
  /** Extra class on the box. */
  className?: string;
  /** One or more paragraphs. */
  children?: ReactNode;
}
export interface UpdateProps {
  /** The date, as it should read: "Apr 15, 2026". It follows the word "Updated" or "Correction". */
  date?: string;
  /** A correction rather than an update. */
  correction?: boolean;
  /** Extra class on the paragraph. */
  className?: string;
  /** What changed, and whether a finding changed. */
  children?: ReactNode;
}
export interface MethodsProps {
  /** The line that opens it. Default "How we did this". */
  summary?: ReactNode;
  /** Start unfolded. */
  open?: boolean;
  /** Extra class on the `<details>`. */
  className?: string;
  /** The methods text. */
  children?: ReactNode;
}
export interface Source {
  /** The id a marker points at, such as `src-census`. */
  id: string;
  /** The source's name. */
  title: ReactNode;
  /** Its address. The title becomes the link. */
  href?: string;
  /** Muted details after the title: publisher, table, date read. */
  meta?: ReactNode;
}
export interface SourcesProps {
  /** The sources, in the order they are numbered. */
  items: Source[];
  /** Extra class on the list. */
  className?: string;
}
export interface CiteProps {
  /** The `id` of the source it points at. */
  source: string;
  /** The number to show. It is not worked out for you: use the source's place in the list. */
  n: number;
}
export interface SegmentedProps {
  /** Two to six options: strings, or `{ value, label }`. */
  options: (string | { value: string; label: ReactNode })[];
  /** The option that is picked. You keep the state. */
  value: string;
  /** Called with the value picked. */
  onChange?: (value: string) => void;
  /** Accessible name for the group. */
  label: string;
  /** Extra class on the group. */
  className?: string;
}
export interface BarsRow {
  /** The row's name. */
  label: string;
  /** Its number. */
  value: number;
  /** A small line under the name. */
  sub?: ReactNode;
  /** An estimate, drawn hatched. Default false. */
  estimate?: boolean;
}
export interface BarsProps {
  /** The bars, top to bottom. */
  rows: BarsRow[];
  /** Draws the number at the right. */
  format?: (value: number, row: BarsRow) => ReactNode;
  /** The name, or names, the text is about. They take the story color and the rest turn gray. */
  focus?: string | string[];
  /** The value of a full-length bar. Without it, the largest value. */
  max?: number;
  /** A name for the list, for screen readers. */
  label?: string;
  /** Draw left or right of a center line, by the value's sign. */
  diverging?: boolean;
  /** With `diverging`, what each side means: left and right, or left, center and right. */
  ends?: ReactNode[];
  /** With `diverging`, the colors for below and above zero, such as `["var(--party-dem)", "var(--party-rep)"]`. */
  colors?: [string, string];
  /** With `diverging`, `"dot"` draws a dot on a stem in place of the bar. Default "bar". */
  mark?: "bar" | "dot";
  /** With `diverging`, the text for a row with no value. Default "No data". */
  na?: string;
  /** Makes each row a button. */
  onPick?: (row: BarsRow) => void;
  /** More classes on the list. */
  className?: string;
}
export interface LegendProps {
  /** The measure and its unit. */
  title?: ReactNode;
  /** Categories: a swatch and a name each. */
  items?: { label: string; color: string }[];
  /** A ramp's colors, lowest first. Use it with `min` and `max`. */
  ramp?: string[];
  /** The value at the low end of the ramp. */
  min?: ReactNode;
  /** The value at the high end. */
  max?: ReactNode;
  /** Text for the no-data swatch. Left out, no swatch. */
  noData?: string;
}

export declare function Button(p: ButtonProps): JSX.Element;
export declare function Field(p: FieldProps): JSX.Element;
export declare function Choice(p: ChoiceProps): JSX.Element;
export declare function Badge(p: BadgeProps): JSX.Element;
export declare function Alert(p: AlertProps): JSX.Element;
export declare function Tabs(p: TabsProps): JSX.Element;
export declare function Table<Row>(p: TableProps<Row>): JSX.Element;
export declare function Select(p: SelectProps): JSX.Element;
export declare function Spinner(p: SpinnerProps): JSX.Element;
export declare function Skeleton(p: SkeletonProps): JSX.Element;
export declare function Dialog(p: DialogProps): JSX.Element;
export declare function Tooltip(p: TooltipProps): JSX.Element;
export declare function Popover(p: PopoverProps): JSX.Element;
export declare function Pagination(p: PaginationProps): JSX.Element;
export declare function Navbar(p: NavbarProps): JSX.Element;
export declare function Breadcrumbs(p: BreadcrumbsProps): JSX.Element;
export declare function SideNav(p: SideNavProps): JSX.Element;
export declare function Toast(p: ToastProps): JSX.Element;
export declare function Toaster(p: ToasterProps): JSX.Element;
export declare function Stat(p: StatProps): JSX.Element;
export declare function Legend(p: LegendProps): JSX.Element;
export declare function StatStrip(p: StatStripProps): JSX.Element;
export declare function Sparkline(p: SparklineProps): JSX.Element | null;
export declare function ReportHeader(p: ReportHeaderProps): JSX.Element;
export declare function Takeaway(p: TakeawayProps): JSX.Element;
export declare function Caveat(p: CaveatProps): JSX.Element;
export declare function Update(p: UpdateProps): JSX.Element;
export declare function Methods(p: MethodsProps): JSX.Element;
export declare function Sources(p: SourcesProps): JSX.Element;
export declare function Cite(p: CiteProps): JSX.Element;
export declare function Segmented(p: SegmentedProps): JSX.Element;
export declare function Bars(p: BarsProps): JSX.Element;
