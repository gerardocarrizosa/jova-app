"use client";

import { Toaster } from "react-hot-toast";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 2800,
          style: {
            background: "var(--color-neutral)",
            color: "var(--color-neutral-content)",
            borderRadius: "var(--radius-box)",
            fontWeight: 500,
          },
        }}
      />
    </>
  );
}
