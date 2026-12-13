import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

// 크기·모서리·글자·주요 색은 styles/nemo.css의 --comp-* 값을 쓴다.
// 앱의 Tailwind 매핑에 기대지 않도록 색은 --sys-* 변수로 직접 지정한다.
const focusRing =
  "outline-none focus-visible:ring-(length:--comp-focus-ring-width) focus-visible:ring-(--comp-focus-ring-color) focus-visible:ring-offset-[length:var(--comp-focus-ring-offset)] focus-visible:ring-offset-(--comp-focus-ring-offset-color)";

export const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-(--comp-control-radius) font-(--comp-button-font-weight) select-none",
    "transition-[background-color,color,box-shadow,transform] duration-(--sys-motion-fast) active:scale-[0.98]",
    focusRing,
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-invalid:ring-2 aria-invalid:ring-(--sys-color-destructive-soft)",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--comp-button-icon-size)",
  ],
  {
    variants: {
      variant: {
        default:
          "bg-(--comp-button-primary-bg) text-(--comp-button-primary-fg) shadow-(--comp-button-primary-shadow) hover:bg-(--comp-button-primary-bg-hover) disabled:shadow-none",
        secondary:
          "bg-(--sys-color-secondary) text-(--sys-color-secondary-foreground) hover:bg-(--sys-color-accent)",
        outline:
          "bg-(--comp-button-outline-bg) text-(--comp-button-outline-fg) shadow-(--comp-button-outline-shadow) ring-1 ring-(--comp-button-outline-border) ring-inset hover:bg-(--comp-button-outline-bg-hover) hover:text-(--comp-button-outline-fg-hover) hover:ring-(--comp-button-outline-border-hover)",
        ghost:
          "text-(--comp-button-ghost-fg) hover:bg-(--comp-button-ghost-bg-hover) hover:text-(--comp-button-ghost-fg-hover)",
        soft: "bg-(--sys-color-primary-soft) text-(--sys-color-primary-soft-foreground) hover:bg-(--sys-color-primary-soft-hover)",
        destructive:
          "bg-(--sys-color-destructive) text-(--sys-color-destructive-foreground) hover:bg-(--sys-color-destructive-hover)",
        link: "h-auto px-0 text-(--sys-color-primary) underline-offset-4 hover:underline",
        // 앨범 아트 위에 얹는 버튼. 색은 --sys-color-on-media(라이트·다크 모두 흰색)에서 온다.
        overlay:
          "text-(--comp-button-overlay-fg) hover:bg-(--comp-button-overlay-bg-hover) hover:text-(--comp-button-overlay-fg-hover)",
      },
      size: {
        default:
          "h-(--comp-control-h-md) px-(--comp-button-px-md) py-(--comp-button-py) text-(length:--comp-button-font-size-md) leading-(--comp-button-leading-md) has-[>svg]:px-(--comp-button-icon-px-md)",
        xs: "h-(--comp-control-h-xs) gap-1 rounded-(--comp-control-radius-xs) px-(--comp-button-px-xs) text-(length:--comp-button-font-size-xs) leading-(--comp-button-leading-xs) has-[>svg]:px-(--comp-button-icon-px-xs) [&_svg:not([class*='size-'])]:size-(--comp-button-icon-size-xs)",
        sm: "h-(--comp-control-h-sm) gap-1.5 px-(--comp-button-px-sm) text-(length:--comp-button-font-size-sm) leading-(--comp-button-leading-sm) has-[>svg]:px-(--comp-button-icon-px-sm)",
        lg: "h-(--comp-control-h-lg) px-(--comp-button-px-lg) text-(length:--comp-button-font-size-lg) leading-(--comp-button-leading-lg) has-[>svg]:px-(--comp-button-icon-px-lg)",
        icon: "size-(--comp-button-square-md) text-(length:--comp-button-font-size-md) leading-(--comp-button-leading-md)",
        "icon-xs":
          "size-(--comp-button-square-xs) rounded-(--comp-control-radius-xs) text-(length:--comp-button-font-size-md) leading-(--comp-button-leading-md) [&_svg:not([class*='size-'])]:size-(--comp-button-icon-size-xs)",
        "icon-sm":
          "size-(--comp-button-square-sm) text-(length:--comp-button-font-size-md) leading-(--comp-button-leading-md)",
        "icon-lg":
          "size-(--comp-button-square-lg) text-(length:--comp-button-font-size-md) leading-(--comp-button-leading-md)",
      },
    },
    compoundVariants: [
      { variant: "link", className: "h-auto px-0 has-[>svg]:px-0" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const field = cn(
  "w-full min-w-0 border border-(--comp-field-border) bg-(--comp-field-bg) text-(length:--comp-field-font-size) leading-(--comp-field-leading) text-(--sys-color-foreground) shadow-(--comp-field-shadow) outline-none",
  "transition-[border-color,box-shadow,background-color] duration-(--sys-motion-fast)",
  "placeholder:text-(--comp-field-placeholder) selection:bg-(--sys-color-primary) selection:text-(--sys-color-primary-foreground) hover:border-(--comp-field-border-hover)",
  "focus-visible:border-(--comp-field-border-focus) focus-visible:bg-(--comp-field-bg-focus) focus-visible:ring-(length:--comp-field-focus-ring-width) focus-visible:ring-(--comp-field-focus-ring-color)",
  "disabled:cursor-not-allowed disabled:opacity-50",
  "aria-invalid:border-(--sys-color-destructive) aria-invalid:ring-(--comp-field-invalid-ring-color)",
);

export const fieldClassName = cn(
  field,
  "rounded-(--comp-field-radius) px-(--comp-field-px)",
  "file:inline-flex file:h-7 file:border-0 file:bg-transparent file:font-medium file:text-(--sys-color-foreground)",
);

export const appearance = {
  buttonVariants,
  input: cn(fieldClassName, "h-(--comp-field-h)"),
  textarea: cn(
    field,
    "min-h-(--comp-textarea-min-h) rounded-(--comp-textarea-radius) px-(--comp-field-px) py-(--comp-textarea-py) leading-(--comp-textarea-leading)",
  ),
  Card: "flex flex-col gap-(--comp-card-gap) rounded-(--comp-panel-radius) border border-(--comp-card-border) bg-(--comp-card-bg) py-(--comp-panel-padding) text-(--comp-card-fg) shadow-(--comp-card-shadow)",
  CardHeader:
    "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-(--comp-card-header-gap) px-(--comp-panel-padding) has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-(--comp-panel-padding)",
  CardTitle:
    "text-(length:--comp-card-title-font-size) leading-(--comp-card-title-leading) font-(--comp-card-title-weight) tracking-(--comp-card-title-tracking)",
  CardDescription:
    "text-(length:--sys-text-label) leading-(--sys-text-label-leading) text-(--sys-color-muted-foreground)",
  CardAction: "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
  CardContent: "px-(--comp-panel-padding)",
  CardFooter:
    "flex items-center px-(--comp-panel-padding) [.border-t]:pt-(--comp-panel-padding)",
};

// 앱에서는 선택한 테마만 포함하고 카탈로그에서는 같은 인터페이스로 전환한다.
export function useAppearance() {
  return appearance;
}
