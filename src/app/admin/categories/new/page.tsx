"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import toast from "react-hot-toast";

import { CategoryForm } from "@/components/admin/category-form";
import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import { Button, Card, CardBody, PageHeader } from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type { CategoryView, CreateCategoryPayload } from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";

export default function NewCategoryPage() {
  return (
    <ProtectedPage>
      <NewCategory />
    </ProtectedPage>
  );
}

function NewCategory() {
  const router = useRouter();

  useEffect(() => {
    const user = getStoredUser();
    if (user?.role !== "administrator") {
      router.replace("/pos");
    }
  }, [router]);

  async function handleSubmit(values: { name: string }) {
    const toastId = toast.loading("Creando categoría…");
    try {
      const payload: CreateCategoryPayload = {
        name: values.name.trim(),
      };
      await apiClient.post<CategoryView>("/categories", payload);
      toast.success("Categoría creada", { id: toastId });
      router.push("/admin/categories");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo crear la categoría",
        { id: toastId },
      );
    }
  }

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
          description="Agrega una nueva categoría al catálogo."
          title="Nueva categoría"
        />

        <Card>
          <CardBody className="gap-0 p-5">
            <CategoryForm
              initialValues={{ name: "" }}
              onSubmit={handleSubmit}
              submitLabel="Crear categoría"
            />
          </CardBody>
        </Card>
      </section>
    </main>
  );
}
