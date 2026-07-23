"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { FullPageLoading } from "@/components/ui";
import { getAccessToken } from "@/lib/auth-storage";

export function ProtectedPage({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) {
    return <FullPageLoading label="Abriendo caja…" />;
  }

  return children;
}
