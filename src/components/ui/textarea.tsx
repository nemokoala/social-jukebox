import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useAppearance } from "./appearance";

const heights = {
  sm: "min-h-18",
  md: "min-h-20",
  lg: "min-h-24",
  xl: "min-h-30",
  "2xl": "min-h-56",
  "3xl": "min-h-72",
};

export function Textarea({
  className,
  variant,
  size,
  ...props
}: ComponentProps<"textarea"> & {
  size?: keyof typeof heights;
  variant?: "default" | "code" | "embedded" | "muted";
}) {
  const styles = useAppearance();
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        styles.textarea,
        size && heights[size],
        variant === "code" && "font-mono text-(length:--sys-text-label)",
        variant === "embedded" &&
          "border-0 bg-transparent px-2 shadow-none focus-visible:ring-0 dark:bg-transparent",
        variant === "muted" &&
          "border-0 bg-(--sys-color-muted)/60 shadow-none dark:bg-(--sys-color-muted)/60",
        className,
      )}
      {...props}
    />
  );
}
