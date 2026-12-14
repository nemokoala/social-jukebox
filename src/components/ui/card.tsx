import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

import { useAppearance } from "./appearance";

export function Card({
  className,
  variant,
  ...props
}: ComponentProps<"div"> & {
  variant?: "default" | "flush" | "media" | "error" | "raised" | "subtle";
}) {
  const styles = useAppearance();
  return (
    <div
      data-slot="card"
      className={cn(
        styles.Card,
        variant === "flush" && "gap-0 py-0",
        variant === "media" &&
          "h-full gap-1 border-0 py-0 bg-(--comp-card-media-bg) shadow-none",
        variant === "error" &&
          "border-(--sys-color-destructive)/30 bg-(--sys-color-destructive)/5 px-(--comp-panel-padding)",
        variant === "subtle" &&
          "border-0 bg-(--sys-color-muted)/20 shadow-(--sys-shadow-overlay)",
        variant === "raised" &&
          "border-0 py-0 bg-(--sys-color-card)/80 shadow-(--sys-shadow-overlay)",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  const styles = useAppearance();
  return (
    <div
      data-slot="card-header"
      className={cn(styles.CardHeader, className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"div">) {
  const styles = useAppearance();
  return (
    <div
      data-slot="card-title"
      className={cn(styles.CardTitle, className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: ComponentProps<"div">) {
  const styles = useAppearance();
  return (
    <div
      data-slot="card-description"
      className={cn(styles.CardDescription, className)}
      {...props}
    />
  );
}

export function CardAction({ className, ...props }: ComponentProps<"div">) {
  const styles = useAppearance();
  return (
    <div
      data-slot="card-action"
      className={cn(styles.CardAction, className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  const styles = useAppearance();
  return (
    <div
      data-slot="card-content"
      className={cn(styles.CardContent, className)}
      {...props}
    />
  );
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  const styles = useAppearance();
  return (
    <div
      data-slot="card-footer"
      className={cn(styles.CardFooter, className)}
      {...props}
    />
  );
}
