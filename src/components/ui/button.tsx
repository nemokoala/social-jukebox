import type { ComponentProps } from "react";
import type { VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";
import { buttonVariants, useAppearance } from "./appearance";

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    shape?: "default" | "round";
  };
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  shape = "default",
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  const styles = useAppearance();
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(
        styles.buttonVariants({ variant, size, className }),
        shape === "round" && "rounded-full",
        "cursor-pointer",
      )}
      {...props}
    />
  );
}
export { Button, buttonVariants };
