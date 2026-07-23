"use client";

import {
  LogOut,
  Moon,
  Package,
  SlidersHorizontal,
  Sun,
  Tags,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import { Button, Card, CardBody, CardTitle, PageHeader } from "@/components/ui";
import type { UserView } from "@/lib/api-types";
import { clearSession, getStoredUser } from "@/lib/auth-storage";

const THEME_KEY = "jova.theme";
type Theme = "light" | "dark";

function currentTheme(): Theme {
  const stored = window.localStorage.getItem(THEME_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export default function ConfiguracionPage() {
  return (
    <ProtectedPage>
      <ConfiguracionScreen />
    </ProtectedPage>
  );
}

function ConfiguracionScreen() {
  const router = useRouter();
  const [user, setUser] = useState<UserView | null>(null);
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
    setTheme(currentTheme());
  }, []);

  function logout() {
    clearSession();
    router.replace("/login");
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    window.localStorage.setItem(THEME_KEY, next);
    document.documentElement.dataset.theme = next;
    setTheme(next);
  }

  const isAdmin = user?.role === "administrator";
  const roleLabel = isAdmin ? "Administrador" : "Empleado";

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <section className="mx-auto max-w-5xl px-4 py-5">
        <PageHeader
          description="Preferencias del usuario y configuración del negocio."
          title="Configuración"
        />

        <div className="grid gap-4">
          <Card>
            <CardBody className="flex flex-row items-center gap-4 p-4">
              <div className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
                <User size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base">
                  {user?.fullName ?? "Usuario"}
                </CardTitle>
                <p className="truncate text-sm text-base-content/60">
                  {user?.email}
                </p>
                <p className="mt-1 text-xs font-medium text-primary">
                  {roleLabel}
                </p>
              </div>
            </CardBody>
          </Card>

          {isAdmin && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Link href="/admin/categories">
                <Card className="hover:bg-base-100/80 transition-colors">
                  <CardBody className="gap-3 p-4">
                    <div className="grid size-10 place-items-center rounded-lg bg-info/10 text-info">
                      <Tags size={20} />
                    </div>
                    <CardTitle className="text-base">Categorías</CardTitle>
                    <p className="text-sm text-base-content/60">
                      Gestiona las categorías del catálogo de productos.
                    </p>
                  </CardBody>
                </Card>
              </Link>

              <Link href="/admin/products">
                <Card className="hover:bg-base-100/80 transition-colors">
                  <CardBody className="gap-3 p-4">
                    <div className="grid size-10 place-items-center rounded-lg bg-success/10 text-success">
                      <Package size={20} />
                    </div>
                    <CardTitle className="text-base">Productos</CardTitle>
                    <p className="text-sm text-base-content/60">
                      Administra el catálogo de productos de la cafetería.
                    </p>
                  </CardBody>
                </Card>
              </Link>

              <Link href="/admin/modifiers">
                <Card className="hover:bg-base-100/80 transition-colors">
                  <CardBody className="gap-3 p-4">
                    <div className="grid size-10 place-items-center rounded-lg bg-warning/10 text-warning">
                      <SlidersHorizontal size={20} />
                    </div>
                    <CardTitle className="text-base">Modificadores</CardTitle>
                    <p className="text-sm text-base-content/60">
                      Crea opciones reutilizables como tipo de leche o extras.
                    </p>
                  </CardBody>
                </Card>
              </Link>
            </div>
          )}

          <Card>
            <CardBody className="flex flex-col gap-4 p-4">
              <CardTitle className="text-base">Apariencia y sesión</CardTitle>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-lg bg-secondary/10 text-secondary">
                    {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
                  </div>
                  <div>
                    <p className="font-medium">Tema</p>
                    <p className="text-sm text-base-content/60">
                      {theme === "dark" ? "Modo claro" : "Modo oscuro"}
                    </p>
                  </div>
                </div>
                <Button
                  className="sm:w-auto"
                  onClick={toggleTheme}
                  size="sm"
                  variant="soft"
                >
                  {theme === "dark" ? (
                    <>
                      <Sun size={16} /> Usar modo claro
                    </>
                  ) : (
                    <>
                      <Moon size={16} /> Usar modo oscuro
                    </>
                  )}
                </Button>
              </div>

              <div className="divider my-0" />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-lg bg-error/10 text-error">
                    <LogOut size={20} />
                  </div>
                  <div>
                    <p className="font-medium">Cerrar sesión</p>
                    <p className="text-sm text-base-content/60">
                      Salir de la cuenta actual.
                    </p>
                  </div>
                </div>
                <Button
                  className="sm:w-auto"
                  onClick={logout}
                  size="sm"
                  variant="error"
                >
                  <LogOut size={16} />
                  Cerrar sesión
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      </section>
    </main>
  );
}
