import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "neutral"
  | "outline"
  | "ghost"
  | "soft"
  | "error";

type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  square?: boolean;
  loading?: boolean;
};

export function Button({
  variant,
  size = "md",
  block = false,
  square = false,
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(
        "btn",
        variant && `btn-${variant}`,
        size !== "md" && `btn-${size}`,
        block && "btn-block",
        square && "btn-square",
        className,
      )}
      disabled={disabled || loading}
      type={type}
      {...props}
    >
      {loading ? <span className="loading loading-spinner" /> : null}
      {children}
    </button>
  );
}
