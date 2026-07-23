"use client";

import clsx from "clsx";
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
import type {
  CategoryView,
  SetCategoryStatusPayload,
  UpdateCategoryPayload,
} from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";

type StatusFilter = "active" | "inactive" | "all";

export default function CategoriesAdminPage() {
  return (
    <ProtectedPage>
      <CategoriesAdmin />
    </ProtectedPage>
  );
}

function CategoriesAdmin() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [deleteTarget, setDeleteTarget] = useState<CategoryView | null>(null);
  const [editTarget, setEditTarget] = useState<CategoryView | null>(null);
  const [editName, setEditName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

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
        const includeInactive = statusFilter !== "active";
        const result = await apiClient.get<CategoryView[]>(
          `/categories?includeInactive=${includeInactive}`,
        );
        if (!active) return;
        setCategories(result);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudieron cargar las categorías",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const filteredCategories = categories.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ? true : c.active === (statusFilter === "active");
    return matchesSearch && matchesStatus;
  });

  async function toggleStatus(category: CategoryView) {
    const toastId = toast.loading(
      category.active ? "Desactivando categoría…" : "Activando categoría…",
    );
    try {
      const payload: SetCategoryStatusPayload = { active: !category.active };
      await apiClient.patch(`/categories/${category.id}`, payload);
      toast.success(
        category.active ? "Categoría desactivada" : "Categoría activada",
        { id: toastId },
      );
      setCategories((prev) =>
        prev.map((c) => (c.id === category.id ? { ...c, active: !c.active } : c)),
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
    const toastId = toast.loading("Eliminando categoría…");
    try {
      await apiClient.delete(`/categories/${deleteTarget.id}`);
      toast.success("Categoría eliminada", { id: toastId });
      setDeleteTarget(null);
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo eliminar";
      toast.error(message, { id: toastId });
    }
  }

  function openEdit(category: CategoryView) {
    setEditTarget(category);
    setEditName(category.name);
  }

  async function confirmEdit() {
    if (!editTarget) return;
    setSavingEdit(true);
    const toastId = toast.loading("Guardando cambios…");
    try {
      const payload: UpdateCategoryPayload = { name: editName.trim() };
      const updated = await apiClient.patch<CategoryView>(
        `/categories/${editTarget.id}`,
        payload,
      );
      toast.success("Cambios guardados", { id: toastId });
      setEditTarget(null);
      setCategories((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c)),
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudieron guardar los cambios",
        { id: toastId },
      );
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <section className="mx-auto max-w-5xl px-4 py-5">
        <PageHeader
          actions={
            <Link href="/admin/categories/new">
              <Button size="sm" variant="primary">
                <Plus size={16} />
                Nueva categoría
              </Button>
            </Link>
          }
          description="Gestiona las categorías del catálogo de productos."
          title="Categorías"
        />

        <Card className="mb-4">
          <CardBody className="gap-4 p-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="input w-full sm:max-w-xs">
                <Search className="size-[1.1em] opacity-50" />
                <input
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar categoría…"
                  type="search"
                  value={search}
                />
              </label>

              <select
                className="select w-full sm:max-w-[10rem]"
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                value={statusFilter}
              >
                <option value="active">Activas</option>
                <option value="inactive">Inactivas</option>
                <option value="all">Todas</option>
              </select>
            </div>
          </CardBody>
        </Card>

        {loading && categories.length === 0 ? (
          <Loading label="Cargando categorías…" />
        ) : filteredCategories.length === 0 ? (
          <EmptyState
            description="Prueba con otros filtros o agrega una categoría nueva."
            icon={SearchX}
            title="No se encontraron categorías"
          />
        ) : (
          <div className="overflow-x-auto rounded-box bg-base-100 shadow-sm ring-1 ring-base-300">
            <table className="table">
              <thead>
                <tr className="border-b border-base-300">
                  <th>Nombre</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((category) => (
                  <tr className="border-b border-base-300/60" key={category.id}>
                    <td>
                      <p className="font-semibold">{category.name}</p>
                      <p className="text-xs text-base-content/60">
                        Creada: {new Date(category.createdAt).toLocaleDateString()}
                      </p>
                    </td>
                    <td>
                      <Badge
                        size="sm"
                        variant={category.active ? "success" : "neutral"}
                      >
                        {category.active ? "Activa" : "Inactiva"}
                      </Badge>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          className="btn-square"
                          onClick={() => openEdit(category)}
                          size="sm"
                          variant="ghost"
                        >
                          <Edit size={16} />
                        </Button>
                        <Button
                          className={clsx(
                            "btn-square",
                            category.active ? "text-warning" : "text-success",
                          )}
                          onClick={() => toggleStatus(category)}
                          size="sm"
                          variant="ghost"
                        >
                          <Power size={16} />
                        </Button>
                        <Button
                          className="btn-square text-error"
                          onClick={() => setDeleteTarget(category)}
                          size="sm"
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
        title="Eliminar categoría"
      >
        <p className="text-sm text-base-content/80">
          ¿Estás seguro de que quieres eliminar{" "}
          <strong className="text-base-content">{deleteTarget?.name}</strong>? Esta
          acción no se puede deshacer. Si la categoría tiene productos asociados, no
          podrá eliminarse.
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

      <Modal
        onClose={() => setEditTarget(null)}
        open={!!editTarget}
        title="Editar categoría"
      >
        <div className="flex flex-col gap-4">
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Nombre</legend>
            <input
              className="input w-full"
              onChange={(event) => setEditName(event.target.value)}
              placeholder="Nombre de la categoría"
              type="text"
              value={editName}
            />
          </fieldset>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setEditTarget(null)} variant="ghost">
            Cancelar
          </Button>
          <Button
            loading={savingEdit}
            onClick={confirmEdit}
            variant="primary"
          >
            Guardar
          </Button>
        </div>
      </Modal>
    </main>
  );
}
