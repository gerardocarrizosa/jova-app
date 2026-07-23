export function Loading({ label }: { label?: string }) {
  return (
    <div
      aria-live="polite"
      className="flex min-h-48 flex-col items-center justify-center gap-3 p-8 text-base-content/60"
    >
      <span className="loading loading-spinner loading-lg text-primary" />
      {label ? <p className="text-sm font-medium">{label}</p> : null}
    </div>
  );
}

export function FullPageLoading({ label }: { label?: string }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-base-200">
      <div className="flex flex-col items-center gap-3 text-base-content/60">
        <span className="loading loading-spinner loading-lg text-primary" />
        {label ? <p className="text-sm font-medium">{label}</p> : null}
      </div>
    </main>
  );
}
