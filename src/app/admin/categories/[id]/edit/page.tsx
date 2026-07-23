"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { CategoryForm } from "@/components/admin/category-form";
import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import { Button, Card, CardBody, PageHeader } from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type {
  CategoryView,
  UpdateCategoryPayload,
} from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";

export default function EditCategoryPage() {
  return (
    <ProtectedPage>
      <EditCategory />
    </ProtectedPage>
  );
}

function EditCategory() {
  const router = useRouter();
  const params = useParams();
  const categoryId = params.id as string;

  const [category, setCategory] = useState<CategoryView | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = getStoredUser();
    if (user?.role !== "administrator") {
      router.replace("/pos");
      return;
    }

    let active = true;
    async function loadData() {
      try {
        const result = await apiClient.get<CategoryView>(`/categories/${categoryId}`);
        if (!active) return;
        setCategory(result);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudo cargar la categoría",
        );
        if (!active) return;
        router.replace("/admin/categories");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [categoryId, router]);

  async function handleSubmit(values: { name: string }) {
    const toastId = toast.loading("Guardando cambios…");
    try {
      const payload: UpdateCategoryPayload = {
        name: values.name.trim(),
      };
      const updated = await apiClient.patch<CategoryView>(
        `/categories/${categoryId}`,
        payload,
      );
      toast.success("Cambios guardados", { id: toastId });
      setCategory(updated);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudieron guardar los cambios",
        { id: toastId },
      );
    }
  }

  async function toggleStatus() {
    if (!category) return;
    const toastId = toast.loading(
      category.active ? "Desactivando categoría…" : "Activando categoría…",
    );
    try {
      const payload = { active: !category.active };
      const updated = await apiClient.patch<CategoryView>(
        `/categories/${categoryId}`,
        payload,
      );
      toast.success(
        category.active ? "Categoría desactivada" : "Categoría activada",
        { id: toastId },
      );
      setCategory(updated);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo cambiar el estado",
        { id: toastId },
      );
    }
  }

  if (loading) {
    return (
      <main className="min-h-dvh bg-base-200">
        <AppHeader />
        <section className="mx-auto max-w-xl px-4 py-5">
          <p className="text-center text-sm text-base-content/60">Cargando…</p>
        </section>
      </main>
    );
  }

  if (!category) return null;

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <section className="mx-auto max-w-xl px-4 py-5">
        <div className="mb-4">
          <Link href="/admin/categories">
            <Button size="sm" variant="ghost">
              <ArrowLeft size={16} />
              Volver a categorías
            </Button>
          </Link>
        </div>

        <PageHeader
          description="Edita la información de la categoría."
          title="Editar categoría"
        />

        <Card>
          <CardBody className="gap-0 p-5">
            <CategoryForm
              initialValues={{ name: category.name }}
              onSubmit={handleSubmit}
              submitLabel="Guardar cambios"
            />
          </CardBody>
        </Card>

        <div className="mt-6">
          <h2 className="mb-3 text-lg font-semibold">Estado</h2>
          <div className="flex items-center gap-3">
            <span
              className={`badge ${category.active ? "badge-success" : "badge-neutral"}`}
            >
              {category.active ? "Activa" : "Inactiva"}
            </span>
            <Button onClick={toggleStatus} size="sm" variant="soft">
              {category.active ? "Desactivar" : "Activar"}
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
