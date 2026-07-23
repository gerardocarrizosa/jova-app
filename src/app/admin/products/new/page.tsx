"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { ProductForm } from "@/components/admin/product-form";
import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import { Button, Card, CardBody, PageHeader } from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type { CategoryView, CreateProductPayload, ProductView } from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";
import { pesosToCents } from "@/lib/money";

export default function NewProductPage() {
  return (
    <ProtectedPage>
      <NewProduct />
    </ProtectedPage>
  );
}

function NewProduct() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = getStoredUser();
    if (user?.role !== "administrator") {
      router.replace("/pos");
      return;
    }

    let active = true;
    async function loadCategories() {
      try {
        const result = await apiClient.get<CategoryView[]>("/categories");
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

    loadCategories();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(values: {
    name: string;
    description: string;
    categoryId: string;
    pricePesos: string;
  }) {
    const toastId = toast.loading("Creando producto…");
    try {
      const payload: CreateProductPayload = {
        name: values.name.trim(),
        description: values.description.trim(),
        categoryId: values.categoryId,
        priceCents: pesosToCents(values.pricePesos),
      };
      const product = await apiClient.post<ProductView>("/products", payload);
      toast.success("Producto creado", { id: toastId });
      router.push(`/admin/products/${product.id}/edit`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo crear el producto",
        { id: toastId },
      );
    }
  }

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <section className="mx-auto max-w-xl px-4 py-5">
        <div className="mb-4">
          <Link href="/admin/products">
            <Button size="sm" variant="ghost">
              <ArrowLeft size={16} />
              Volver a productos
            </Button>
          </Link>
        </div>

        <PageHeader
          description="Agrega un nuevo producto al catálogo."
          title="Nuevo producto"
        />

        {loading ? (
          <p className="text-center text-sm text-base-content/60">Cargando…</p>
        ) : (
          <Card>
            <CardBody className="gap-0 p-5">
              <ProductForm
                categories={categories}
                initialValues={{
                  name: "",
                  description: "",
                  categoryId: "",
                  pricePesos: "",
                }}
                onSubmit={handleSubmit}
                submitLabel="Crear producto"
              />
            </CardBody>
          </Card>
        )}
      </section>
    </main>
  );
}
