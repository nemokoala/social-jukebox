import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useAppearance } from "./appearance";

type InputProps = ComponentProps<"input"> & {
  adornment?: "start" | "end";
  locked?: boolean;
  compact?: boolean;
};
export function Input({
  className,
  type,
  adornment,
  locked,
  compact,
  ...props
}: InputProps) {
  const styles = useAppearance();
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        styles.input,
        adornment === "start" && "ps-9",
        adornment === "end" && "pe-11",
        locked && "disabled:opacity-100",
        compact && "h-(--comp-control-h-sm) shadow-none",
        className,
      )}
      {...props}
    />
  );
}
export { fieldClassName } from "./appearance";
export { Textarea } from "./textarea";
