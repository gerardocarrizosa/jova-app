import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-12 text-center">
      {Icon ? (
        <Icon className="mb-1 size-8 text-base-content/30" strokeWidth={1.5} />
      ) : null}
      <p className="font-semibold">{title}</p>
      {description ? (
        <p className="max-w-xs text-sm text-base-content/60">{description}</p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
