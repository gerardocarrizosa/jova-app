"use client";

import { format } from "date-fns";
import { CircleCheck, Printer, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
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
} from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type { SaleView, TicketView } from "@/lib/api-types";
import { formatMoney } from "@/lib/money";
import { paymentLabels } from "@/lib/payments";

export default function SalePage() {
  return (
    <ProtectedPage>
      <SaleDetail />
    </ProtectedPage>
  );
}

function SaleDetail() {
  const params = useParams<{ id: string }>();
  const [sale, setSale] = useState<SaleView | null>(null);
  const [ticket, setTicket] = useState<TicketView | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadSale() {
      try {
        const [saleResult, ticketResult] = await Promise.all([
          apiClient.get<SaleView>(`/sales/${params.id}`),
          apiClient.get<TicketView>(`/sales/${params.id}/ticket`),
        ]);
        if (!active) return;
        setSale(saleResult);
        setTicket(ticketResult);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudo cargar la venta",
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSale();
    return () => {
      active = false;
    };
  }, [params.id]);

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <div className="mx-auto max-w-5xl px-3 py-5 sm:px-4">
        {loading ? (
          <Loading label="Cargando venta…" />
        ) : !sale ? (
          <EmptyState title="Venta no encontrada" />
        ) : (
          <div className="grid items-start gap-4 md:grid-cols-[1fr_320px]">
            <section>
              <div className="mb-4 flex items-center gap-3">
                <CircleCheck
                  className="size-9 shrink-0 text-success"
                  strokeWidth={1.75}
                />
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">
                    Venta #{sale.folio}
                  </h1>
                  <p className="text-sm text-base-content/60">
                    {format(new Date(sale.createdAt), "PPpp")}
                  </p>
                </div>
              </div>

              <Card>
                <CardBody className="gap-0 p-4">
                  <ul className="divide-y divide-base-300">
                    {sale.items.map((item, index) => (
                      <li
                        className="flex items-baseline justify-between gap-3 py-3"
                        key={`${item.productId}-${index}`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {item.productName}
                          </p>
                          {item.modifierSelections.length > 0 ? (
                            <ul className="mt-1 space-y-0.5 text-xs text-base-content/70">
                              {item.modifierSelections.map((selection) => (
                                <li key={selection.optionId}>
                                  {selection.modifierName}: {selection.optionName}
                                  {selection.optionPriceCents > 0 ? (
                                    <span className="ml-1 tabular-nums">
                                      (+{formatMoney(selection.optionPriceCents)})
                                    </span>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          {item.notes ? (
                            <p className="mt-1 text-xs text-base-content/60">
                              Nota: {item.notes}
                            </p>
                          ) : null}
                          <p className="text-xs tabular-nums text-base-content/60">
                            {item.quantity} × {formatMoney(item.unitPriceCents)}
                          </p>
                        </div>
                        <p className="shrink-0 font-semibold tabular-nums">
                          {formatMoney(item.subtotalCents)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-2 space-y-2 border-t border-base-300 pt-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-base-content/60">Método de pago</span>
                      <Badge soft variant="neutral">
                        {paymentLabels[sale.payment.method]}
                      </Badge>
                    </div>
                    {sale.payment.amountReceivedCents !== null ? (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-base-content/60">Recibido</span>
                        <span className="tabular-nums">
                          {formatMoney(sale.payment.amountReceivedCents)}
                        </span>
                      </div>
                    ) : null}
                    {sale.payment.changeCents !== null ? (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-base-content/60">Cambio</span>
                        <span className="tabular-nums">
                          {formatMoney(sale.payment.changeCents)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-medium">Total</span>
                      <span className="text-2xl font-bold tabular-nums">
                        {formatMoney(sale.totalCents)}
                      </span>
                    </div>
                  </div>
                </CardBody>
              </Card>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button onClick={() => window.print()} variant="outline">
                  <Printer size={17} />
                  Imprimir
                </Button>
                <Link className="btn btn-primary" href="/pos">
                  <RotateCcw size={17} />
                  Nueva venta
                </Link>
              </div>
            </section>

            <Receipt ticket={ticket} />
          </div>
        )}
      </div>
    </main>
  );
}

function Receipt({ ticket }: { ticket: TicketView | null }) {
  return (
    <aside className="receipt-print rounded-box border border-base-300 bg-white p-5 font-mono text-sm text-neutral-800 shadow-sm">
      {ticket ? (
        <>
          <div className="text-center">
            <h2 className="text-base font-bold uppercase tracking-wide">
              {ticket.businessName}
            </h2>
            <p className="mt-1 text-xs">Ticket #{ticket.folio}</p>
            <p className="text-xs">
              {ticket.date} · {ticket.time}
            </p>
          </div>

          <div className="my-4 space-y-2 border-y border-dashed border-neutral-400 py-3">
            {ticket.lines.map((line, index) => (
              <div key={`${line.productName}-${index}`}>
                <div className="flex justify-between gap-3">
                  <span>
                    {line.quantity} {line.productName}
                  </span>
                  <span>${line.subtotal.toFixed(2)}</span>
                </div>
                <p className="text-xs text-neutral-500">
                  @ ${line.unitPrice.toFixed(2)}
                </p>
                {line.modifiers.length > 0 ? (
                  <ul className="mt-0.5 space-y-0.5 pl-3 text-xs text-neutral-500">
                    {line.modifiers.map((modifier) => (
                      <li key={modifier.optionName}>
                        + {modifier.modifierName}: {modifier.optionName}
                        {modifier.optionPrice > 0 ? (
                          <span className="ml-1">
                            (${modifier.optionPrice.toFixed(2)})
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {line.notes ? (
                  <p className="mt-0.5 pl-3 text-xs text-neutral-500">
                    Nota: {line.notes}
                  </p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="flex justify-between text-base font-bold">
            <span>Total</span>
            <span>${ticket.total.toFixed(2)}</span>
          </div>

          <div className="mt-3 space-y-0.5 text-xs">
            <p>Pago: {paymentLabels[ticket.paymentMethod]}</p>
            {ticket.amountReceived !== null ? (
              <p>Recibido: ${ticket.amountReceived.toFixed(2)}</p>
            ) : null}
            {ticket.change !== null ? (
              <p>Cambio: ${ticket.change.toFixed(2)}</p>
            ) : null}
          </div>

          <p className="mt-5 text-center text-xs">
            ¡Gracias por su compra!
          </p>
        </>
      ) : (
        <p className="text-center text-xs">Cargando ticket…</p>
      )}
    </aside>
  );
}
