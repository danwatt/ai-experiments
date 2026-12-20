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
  /** Render a textarea instead of an input. */
  multiline?: boolean;
  /** Extra class on the control itself (the input), not the wrapper. */
  controlClassName?: string;
}

export interface ChoiceProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  type?: "checkbox" | "radio";
  label: ReactNode;
  hint?: ReactNode;
}

export interface BadgeProps {
  tone?: "neutral" | "brand" | "accent" | "highlight" | "accent-2" | "bluebonnet" | "paintbrush" | "firewheel" | "winecup" | "success" | "warning" | "danger";
  /** Leading status dot. */
  dot?: boolean;
  children: ReactNode;
}

export interface AlertProps {
  tone?: "info" | "success" | "warning" | "danger";
  title?: ReactNode;
  children?: ReactNode;
}

export interface TabsProps {
  items: { id: string; label: ReactNode; content: ReactNode }[];
  /** Accessible name for the tab list. */
  label?: string;
  defaultId?: string;
  /** Controlled selection. */
  value?: string;
  onChange?: (id: string) => void;
}

export interface TableColumn<Row> {
  key: string;
  label: ReactNode;
  /** Header becomes a sort button. Uncontrolled tables sort rows by `row[key]`, or by `sortValue`. */
  sortable?: boolean;
  sortValue?: (row: Row) => string | number;
  /** Right-aligns the column; tabular figures are on for every cell. */
  numeric?: boolean;
  render?: (row: Row) => ReactNode;
}
export interface TableProps<Row = Record<string, unknown>> {
  columns: TableColumn<Row>[];
  rows: Row[];
  caption?: ReactNode;
  /** Tighter rows and smaller type, for dense data. Off by default. */
  compact?: boolean;
  /** Initial sort for an uncontrolled table. */
  defaultSort?: TableSort;
  /** Controlled sort. When set you sort `rows` yourself. Pass null for unsorted. */
  sort?: TableSort | null;
  onSort?: (sort: TableSort | null) => void;
}
export type TableSort = { key: string; dir: "ascending" | "descending" };

export interface SelectOption { value: string; label: ReactNode; disabled?: boolean }
export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Strings or { value, label }. You can also pass <option> children. */
  options?: (string | SelectOption)[];
  /** Hidden first option shown until the person chooses. */
  placeholder?: string;
  controlClassName?: string;
  children?: ReactNode;
}

export interface SpinnerProps {
  size?: "md" | "lg";
  /** Screen reader text. Default "Loading". Pass null to hide it (the parent already says it). */
  label?: string | null;
}
export interface SkeletonProps {
  shape?: "text" | "block" | "circle";
  /** With shape "text": stacked lines, the last one shorter. */
  lines?: number;
  width?: number | string;
  height?: number | string;
}

export interface DialogProps {
  open: boolean;
  /** Called on Escape, a backdrop click, or your own close button. Set `open` to false in it. */
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  /** Footer buttons. Primary action last. */
  actions?: ReactNode;
}
export interface TooltipProps {
  text: ReactNode;
  /** One focusable element. */
  children: ReactElement;
}
export interface PopoverProps {
  /** Trigger button text, also the panel's accessible name. */
  label: string;
  variant?: ButtonProps["variant"];
  align?: "start" | "end";
  children: ReactNode;
}
export interface PaginationProps {
  /** 1-based. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  label?: string;
}

export interface NavLink { label: string; href: string; current?: boolean }
export interface NavbarProps {
  brand: ReactNode;
  brandHref?: string;
  links: NavLink[];
  label?: string;
  /** Right-aligned slot for a button or menu. */
  children?: ReactNode;
}
export interface BreadcrumbsProps {
  /** The last item is the current page. */
  items: { label: string; href?: string }[];
  label?: string;
}
export interface SideNavProps {
  sections: { heading?: string; links: (NavLink & { badge?: ReactNode; badgeTone?: BadgeProps["tone"] })[] }[];
  label?: string;
}

export interface ToastProps {
  tone?: "info" | "success" | "warning" | "danger";
  title?: ReactNode;
  children?: ReactNode;
  action?: { label: string; onClick: () => void };
  /** Milliseconds before onDismiss fires. Default 6000, 0 keeps it until dismissed. Pauses on hover and focus. */
  duration?: number;
  onDismiss?: () => void;
}
export interface ToasterProps {
  toasts: { id: string | number; tone?: ToastProps["tone"]; title?: ReactNode; message?: ReactNode; action?: ToastProps["action"]; duration?: number }[];
  onDismiss: (id: string | number) => void;
}

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  /** Change text, e.g. "+8 vs last week". */
  delta?: ReactNode;
  /** Direction of the change. Read aloud and shown as an arrow. */
  trend?: "up" | "down" | "flat";
  /** Color of the change: whether it is good or bad. Up is not always good. */
  tone?: "success" | "danger";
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
export interface StatStripProps { label?: string; className?: string; children?: ReactNode }
export interface SparklineProps {
  values: (number | null)[];
  /** Accessible description. Without it the sparkline is decorative. */
  label?: string;
  min?: number;
  max?: number;
  /** Shade a normal range [lo, hi]. */
  band?: [number, number];
  /** End dot; default true. */
  dot?: boolean;
  className?: string;
}
export interface ReportHeaderProps {
  /** Topic · place, set in small caps. */
  kicker?: ReactNode;
  /** The finding, not the topic. */
  title: ReactNode;
  dek?: ReactNode;
  /** Byline parts, joined with middots: author, published, data as of. */
  byline?: ReactNode[];
  className?: string;
  children?: ReactNode;
}
export interface TakeawayProps { label?: string; items: ReactNode[]; ordered?: boolean; className?: string }
export interface CaveatProps { label?: string; className?: string; children?: ReactNode }
export interface UpdateProps { date?: string; correction?: boolean; className?: string; children?: ReactNode }
export interface MethodsProps { summary?: ReactNode; open?: boolean; className?: string; children?: ReactNode }
export interface Source { id: string; title: ReactNode; href?: string; meta?: ReactNode }
export interface SourcesProps { items: Source[]; className?: string }
export interface CiteProps { source: string; n: number }
export interface SegmentedProps {
  options: (string | { value: string; label: ReactNode })[];
  value: string;
  onChange?: (value: string) => void;
  label: string;
  className?: string;
}
export interface BarsRow { label: string; value: number; estimate?: boolean }
export interface BarsProps {
  rows: BarsRow[];
  format?: (value: number, row: BarsRow) => ReactNode;
  /** Label(s) drawn in chart-focus; the rest go to chart-context. */
  focus?: string | string[];
  max?: number;
  label?: string;
  className?: string;
}
export interface LegendProps {
  title?: ReactNode;
  /** Categories: swatch plus label. */
  items?: { label: string; color: string }[];
  /** A binned or continuous ramp, lowest first. Use with `min` and `max`. */
  ramp?: string[];
  min?: ReactNode;
  max?: ReactNode;
  /** Label for the no-data swatch. */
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
