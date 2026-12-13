import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useAppearance } from "./appearance";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  const styles = useAppearance();
  return (
    <textarea
      data-slot="textarea"
      className={cn(styles.textarea, className)}
      {...props}
    />
  );
}
