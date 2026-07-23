import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import type { InputHTMLAttributes } from "react";

export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label?: string;
  icon?: LucideIcon;
  error?: string | false;
  hint?: string;
  inputClassName?: string;
};

export function TextField({
  id,
  label,
  icon: Icon,
  error,
  hint,
  className,
  inputClassName,
  ...props
}: TextFieldProps) {
  return (
    <fieldset className={clsx("fieldset", className)}>
      {label ? <legend className="fieldset-legend">{label}</legend> : null}
      <label
        className={clsx("input w-full", error && "input-error")}
        htmlFor={id}
      >
        {Icon ? <Icon className="size-[1.1em] opacity-50" /> : null}
        <input className={inputClassName} id={id} {...props} />
      </label>
      {error ? (
        <p className="label text-error">{error}</p>
      ) : hint ? (
        <p className="label">{hint}</p>
      ) : null}
    </fieldset>
  );
}
