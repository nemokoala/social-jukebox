import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useAppearance } from "./appearance";

export function Input({ className, type, ...props }: ComponentProps<"input">) {
  const styles = useAppearance();
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(styles.input, className)}
      {...props}
    />
  );
}
export { fieldClassName } from "./appearance";
export { Textarea } from "./textarea";
