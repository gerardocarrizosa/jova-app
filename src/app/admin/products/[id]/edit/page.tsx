"use client";

import { ArrowLeft, GripVertical, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";

import { ProductForm } from "@/components/admin/product-form";
import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import { Button, Card, CardBody, PageHeader } from "@/components/ui";
import { apiAssetUrl, apiClient } from "@/lib/api-client";
import type {
  CategoryView,
  ModifierView,
  ProductView,
  UpdateProductModifiersPayload,
  UpdateProductPayload,
} from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";
import { centsToPesos, pesosToCents } from "@/lib/money";

export default function EditProductPage() {
  return (
    <ProtectedPage>
      <EditProduct />
    </ProtectedPage>
  );
}

function EditProduct() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<ProductView | null>(null);
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [modifiers, setModifiers] = useState<ModifierView[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const user = getStoredUser();
    if (user?.role !== "administrator") {
      router.replace("/pos");
      return;
    }

    let active = true;
    async function loadData() {
      try {
        const [cats, prod, mods] = await Promise.all([
          apiClient.get<CategoryView[]>("/categories"),
          apiClient.get<ProductView>(`/products/${productId}`),
          apiClient.get<ModifierView[]>("/modifiers"),
        ]);
        if (!active) return;
        setCategories(cats);
        setProduct(prod);
        setModifiers(mods);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudo cargar el producto",
        );
        if (!active) return;
        router.replace("/admin/products");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [productId, router]);

  async function handleSubmit(values: {
    name: string;
    description: string;
    categoryId: string;
    pricePesos: string;
  }) {
    const toastId = toast.loading("Guardando cambios…");
    try {
      const payload: UpdateProductPayload = {
        name: values.name.trim(),
        description: values.description.trim(),
        categoryId: values.categoryId,
        priceCents: pesosToCents(values.pricePesos),
      };
      const updated = await apiClient.patch<ProductView>(
        `/products/${productId}`,
        payload,
      );
      toast.success("Cambios guardados", { id: toastId });
      setProduct(updated);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudieron guardar los cambios",
        { id: toastId },
      );
    }
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const toastId = toast.loading("Preparando subida…");
    try {
      const { uploadUrl, path } = await apiClient.post<{
        uploadUrl: string;
        path: string;
      }>(`/products/${productId}/images/upload-url`, {
        originalName: file.name,
        contentType: file.type,
      });

      toast.loading("Subiendo imagen…", { id: toastId });
      const uploadRes = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      if (!uploadRes.ok) {
        throw new Error("Falló la subida al almacenamiento");
      }

      const updated = await apiClient.post<ProductView>(
        `/products/${productId}/images`,
        { path },
      );
      toast.success("Imagen subida", { id: toastId });
      setProduct(updated);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo subir la imagen",
        { id: toastId },
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function removeImage(imageId: string) {
    const toastId = toast.loading("Eliminando imagen…");
    try {
      const updated = await apiClient.delete<ProductView>(
        `/products/${productId}/images/${imageId}`,
      );
      toast.success("Imagen eliminada", { id: toastId });
      setProduct(updated);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo eliminar la imagen",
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

  if (!product) return null;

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
          description="Edita la información del producto."
          title="Editar producto"
        />

        <Card>
          <CardBody className="gap-0 p-5">
            <ProductForm
              categories={categories}
              initialValues={{
                name: product.name,
                description: product.description,
                categoryId: product.categoryId,
                pricePesos: String(centsToPesos(product.priceCents)),
              }}
              onSubmit={handleSubmit}
              submitLabel="Guardar cambios"
            />
          </CardBody>
        </Card>

        <ProductModifiersSection
          modifiers={modifiers}
          product={product}
          onUpdate={setProduct}
        />

        <div className="mt-6">
          <h2 className="mb-3 text-lg font-semibold">Imágenes del producto</h2>

          {product.images.length === 0 ? (
            <p className="mb-4 text-sm text-base-content/60">
              Este producto aún no tiene imágenes.
            </p>
          ) : (
            <div className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {product.images.map((image) => (
                <div
                  className="group relative aspect-square overflow-hidden rounded-box bg-base-200"
                  key={image.id}
                >
                  <Image
                    alt="Imagen del producto"
                    className="h-full w-full object-cover"
                    fill
                    sizes="(max-width: 640px) 33vw, 25vw"
                    src={apiAssetUrl(image.url)}
                  />
                  <button
                    className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-error text-error-content opacity-0 shadow-sm transition group-hover:opacity-100"
                    onClick={() => removeImage(image.id)}
                    type="button"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div>
            <input
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              id="product-image-upload"
              onChange={handleFileChange}
              ref={fileInputRef}
              type="file"
            />
            <Button
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
              size="sm"
              variant="soft"
            >
              <Upload size={16} />
              Subir imagen
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}

function ProductModifiersSection({
  product,
  modifiers,
  onUpdate,
}: {
  product: ProductView;
  modifiers: ModifierView[];
  onUpdate: (product: ProductView) => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    product.modifiers.map((m) => m.modifierId),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedIds(product.modifiers.map((m) => m.modifierId));
  }, [product.modifiers]);

  const orderedModifiers = useMemo(() => {
    const byId = new Map(modifiers.map((m) => [m.id, m]));
    return selectedIds
      .map((id) => byId.get(id))
      .filter((m): m is ModifierView => m !== undefined);
  }, [selectedIds, modifiers]);

  function toggle(modifierId: string) {
    setSelectedIds((current) => {
      if (current.includes(modifierId)) {
        return current.filter((id) => id !== modifierId);
      }
      return [...current, modifierId];
    });
  }

  function move(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= selectedIds.length) return;
    setSelectedIds((current) => {
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  }

  async function saveAssignments() {
    setSaving(true);
    const toastId = toast.loading("Guardando modificadores…");
    try {
      const payload: UpdateProductModifiersPayload = { modifierIds: selectedIds };
      const updated = await apiClient.patch<ProductView>(
        `/products/${product.id}/modifiers`,
        payload,
      );
      toast.success("Modificadores guardados", { id: toastId });
      onUpdate(updated);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudieron guardar",
        { id: toastId },
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-6">
      <h2 className="mb-3 text-lg font-semibold">Modificadores del producto</h2>

      <Card className="mb-4">
        <CardBody className="p-4">
          {modifiers.length === 0 ? (
            <p className="text-sm text-base-content/60">
              No hay modificadores creados.{" "}
              <Link className="link link-primary" href="/admin/modifiers/new">
                Crea uno primero
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                {modifiers.map((modifier) => (
                  <label
                    className="fieldset-label cursor-pointer items-start gap-3"
                    key={modifier.id}
                  >
                    <input
                      checked={selectedIds.includes(modifier.id)}
                      className="checkbox mt-0.5"
                      onChange={() => toggle(modifier.id)}
                      type="checkbox"
                    />
                    <div>
                      <p className="font-medium">{modifier.name}</p>
                      <p className="text-xs text-base-content/60">
                        {modifier.selectionType === "single" ? "Simple" : "Múltiple"}
                        {modifier.required ? " · Obligatorio" : ""} ·{" "}
                        {modifier.options.length}{" "}
                        {modifier.options.length === 1 ? "opción" : "opciones"}
                      </p>
                    </div>
                  </label>
                ))}
              </div>

              {orderedModifiers.length > 0 && (
                <div className="rounded-box bg-base-200 p-3">
                  <p className="mb-2 text-sm font-medium">Orden en el POS</p>
                  <ul className="flex flex-col gap-2">
                    {orderedModifiers.map((modifier, index) => (
                      <li
                        className="flex items-center gap-2 rounded-lg bg-base-100 px-3 py-2"
                        key={modifier.id}
                      >
                        <GripVertical className="size-4 opacity-40" />
                        <span className="flex-1 text-sm">{modifier.name}</span>
                        <div className="join">
                          <button
                            className="btn btn-xs join-item"
                            disabled={index === 0}
                            onClick={() => move(index, -1)}
                            type="button"
                          >
                            ↑
                          </button>
                          <button
                            className="btn btn-xs join-item"
                            disabled={index === orderedModifiers.length - 1}
                            onClick={() => move(index, 1)}
                            type="button"
                          >
                            ↓
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Button
                loading={saving}
                onClick={saveAssignments}
                size="sm"
                variant="primary"
              >
                Guardar asignación
              </Button>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
