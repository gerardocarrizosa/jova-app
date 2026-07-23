"use client";

import {
  Edit,
  Plus,
  Power,
  Search,
  SearchX,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Loading,
  Modal,
  PageHeader,
} from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type { ModifierView, SetModifierStatusPayload } from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";

export default function ModifiersAdminPage() {
  return (
    <ProtectedPage>
      <ModifiersAdmin />
    </ProtectedPage>
  );
}

function ModifiersAdmin() {
  const router = useRouter();
  const [modifiers, setModifiers] = useState<ModifierView[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ModifierView | null>(null);

  useEffect(() => {
    const user = getStoredUser();
    if (user?.role !== "administrator") {
      router.replace("/pos");
      return;
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      try {
        const result = await apiClient.get<ModifierView[]>("/modifiers");
        if (!active) return;
        setModifiers(result);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudieron cargar los modificadores",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const visibleModifiers = modifiers
    ? modifiers.filter((modifier) =>
        modifier.name.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : [];

  async function toggleStatus(modifier: ModifierView) {
    const toastId = toast.loading(
      modifier.active ? "Desactivando modificador…" : "Activando modificador…",
    );
    try {
      const payload: SetModifierStatusPayload = { active: !modifier.active };
      await apiClient.patch(`/modifiers/${modifier.id}/status`, payload);
      toast.success(
        modifier.active ? "Modificador desactivado" : "Modificador activado",
        { id: toastId },
      );
      setModifiers((prev) =>
        prev
          ? prev.map((m) => (m.id === modifier.id ? { ...m, active: !m.active } : m))
          : prev,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo cambiar el estado",
        { id: toastId },
      );
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const toastId = toast.loading("Eliminando modificador…");
    try {
      await apiClient.delete(`/modifiers/${deleteTarget.id}`);
      toast.success("Modificador eliminado", { id: toastId });
      setDeleteTarget(null);
      setModifiers((prev) =>
        prev ? prev.filter((m) => m.id !== deleteTarget.id) : prev,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo eliminar",
        { id: toastId },
      );
    }
  }

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <section className="mx-auto max-w-4xl px-4 py-5">
        <PageHeader
          actions={
            <Link href="/admin/modifiers/new">
              <Button size="sm" variant="primary">
                <Plus size={16} />
                Nuevo modificador
              </Button>
            </Link>
          }
          description="Crea opciones reutilizables como tipo de leche o extras."
          title="Modificadores"
        />

        <Card className="mb-4">
          <CardBody className="p-4">
            <label className="input w-full sm:max-w-xs">
              <Search className="size-[1.1em] opacity-50" />
              <input
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar modificador…"
                type="search"
                value={search}
              />
            </label>
          </CardBody>
        </Card>

        {loading && !modifiers ? (
          <Loading label="Cargando modificadores…" />
        ) : visibleModifiers.length === 0 ? (
          <EmptyState
            description="Prueba con otra búsqueda o agrega un modificador nuevo."
            icon={SearchX}
            title="No se encontraron modificadores"
          />
        ) : (
          <div className="overflow-x-auto rounded-box bg-base-100 shadow-sm ring-1 ring-base-300">
            <table className="table">
              <thead>
                <tr className="border-b border-base-300">
                  <th>Modificador</th>
                  <th>Tipo</th>
                  <th>Opciones</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibleModifiers.map((modifier) => (
                  <tr className="border-b border-base-300/60" key={modifier.id}>
                    <td>
                      <p className="font-semibold">{modifier.name}</p>
                      {modifier.required ? (
                        <p className="text-xs text-base-content/60">Obligatorio</p>
                      ) : null}
                    </td>
                    <td>
                      {modifier.selectionType === "single" ? "Simple" : "Múltiple"}
                    </td>
                    <td>{modifier.options.length}</td>
                    <td>
                      <Badge
                        size="sm"
                        variant={modifier.active ? "success" : "neutral"}
                      >
                        {modifier.active ? "Activo" : "Inactivo"}
                      </Badge>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/admin/modifiers/${modifier.id}/edit`}>
                          <Button
                            className="btn-square"
                            size="sm"
                            variant="ghost"
                          >
                            <Edit size={16} />
                          </Button>
                        </Link>
                        <Button
                          className={
                            modifier.active ? "text-warning" : "text-success"
                          }
                          onClick={() => toggleStatus(modifier)}
                          size="sm"
                          square
                          variant="ghost"
                        >
                          <Power size={16} />
                        </Button>
                        <Button
                          className="text-error"
                          onClick={() => setDeleteTarget(modifier)}
                          size="sm"
                          square
                          variant="ghost"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        onClose={() => setDeleteTarget(null)}
        open={!!deleteTarget}
        title="Eliminar modificador"
      >
        <p className="text-sm text-base-content/80">
          ¿Estás seguro de que quieres eliminar{" "}
          <strong className="text-base-content">{deleteTarget?.name}</strong>? Esta
          acción no se puede deshacer.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setDeleteTarget(null)} variant="ghost">
            Cancelar
          </Button>
          <Button onClick={confirmDelete} variant="error">
            Eliminar
          </Button>
        </div>
      </Modal>
    </main>
  );
}
