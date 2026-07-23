"use client";

import { format } from "date-fns";
import { ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import { Badge, Button, EmptyState, Loading, PageHeader } from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type {
  PaginatedResult,
  PaymentMethod,
  SalesHistoryItemView,
} from "@/lib/api-types";
import { formatMoney } from "@/lib/money";
import { paymentLabels } from "@/lib/payments";

const methodBadgeVariant: Record<
  PaymentMethod,
  "success" | "info" | "warning"
> = {
  cash: "success",
  card: "info",
  bank_transfer: "warning",
};

export default function SalesPage() {
  return (
    <ProtectedPage>
      <SalesHistory />
    </ProtectedPage>
  );
}

function SalesHistory() {
  const [page, setPage] = useState(1);
  const [result, setResult] =
    useState<PaginatedResult<SalesHistoryItemView> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadSales() {
      setLoading(true);
      try {
        const data = await apiClient.get<
          PaginatedResult<SalesHistoryItemView>
        >(`/sales?page=${page}&limit=25`);
        if (active) setResult(data);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar las ventas",
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSales();
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <section className="mx-auto max-w-3xl px-3 py-5 sm:px-4">
        <PageHeader
          description="Historial de ventas realizadas."
          title="Ventas"
        />

        {loading ? (
          <Loading label="Cargando ventas…" />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            description="Las ventas que cobres aparecerán aquí."
            icon={ReceiptText}
            title="Aún no hay ventas"
          />
        ) : (
          <ul className="list rounded-box border border-base-300 bg-base-100">
            {result.items.map((sale) => (
              <li key={sale.id}>
                <Link
                  className="list-row items-center transition hover:bg-base-200/70"
                  href={`/sale/${sale.id}`}
                >
                  <div className="grid size-10 place-items-center rounded-box bg-primary/10 text-primary">
                    <ReceiptText size={18} />
                  </div>
                  <div className="list-col-grow">
                    <p className="font-semibold">Venta #{sale.folio}</p>
                    <p className="text-xs text-base-content/60">
                      {format(new Date(sale.createdAt), "PPp")}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <p className="font-semibold tabular-nums">
                      {formatMoney(Math.round(sale.total * 100))}
                    </p>
                    <Badge
                      size="sm"
                      soft
                      variant={methodBadgeVariant[sale.paymentMethod]}
                    >
                      {paymentLabels[sale.paymentMethod]}
                    </Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {result && result.totalPages > 1 ? (
          <div className="mt-5 flex justify-center">
            <div className="join">
              <Button
                aria-label="Página anterior"
                className="join-item"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
                size="sm"
              >
                <ChevronLeft size={16} />
              </Button>
              <span className="btn btn-sm join-item pointer-events-none tabular-nums">
                {result.page} / {result.totalPages}
              </span>
              <Button
                aria-label="Página siguiente"
                className="join-item"
                disabled={page >= result.totalPages}
                onClick={() => setPage((current) => current + 1)}
                size="sm"
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
