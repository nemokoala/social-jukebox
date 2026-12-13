import type { ComponentProps } from "react";
import type { VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";
import { badgeVariants, useAppearance } from "./appearance";

type BadgeProps = ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean };
function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot.Root : "span";
  const styles = useAppearance();
  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(styles.badgeVariants({ variant }), className)}
      {...props}
    />
  );
}
export { Badge, badgeVariants };
