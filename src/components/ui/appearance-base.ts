// 세 테마가 함께 쓰는 Button·Input·Textarea·Card·Dialog·Badge·Tabs 스타일. 앱에도 같은 파일로 들어간다.
// 크기·모서리·글자·색은 styles/nemo.css의 --comp-*·--sys-* 값을 읽는다. 앱의 Tailwind 매핑에
// 기대지 않도록 색 이름(bg-primary 등)은 쓰지 않는다. 서비스 고유 표현은 각 테마의
// appearance.ts가 여기에 클래스를 덧붙여 만든다. 여기서는 클래스를 빼거나 서비스로 분기하지 않는다.
import { cva } from "class-variance-authority";

// ─── Button ─────────────────────────────────────────────────────────────
const base = [
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-(--comp-control-radius) font-(--comp-button-font-weight)",
  "outline-none focus-visible:ring-(length:--comp-focus-ring-width) focus-visible:ring-(--comp-focus-ring-color) focus-visible:ring-offset-[length:var(--comp-focus-ring-offset)] focus-visible:ring-offset-(--comp-focus-ring-offset-color)",
  "disabled:pointer-events-none",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--comp-button-icon-size)",
];

const variant = {
  default:
    "bg-(--comp-button-primary-bg) text-(--comp-button-primary-fg) shadow-(--comp-button-primary-shadow) hover:bg-(--comp-button-primary-bg-hover)",
  soft: "bg-(--sys-color-primary-soft) text-(--sys-color-primary-soft-foreground) hover:bg-(--sys-color-primary-soft-hover)",
  destructive:
    "bg-(--sys-color-destructive) text-(--sys-color-destructive-foreground) hover:bg-(--sys-color-destructive-hover)",
  outline:
    "bg-(--comp-button-outline-bg) text-(--comp-button-outline-fg) shadow-(--comp-button-outline-shadow) ring-1 ring-inset ring-(--comp-button-outline-border) hover:bg-(--comp-button-outline-bg-hover) hover:text-(--comp-button-outline-fg-hover)",
  secondary:
    "bg-(--sys-color-secondary) text-(--sys-color-secondary-foreground)",
  ghost:
    "text-(--comp-button-ghost-fg) hover:bg-(--comp-button-ghost-bg-hover) hover:text-(--comp-button-ghost-fg-hover)",
  muted:
    "text-(--sys-color-muted-foreground) hover:bg-(--comp-button-ghost-bg-hover) hover:text-(--sys-color-foreground)",
  "danger-ghost":
    "text-(--sys-color-muted-foreground) hover:bg-(--sys-color-destructive)/10 hover:text-(--sys-color-destructive)",
  reaction:
    "bg-(--comp-button-reaction-fg)/10 text-(--comp-button-reaction-fg) ring-1 ring-inset ring-(--comp-button-reaction-fg)/30 hover:bg-(--comp-button-reaction-fg)/15",
  solid:
    "bg-(--comp-button-floating-bg) text-(--comp-button-primary-fg) hover:bg-(--comp-button-floating-bg-hover)",
  floating:
    "bg-(--comp-button-floating-bg) text-(--comp-button-primary-fg) shadow-lg shadow-(color:--sys-color-primary)/25 hover:bg-(--comp-button-floating-bg-hover)",
  glass:
    "bg-(--sys-color-card)/70 text-(--sys-color-foreground) ring-1 ring-(--sys-color-border) backdrop-blur hover:bg-(--sys-color-card)",
  link: "text-(--sys-color-primary) underline-offset-4 hover:underline",
  // 사진·앨범 아트·검은 스크림 위에 얹는 버튼. 색은 --sys-color-on-media(라이트·다크 모두 흰색)에서 온다.
  overlay:
    "text-(--comp-button-overlay-fg) hover:bg-(--comp-button-overlay-bg-hover) hover:text-(--comp-button-overlay-fg-hover)",
};

const size = {
  default:
    "h-(--comp-control-h-md) px-(--comp-button-px-md) py-(--comp-button-py) text-(length:--comp-button-font-size-md) leading-(--comp-button-leading-md) has-[>svg]:px-(--comp-button-icon-px-md)",
  // 카드 하단처럼 촘촘한 줄에 들어가는 작은 버튼
  xs: "h-(--comp-control-h-xs) gap-1 rounded-(--comp-control-radius-xs) px-(--comp-button-px-xs) text-(length:--comp-button-font-size-xs) leading-(--comp-button-leading-xs) has-[>svg]:px-(--comp-button-icon-px-xs) [&_svg:not([class*='size-'])]:size-(--comp-button-icon-size-xs)",
  sm: "h-(--comp-control-h-sm) gap-1.5 px-(--comp-button-px-sm) text-(length:--comp-button-font-size-sm) leading-(--comp-button-leading-sm) has-[>svg]:px-(--comp-button-icon-px-sm)",
  field:
    "h-(--comp-field-h) gap-1.5 px-(--comp-button-px-sm) text-(length:--comp-button-font-size-sm) leading-(--comp-button-leading-sm) has-[>svg]:px-(--comp-button-icon-px-sm)",
  lg: "h-(--comp-control-h-lg) px-(--comp-button-px-lg) text-(length:--comp-button-font-size-lg) leading-(--comp-button-leading-lg) has-[>svg]:px-(--comp-button-icon-px-lg)",
  icon: "size-(--comp-button-square-md)",
  "icon-xs":
    "size-(--comp-button-square-xs) rounded-(--comp-control-radius-xs) [&_svg:not([class*='size-'])]:size-(--comp-button-icon-size-xs)",
  // 표 셀처럼 작은 입력칸과 나란히 놓이는 아이콘 버튼
  "icon-sm": "size-(--comp-button-square-sm)",
  "icon-control": "size-(--comp-control-h-md)",
  "icon-lg": "size-(--comp-button-square-lg)",
};

type Variant = keyof typeof variant;
type Size = keyof typeof size;

// 공통 클래스 뒤에 테마가 준 클래스를 같은 variant·size 자리에 붙인다.
function extend<K extends string>(
  common: Record<K, string>,
  extra: Partial<Record<K, string>> = {},
) {
  const result = {} as Record<K, (string | undefined)[]>;
  for (const key in common) result[key] = [common[key], extra[key]];
  return result;
}

export function buttonStyles(extra: {
  base: string;
  variant?: Partial<Record<Variant, string>>;
  size?: Partial<Record<Size, string>>;
  // variant 클래스는 size보다 앞에 놓여 병합에서 진다. size를 이겨야 하는 클래스는 여기에 둔다.
  compoundVariants?: { variant: Variant; className: string }[];
}) {
  return cva([base, extra.base], {
    variants: {
      variant: extend(variant, extra.variant),
      size: extend(size, extra.size),
    },
    compoundVariants: extra.compoundVariants,
    defaultVariants: { variant: "default", size: "default" },
  });
}

// 누르면 살짝 줄어드는 버튼 (NemoDrop·JukeRoom)
export const pressable =
  "relative cursor-pointer select-none transition-[background-color,color,box-shadow,transform] duration-(--sys-motion-fast) active:scale-[0.98]";

// 아이콘 버튼 안에 글자가 들어갈 때의 글자 크기 (ImageGen·JukeRoom)
export const iconButtonText =
  "text-(length:--comp-button-font-size-md) leading-(--comp-button-leading-md)";

// 텍스트 흐름 안에 놓이는 링크 버튼. 높이와 좌우 여백을 없앤다 (NemoDrop·JukeRoom)
export const inlineLink = {
  variant: "h-auto px-0",
  compoundVariants: [
    { variant: "link" as const, className: "h-auto px-0 has-[>svg]:px-0" },
  ],
};

// ─── Input · Textarea ───────────────────────────────────────────────────
export const field = [
  "w-full min-w-0 border border-(--comp-field-border) bg-(--comp-field-bg) text-(length:--comp-field-font-size) leading-(--comp-field-leading) shadow-(--comp-field-shadow) outline-none",
  "placeholder:text-(--comp-field-placeholder)",
  "focus-visible:border-(--comp-field-border-focus) focus-visible:ring-(length:--comp-field-focus-ring-width) focus-visible:ring-(--comp-field-focus-ring-color)",
  "aria-invalid:border-(--sys-color-destructive) aria-invalid:ring-(--comp-field-invalid-ring-color)",
  "disabled:cursor-not-allowed disabled:opacity-50",
];

// hover 테두리와 포커스 배경까지 토큰으로 바꾸는 입력 (NemoDrop·JukeRoom)
export const fieldStates = [
  "text-(--sys-color-foreground) transition-[border-color,box-shadow,background-color] duration-(--sys-motion-fast)",
  "hover:border-(--comp-field-border-hover) focus-visible:bg-(--comp-field-bg-focus)",
];

export const fieldSelection =
  "selection:bg-(--sys-color-primary) selection:text-(--sys-color-primary-foreground)";

export const fieldShape = "rounded-(--comp-field-radius) px-(--comp-field-px)";

export const fieldHeight = "h-(--comp-field-h)";

export const fileButton =
  "file:inline-flex file:h-7 file:border-0 file:bg-transparent file:font-medium file:text-(--sys-color-foreground)";

export const textarea =
  "min-h-(--comp-textarea-min-h) rounded-(--comp-textarea-radius) px-(--comp-field-px) py-(--comp-textarea-py) leading-(--comp-textarea-leading)";

// ─── Card ───────────────────────────────────────────────────────────────
export const card = {
  Card: "flex flex-col gap-(--comp-card-gap) rounded-(--comp-panel-radius) border border-(--comp-card-border) bg-(--comp-card-bg) py-(--comp-panel-padding) text-(--comp-card-fg) shadow-(--comp-card-shadow)",
  CardHeader:
    "grid auto-rows-min items-start gap-(--comp-card-header-gap) px-(--comp-panel-padding)",
  CardTitle:
    "text-(length:--comp-card-title-font-size) leading-(--comp-card-title-leading) font-(--comp-card-title-weight) tracking-(--comp-card-title-tracking)",
  CardDescription:
    "text-(length:--sys-text-label) leading-(--sys-text-label-leading) text-(--sys-color-muted-foreground)",
  CardAction: "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
  CardContent: "px-(--comp-panel-padding)",
  CardFooter: "flex items-center px-(--comp-panel-padding)",
};

// CardAction 자리와 구분선(border-b·border-t)이 있을 때의 여백 (ImageGen·JukeRoom)
export const cardSections = {
  CardHeader:
    "@container/card-header grid-rows-[auto_auto] has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-(--comp-panel-padding)",
  CardFooter: "[.border-t]:pt-(--comp-panel-padding)",
};

// ─── Dialog ─────────────────────────────────────────────────────────────
const dialogMotion =
  "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";

export const dialog = {
  DialogOverlay: [dialogMotion, "fixed inset-0 z-50 bg-(--comp-dialog-scrim)"],
  DialogContent: [
    dialogMotion,
    "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 duration-(--comp-dialog-duration)",
    "fixed top-[50%] left-[50%] z-50 grid translate-x-[-50%] translate-y-[-50%] gap-4",
    "rounded-(--comp-dialog-radius) border border-(--sys-color-border) bg-(--comp-dialog-bg) p-(--comp-dialog-padding) text-(--comp-dialog-fg) shadow-(--sys-shadow-overlay)",
  ],
  // 오른쪽 위 닫기 버튼. 위치·크기·hover는 테마가 정한다.
  DialogClose:
    "absolute disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0",
  DialogHeader: "flex flex-col gap-2 text-center sm:text-left",
  DialogFooter: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
  DialogTitle:
    "text-(length:--comp-dialog-title-font-size) leading-(--comp-dialog-title-leading) font-(--comp-dialog-title-weight) tracking-(--comp-dialog-title-tracking)",
  DialogDescription:
    "text-(length:--sys-text-label) leading-(--sys-text-label-leading) text-(--sys-color-muted-foreground)",
};

// 화면 폭에 맞추고 넓은 화면에서만 최대 폭을 두는 대화상자 (NemoDrop·JukeRoom)
export const dialogFluid =
  "w-full max-w-[calc(100%-2rem)] outline-none sm:max-w-lg";

// ─── Badge ──────────────────────────────────────────────────────────────
const badge =
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-(--comp-badge-radius) px-(--comp-badge-px) py-(--comp-badge-py) text-(length:--sys-text-caption) leading-(--sys-text-caption-leading) font-(--comp-badge-font-weight) [&>svg]:pointer-events-none [&>svg]:size-3";

// [a&]: 링크로 쓰일 때만 hover 색을 바꾼다.
const badgeVariant = {
  default:
    "bg-(--comp-badge-primary-bg) text-(--comp-badge-primary-fg) [a&]:hover:bg-(--comp-badge-primary-bg-hover)",
  secondary:
    "bg-(--sys-color-secondary) text-(--sys-color-secondary-foreground)",
  destructive:
    "bg-(--comp-badge-destructive-bg) text-(--comp-badge-destructive-fg) [a&]:hover:bg-(--comp-badge-destructive-bg-hover)",
  soft: "bg-(--sys-color-primary-soft) text-(--sys-color-primary-soft-foreground)",
  // 테두리만 있는 배지. 테두리 표현(border·ring)과 글자색은 테마가 정한다.
  outline: "",
  neutral: "bg-(--sys-color-muted) text-(--sys-color-muted-foreground)",
};

export function badgeStyles(extra: {
  base?: string;
  variant?: Partial<Record<keyof typeof badgeVariant, string>>;
}) {
  return cva([badge, extra.base], {
    variants: { variant: extend(badgeVariant, extra.variant) },
    defaultVariants: { variant: "default" },
  });
}

// 테두리 자리와 포커스·오류 링을 가진 배지 (ImageGen·JukeRoom)
export const badgeBordered =
  "border focus-visible:border-(--sys-color-ring) focus-visible:ring-[3px] focus-visible:ring-(--sys-color-ring)/50 aria-invalid:border-(--sys-color-destructive) aria-invalid:ring-(--sys-color-destructive)/20 dark:aria-invalid:ring-(--sys-color-destructive)/40 transition-[color,box-shadow]";

// Tabs: 목록 모양은 variant가 정하고, 선택 표시(알약·밑줄)는 sliding-indicator가 한 요소로 그린다.
const tabsList = "group/segment group/tabs-list relative items-center";

const tabsListVariant = {
  // 바닥이 꺼진 트랙 위에 선택된 칸만 떠오른다.
  default:
    "gap-(--comp-tabs-gap) rounded-(--comp-tabs-radius) bg-(--sys-color-muted) p-1",
  // 밑줄형. 2단계 선택에 쓴다.
  line: "gap-5 border-b border-(--sys-color-border-subtle)",
};

export function tabsListStyles(extra: {
  base?: string;
  variant?: Partial<Record<keyof typeof tabsListVariant, string>>;
}) {
  return cva([tabsList, extra.base], {
    variants: { variant: extend(tabsListVariant, extra.variant) },
    defaultVariants: { variant: "default" },
  });
}

// 내용 너비만 차지하는 목록(ImageGen·JukeRoom)
export const tabsInline =
  "inline-flex w-fit justify-center text-(--sys-color-muted-foreground)";

export const tabs = {
  Tabs: "flex flex-col gap-2",
  TabsTrigger: [
    // relative: 절대 위치인 선택 표시보다 위에 글자가 그려지게 한다.
    "relative inline-flex flex-1 items-center justify-center rounded-(--comp-tabs-indicator-radius) text-(length:--sys-text-label) leading-(--sys-text-label-leading) font-(--comp-tabs-trigger-font-weight) whitespace-nowrap text-(--comp-tabs-trigger-fg) outline-none",
    "hover:text-(--sys-color-foreground) disabled:pointer-events-none disabled:opacity-(--comp-tabs-disabled-opacity) data-[state=active]:text-(--sys-color-foreground)",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    // 선택 표시가 준비되기 전(하이드레이션 전)에만 트리거가 직접 그린다.
    "data-[state=active]:bg-(--comp-tabs-indicator-bg) data-[state=active]:shadow-(--comp-tabs-selected-shadow) group-data-[indicator]/segment:data-[state=active]:bg-transparent group-data-[indicator]/segment:data-[state=active]:shadow-none",
    "group-data-[variant=line]/tabs-list:flex-none group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:pb-2.5 group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none",
    "group-data-[variant=line]/tabs-list:data-[state=active]:after:absolute group-data-[variant=line]/tabs-list:data-[state=active]:after:inset-x-0 group-data-[variant=line]/tabs-list:data-[state=active]:after:-bottom-px group-data-[variant=line]/tabs-list:data-[state=active]:after:h-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:rounded-full group-data-[variant=line]/tabs-list:data-[state=active]:after:bg-(--sys-color-primary) group-data-[indicator]/segment:after:hidden",
  ].join(" "),
  // SlidingIndicator의 기본 모양 위에 덧씌운다. 밑줄형은 상자를 비우고 아래 선만 남긴다.
  TabsIndicator: [
    "rounded-(--comp-tabs-indicator-radius) bg-(--comp-tabs-indicator-bg) ease-(--comp-tabs-indicator-ease) data-[disabled]:opacity-(--comp-tabs-disabled-opacity) motion-safe:group-data-[indicator]/segment:duration-(--comp-tabs-indicator-duration)",
    "group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:shadow-none group-data-[variant=line]/tabs-list:ring-0",
    "group-data-[variant=line]/tabs-list:after:absolute group-data-[variant=line]/tabs-list:after:inset-x-0 group-data-[variant=line]/tabs-list:after:-bottom-px group-data-[variant=line]/tabs-list:after:h-0.5 group-data-[variant=line]/tabs-list:after:rounded-full group-data-[variant=line]/tabs-list:after:bg-(--sys-color-primary)",
  ].join(" "),
  TabsContent: "flex-1 outline-none",
};
