import { cn } from "@/lib/utils";
import {
  badgeBordered,
  badgeStyles,
  buttonStyles,
  card,
  cardSections,
  dialog,
  dialogFluid,
  field as commonField,
  fieldHeight,
  fieldSelection,
  fieldShape,
  fieldStates,
  fileButton,
  iconButtonText,
  inlineLink,
  pressable,
  textarea,
} from "@/components/ui/appearance-base";

// 공통 스타일은 appearance-base.ts, 값은 styles/nemo.css의 --comp-*에 있다.
// 이 파일에는 JukeRoom만의 상태 표현(눌림, 오류 링, 변형별 hover)만 둔다.
export const buttonVariants = buttonStyles({
  base: cn(
    pressable,
    "disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-(--sys-color-destructive-soft)",
  ),
  variant: {
    default: "disabled:shadow-none",
    secondary: "hover:bg-(--sys-color-accent)",
    outline: "hover:ring-(--comp-button-outline-border-hover)",
    link: inlineLink.variant,
  },
  size: {
    icon: iconButtonText,
    "icon-xs": iconButtonText,
    "icon-sm": iconButtonText,
    "icon-lg": iconButtonText,
  },
  compoundVariants: inlineLink.compoundVariants,
});

export const badgeVariants = badgeStyles({
  base: cn(badgeBordered, "border-transparent"),
  variant: {
    secondary: "[a&]:hover:bg-(--sys-color-secondary)/90",
    destructive: "focus-visible:ring-(--sys-color-destructive)/20",
    outline:
      "border-(--sys-color-border) text-(--sys-color-foreground) [a&]:hover:bg-(--sys-color-accent)",
  },
});

const field = cn(commonField, fieldStates, fieldSelection);

// 높이는 input에서만 붙인다.
export const fieldClassName = cn(field, fieldShape, fileButton);

export const appearance = {
  buttonVariants,
  badgeVariants,
  input: cn(fieldClassName, fieldHeight),
  textarea: cn(field, textarea),
  ...card,
  CardHeader: cn(card.CardHeader, cardSections.CardHeader),
  CardFooter: cn(card.CardFooter, cardSections.CardFooter),
  ...dialog,
  DialogOverlay: cn(dialog.DialogOverlay),
  DialogContent: cn(dialog.DialogContent, dialogFluid),
  DialogClose: cn(
    dialog.DialogClose,
    "top-3 right-3 inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-(--sys-color-muted-foreground) ring-offset-(--sys-color-popover) transition-colors hover:bg-(--sys-color-accent) hover:text-(--sys-color-foreground) focus-visible:ring-2 focus-visible:ring-(--sys-color-ring) focus-visible:ring-offset-2 focus-visible:outline-hidden [&_svg:not([class*='size-'])]:size-4",
  ),
};

// 앱에서는 선택한 테마만 포함하고 카탈로그에서는 같은 인터페이스로 전환한다.
export function useAppearance() {
  return appearance;
}
