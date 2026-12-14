import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useAppearance } from "./appearance";

export function Textarea({
  className,
  variant,
  ...props
}: ComponentProps<"textarea"> & {
  variant?: "default" | "code" | "embedded" | "muted";
}) {
  const styles = useAppearance();
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        styles.textarea,
        variant === "code" && "font-mono text-(length:--sys-text-label)",
        variant === "embedded" &&
          "border-0 bg-transparent px-2 shadow-none dark:bg-transparent",
        variant === "muted" &&
          "border-0 bg-(--sys-color-muted)/60 shadow-none dark:bg-(--sys-color-muted)/60",
        className,
      )}
      {...props}
    />
  );
}
