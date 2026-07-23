"use client";

import { Banknote, ReceiptText, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import {
  Card,
  CardBody,
  CardTitle,
  EmptyState,
  Loading,
  PageHeader,
  Stat,
  Stats,
} from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type { SalesSummary, TopProduct } from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";
import { formatMoney } from "@/lib/money";
import { paymentLabels } from "@/lib/payments";

export default function AdminPage() {
  return (
    <ProtectedPage>
      <AdminDashboard />
    </ProtectedPage>
  );
}

function AdminDashboard() {
  const router = useRouter();
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = getStoredUser();
    if (user?.role !== "administrator") {
      router.replace("/pos");
      return;
    }

    let active = true;
    async function loadReports() {
      try {
        const [today, top] = await Promise.all([
          apiClient.get<SalesSummary>("/reports/today"),
          apiClient.get<TopProduct[]>("/reports/top-products?limit=5"),
        ]);
        if (!active) return;
        setSummary(today);
        setTopProducts(top);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar los reportes",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReports();
    return () => {
      active = false;
    };
  }, [router]);

  const averageTicketCents =
    summary && summary.count > 0
      ? Math.round(summary.totalCents / summary.count)
      : 0;

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <section className="mx-auto max-w-5xl px-3 py-5 sm:px-4">
        <PageHeader
          description="Resumen de la actividad de hoy."
          title="Panel"
        />

        {loading ? (
          <Loading label="Cargando reportes…" />
        ) : !summary ? null : summary.count === 0 ? (
          <EmptyState
            description="Cuando registres la primera venta del día, los reportes aparecerán aquí."
            icon={ReceiptText}
            title="Aún no hay ventas hoy"
          />
        ) : (
          <>
            <Stats>
              <Stat
                icon={Banknote}
                title="Ventas de hoy"
                value={formatMoney(summary.totalCents)}
              />
              <Stat
                icon={ReceiptText}
                title="Pedidos"
                value={String(summary.count)}
              />
              <Stat
                icon={TrendingUp}
                title="Ticket promedio"
                value={formatMoney(averageTicketCents)}
              />
            </Stats>

            <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
              <Card>
                <CardBody className="gap-0 p-4">
                  <CardTitle className="mb-2 text-base">
                    Pagos por método
                  </CardTitle>
                  {summary.byMethod.length === 0 ? (
                    <p className="py-6 text-sm text-base-content/50">
                      Todavía no hay pagos registrados hoy.
                    </p>
                  ) : (
                    <ul className="divide-y divide-base-300">
                      {summary.byMethod.map((method) => {
                        const share =
                          summary.totalCents > 0
                            ? Math.round(
                                (method.totalCents / summary.totalCents) * 100,
                              )
                            : 0;
                        return (
                          <li className="py-3" key={method.method}>
                            <div className="flex items-baseline justify-between gap-3">
                              <p className="font-medium">
                                {paymentLabels[method.method]}
                              </p>
                              <p className="font-semibold tabular-nums">
                                {formatMoney(method.totalCents)}
                              </p>
                            </div>
                            <div className="mt-2 flex items-center gap-3">
                              <progress
                                aria-label={`${share}% de las ventas`}
                                className="progress progress-primary h-1.5 flex-1"
                                max={100}
                                value={share}
                              />
                              <span className="w-24 shrink-0 text-right text-xs tabular-nums text-base-content/60">
                                {method.count}{" "}
                                {method.count === 1 ? "venta" : "ventas"} ·{" "}
                                {share}%
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </CardBody>
              </Card>

              <Card>
                <CardBody className="gap-0 p-4">
                  <CardTitle className="mb-2 text-base">
                    Productos más vendidos
                  </CardTitle>
                  {topProducts.length === 0 ? (
                    <p className="py-6 text-sm text-base-content/50">
                      Todavía no se venden productos hoy.
                    </p>
                  ) : (
                    <ul className="divide-y divide-base-300">
                      {topProducts.map((product, index) => (
                        <li
                          className="flex items-center gap-3 py-3"
                          key={product.productId}
                        >
                          <span className="badge badge-neutral badge-sm w-6 shrink-0 tabular-nums">
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">
                              {product.productName}
                            </p>
                            <p className="text-xs tabular-nums text-base-content/60">
                              {product.quantitySold} vendidos
                            </p>
                          </div>
                          <p className="shrink-0 font-semibold tabular-nums">
                            {formatMoney(product.totalCents)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardBody>
              </Card>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
