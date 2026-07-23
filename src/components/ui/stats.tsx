import clsx from "clsx";
import type { LucideIcon } from "lucide-react";

export function Stats({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={clsx(
        "stats stats-vertical w-full bg-base-100 sm:stats-horizontal",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Stat({
  title,
  value,
  desc,
  icon: Icon,
}: {
  title: string;
  value: string;
  desc?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="stat">
      {Icon ? (
        <div className="stat-figure text-primary">
          <Icon className="size-7" strokeWidth={1.75} />
        </div>
      ) : null}
      <div className="stat-title">{title}</div>
      <div className="stat-value text-2xl tabular-nums sm:text-3xl">
        {value}
      </div>
      {desc ? <div className="stat-desc">{desc}</div> : null}
    </div>
  );
}
