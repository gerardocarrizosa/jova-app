import clsx from "clsx";
import type { HTMLAttributes } from "react";

type BadgeVariant =
  | "primary"
  | "secondary"
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "error";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
  size?: "sm" | "md";
  soft?: boolean;
  outline?: boolean;
};

export function Badge({
  variant = "neutral",
  size = "md",
  soft = false,
  outline = false,
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={clsx(
        "badge",
        `badge-${variant}`,
        size === "sm" && "badge-sm",
        soft && "badge-soft",
        outline && "badge-outline",
        className,
      )}
      {...props}
    />
  );
}
