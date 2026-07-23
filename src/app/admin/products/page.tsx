"use client";

import clsx from "clsx";
import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Package,
  Plus,
  Power,
  Search,
  SearchX,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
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
import { apiAssetUrl, apiClient } from "@/lib/api-client";
import type {
  CategoryView,
  PaginatedResult,
  ProductView,
  SetProductStatusPayload,
} from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";
import { formatMoney } from "@/lib/money";

type StatusFilter = "active" | "inactive" | "all";

export default function ProductsAdminPage() {
  return (
    <ProtectedPage>
      <ProductsAdmin />
    </ProtectedPage>
  );
}

function ProductsAdmin() {
  const router = useRouter();
  const [products, setProducts] = useState<PaginatedResult<ProductView> | null>(null);
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ProductView | null>(null);
  const limit = 20;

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
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (categoryFilter) params.set("categoryId", categoryFilter);
        if (statusFilter !== "all") params.set("active", String(statusFilter === "active"));
        params.set("page", String(page));
        params.set("limit", String(limit));

        const [cats, prods] = await Promise.all([
          apiClient.get<CategoryView[]>("/categories"),
          apiClient.get<PaginatedResult<ProductView>>(
            `/products?${params.toString()}`,
          ),
        ]);
        if (!active) return;
        setCategories(cats);
        setProducts(prods);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudieron cargar los productos",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [search, categoryFilter, statusFilter, page]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) map.set(c.id, c.name);
    return map;
  }, [categories]);

  async function toggleStatus(product: ProductView) {
    const toastId = toast.loading(
      product.active ? "Desactivando producto…" : "Activando producto…",
    );
    try {
      const payload: SetProductStatusPayload = { active: !product.active };
      await apiClient.patch(`/products/${product.id}/status`, payload);
      toast.success(
        product.active ? "Producto desactivado" : "Producto activado",
        { id: toastId },
      );
      setProducts((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.map((p) =>
            p.id === product.id ? { ...p, active: !p.active } : p,
          ),
        };
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo cambiar el estado",
        { id: toastId },
      );
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const toastId = toast.loading("Eliminando producto…");
    try {
      await apiClient.delete(`/products/${deleteTarget.id}`);
      toast.success("Producto eliminado", { id: toastId });
      setDeleteTarget(null);
      setProducts((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.filter((p) => p.id !== deleteTarget.id),
          total: prev.total - 1,
        };
      });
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
      <section className="mx-auto max-w-6xl px-4 py-5">
        <PageHeader
          actions={
            <Link href="/admin/products/new">
              <Button size="sm" variant="primary">
                <Plus size={16} />
                Nuevo producto
              </Button>
            </Link>
          }
          description="Gestiona el catálogo de productos de la cafetería."
          title="Productos"
        />

        <Card className="mb-4">
          <CardBody className="gap-4 p-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="input w-full sm:max-w-xs">
                <Search className="size-[1.1em] opacity-50" />
                <input
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Buscar producto…"
                  type="search"
                  value={search}
                />
              </label>

              <select
                className="select w-full sm:max-w-[10rem]"
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  setPage(1);
                }}
                value={categoryFilter}
              >
                <option value="">Todas las categorías</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                className="select w-full sm:max-w-[10rem]"
                onChange={(event) => {
                  setStatusFilter(event.target.value as StatusFilter);
                  setPage(1);
                }}
                value={statusFilter}
              >
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
                <option value="all">Todos</option>
              </select>
            </div>
          </CardBody>
        </Card>

        {loading && !products ? (
          <Loading label="Cargando productos…" />
        ) : products && products.items.length === 0 ? (
          <EmptyState
            description="Prueba con otros filtros o agrega un producto nuevo."
            icon={SearchX}
            title="No se encontraron productos"
          />
        ) : products ? (
          <>
            <div className="overflow-x-auto rounded-box bg-base-100 shadow-sm ring-1 ring-base-300">
              <table className="table">
                <thead>
                  <tr className="border-b border-base-300">
                    <th className="w-16">Imagen</th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th className="text-right">Precio</th>
                    <th>Modificadores</th>
                    <th>Estado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {products.items.map((product) => (
                    <tr className="border-b border-base-300/60" key={product.id}>
                      <td>
                        {product.images[0] ? (
                          <Image
                            alt={product.name}
                            className="size-10 rounded-field object-cover"
                            height={40}
                            src={apiAssetUrl(product.images[0].url)}
                            width={40}
                          />
                        ) : (
                          <div className="grid size-10 place-items-center rounded-field bg-base-200">
                            <Package size={16} className="opacity-40" />
                          </div>
                        )}
                      </td>
                      <td>
                        <p className="font-semibold">{product.name}</p>
                        {product.description ? (
                          <p className="line-clamp-1 max-w-xs text-xs text-base-content/60">
                            {product.description}
                          </p>
                        ) : null}
                      </td>
                      <td>{categoryMap.get(product.categoryId) ?? "—"}</td>
                      <td className="text-right font-semibold tabular-nums">
                        {formatMoney(product.priceCents)}
                      </td>
                      <td>
                        {product.modifiers.length > 0 ? (
                          <Badge size="sm" variant="info">
                            {product.modifiers.length}{" "}
                            {product.modifiers.length === 1
                              ? "modificador"
                              : "modificadores"}
                          </Badge>
                        ) : (
                          <span className="text-sm text-base-content/50">—</span>
                        )}
                      </td>
                      <td>
                        <Badge
                          size="sm"
                          variant={product.active ? "success" : "neutral"}
                        >
                          {product.active ? "Activo" : "Inactivo"}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/admin/products/${product.id}/edit`}>
                            <Button
                              className="btn-square"
                              size="sm"
                              variant="ghost"
                            >
                              <Edit size={16} />
                            </Button>
                          </Link>
                          <Button
                            className={clsx(
                              "btn-square",
                              product.active ? "text-warning" : "text-success",
                            )}
                            onClick={() => toggleStatus(product)}
                            size="sm"
                            variant="ghost"
                          >
                            <Power size={16} />
                          </Button>
                          <Button
                            className="btn-square text-error"
                            onClick={() => setDeleteTarget(product)}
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

            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-base-content/60">
                Mostrando {products.items.length} de {products.total} productos
              </p>
              <div className="join">
                <button
                  className="join-item btn btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  type="button"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="join-item btn btn-sm pointer-events-none">
                  {page} / {products.totalPages}
                </span>
                <button
                  className="join-item btn btn-sm"
                  disabled={page >= products.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  type="button"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        ) : null}
      </section>

      <Modal
        onClose={() => setDeleteTarget(null)}
        open={!!deleteTarget}
        title="Eliminar producto"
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
