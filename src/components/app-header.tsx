"use client";

import clsx from "clsx";
import { Coffee, ReceiptText, Settings, Store, TrendingUp, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import type { UserView } from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";

type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  match?: (pathname: string) => boolean;
};

export function AppHeader() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserView | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  const links: NavLink[] = [
    { href: "/pos", label: "Caja", icon: Store },
    { href: "/sales", label: "Ventas", icon: ReceiptText },
    ...(user?.role === "administrator"
      ? [
          {
            href: "/admin",
            label: "Panel",
            icon: TrendingUp,
            match: (p: string) => p === "/admin",
          },
        ]
      : []),
  ];

  const isConfigPage = pathname === "/admin/configuracion";

  return (
    <header className="sticky top-0 z-40 border-b border-base-300 bg-base-100/90 backdrop-blur">
      <div className="navbar mx-auto min-h-14 w-full max-w-7xl gap-1 px-2 sm:px-4">
        <div className="navbar-start w-auto">
          <Link
            className="btn btn-ghost px-2 text-lg font-bold tracking-tight"
            href="/pos"
          >
            <Coffee className="size-5 text-primary" />
            Jova
          </Link>
        </div>

        <nav className="navbar-center gap-0.5">
          {links.map(({ href, label, icon: Icon, match }) => {
            const active = match ? match(pathname) : pathname.startsWith(href);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                aria-label={label}
                className={clsx(
                  "btn btn-ghost btn-sm",
                  active && "btn-active",
                )}
                href={href}
                key={href}
              >
                <Icon size={17} />
                <span className="hidden md:inline">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="navbar-end w-auto gap-0.5">
          <Link
            aria-current={isConfigPage ? "page" : undefined}
            aria-label="Configuración"
            className={clsx(
              "btn btn-ghost btn-square btn-sm",
              isConfigPage && "btn-active",
            )}
            href="/admin/configuracion"
          >
            <Settings size={18} />
          </Link>
        </div>
      </div>
    </header>
  );
}
