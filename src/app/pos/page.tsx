"use client";

import clsx from "clsx";
import { Form, Formik } from "formik";
import {
  Banknote,
  CreditCard,
  Minus,
  Plus,
  Search,
  SearchX,
  Send,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import * as Yup from "yup";

import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  Modal,
  TextField,
} from "@/components/ui";
import {
  CustomizerSelection,
  ProductCustomizer,
} from "@/components/pos/product-customizer";
import { apiAssetUrl, apiClient } from "@/lib/api-client";
import type {
  CartItem,
  CategoryView,
  ConfirmSalePayload,
  PaginatedResult,
  PaymentMethod,
  ProductView,
  SaleView,
} from "@/lib/api-types";
import { formatMoney, pesosToCents } from "@/lib/money";
import { paymentLabels } from "@/lib/payments";

const checkoutSchema = Yup.object({
  paymentMethod: Yup.mixed<PaymentMethod>()
    .oneOf(["cash", "card", "bank_transfer"])
    .required(),
  amountReceived: Yup.number().when("paymentMethod", {
    is: "cash",
    then: (schema) =>
      schema
        .min(0, "El monto no puede ser negativo")
        .required("El efectivo recibido es obligatorio"),
    otherwise: (schema) => schema.optional(),
  }),
});

export default function PosPage() {
  return (
    <ProtectedPage>
      <PosRegister />
    </ProtectedPage>
  );
}

function PosRegister() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [products, setProducts] = useState<ProductView[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customizerProduct, setCustomizerProduct] = useState<ProductView | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCatalog() {
      try {
        const [categoryResult, productResult] = await Promise.all([
          apiClient.get<CategoryView[]>("/categories"),
          apiClient.get<PaginatedResult<ProductView>>(
            "/products?active=true&limit=200",
          ),
        ]);
        if (!active) return;
        setCategories(categoryResult.filter((category) => category.active));
        setProducts(productResult.items.filter((product) => product.active));
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudo cargar el menú",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const categoryMatch =
        selectedCategory === "all" || product.categoryId === selectedCategory;
      const searchMatch =
        !query || product.name.toLowerCase().includes(query);
      return categoryMatch && searchMatch;
    });
  }, [products, search, selectedCategory]);

  const totalCents = cart.reduce(
    (total, item) => total + item.priceCents * item.quantity,
    0,
  );
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);

  function addProduct(product: ProductView) {
    if (product.modifiers.length > 0) {
      setCustomizerProduct(product);
      return;
    }

    const key = cartItemKey({
      productId: product.id,
      modifierOptionIds: [],
      notes: undefined,
    });
    setCart((current) => {
      const existing = current.find((item) => cartItemKey(item) === key);
      if (existing) {
        return current.map((item) =>
          cartItemKey(item) === key
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          priceCents: product.priceCents,
          quantity: 1,
          modifierOptionIds: [],
        },
      ];
    });
  }

  function addCustomized(product: ProductView, selection: CustomizerSelection) {
    const extraCents = calculateExtraCents(product, selection.modifierOptionIds);
    const key = cartItemKey({
      productId: product.id,
      modifierOptionIds: selection.modifierOptionIds,
      notes: selection.notes,
    });
    setCart((current) => {
      const existing = current.find((item) => cartItemKey(item) === key);
      if (existing) {
        return current.map((item) =>
          cartItemKey(item) === key
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          priceCents: product.priceCents + extraCents,
          quantity: 1,
          modifierOptionIds: selection.modifierOptionIds,
          notes: selection.notes,
        },
      ];
    });
  }

  function changeQuantity(itemKey: string, delta: number) {
    setCart((current) =>
      current
        .map((item) =>
          cartItemKey(item) === itemKey
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  async function confirmSale(values: {
    paymentMethod: PaymentMethod;
    amountReceived: string;
  }) {
    if (cart.length === 0) return;

    const amountReceivedCents = pesosToCents(values.amountReceived);
    if (values.paymentMethod === "cash" && amountReceivedCents < totalCents) {
      toast.error("El efectivo recibido es menor que el total");
      return;
    }

    const payload: ConfirmSalePayload = {
      id: crypto.randomUUID(),
      items: cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        modifierOptionIds: item.modifierOptionIds,
        notes: item.notes,
      })),
      paymentMethod: values.paymentMethod,
      ...(values.paymentMethod === "cash" ? { amountReceivedCents } : {}),
    };

    const toastId = toast.loading("Guardando venta…");
    try {
      const sale = await apiClient.post<SaleView>("/sales", payload);
      toast.success(`Venta #${sale.folio} guardada`, { id: toastId });
      setCart([]);
      setCheckoutOpen(false);
      router.push(`/sale/${sale.id}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "La venta no se guardó",
        { id: toastId },
      );
    }
  }

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />

      <div className="mx-auto grid max-w-7xl gap-4 px-3 pb-28 pt-4 sm:px-4 lg:grid-cols-[1fr_360px] lg:pb-6">
        <section className="min-w-0">
          <div className="mb-4 flex flex-col gap-3">
            <label className="input w-full">
              <Search className="size-[1.1em] opacity-50" />
              <input
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar productos…"
                type="search"
                value={search}
              />
            </label>

            <div
              className="tabs tabs-box tabs-sm no-scrollbar w-full flex-nowrap justify-start overflow-x-auto"
              role="tablist"
            >
              <button
                className={clsx("tab", selectedCategory === "all" && "tab-active")}
                onClick={() => setSelectedCategory("all")}
                role="tab"
                type="button"
              >
                Todas
              </button>
              {categories.map((category) => (
                <button
                  className={clsx(
                    "tab",
                    selectedCategory === category.id && "tab-active",
                  )}
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  role="tab"
                  type="button"
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <ProductGridSkeleton />
          ) : visibleProducts.length === 0 ? (
            <EmptyState
              description="Prueba con otra búsqueda o categoría."
              icon={SearchX}
              title="No se encontraron productos"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  onSelect={() => addProduct(product)}
                  product={product}
                />
              ))}
            </div>
          )}
        </section>

        <CartPanel
          cart={cart}
          changeQuantity={changeQuantity}
          clearCart={() => setCart([])}
          itemCount={itemCount}
          onCheckout={() => setCheckoutOpen(true)}
          totalCents={totalCents}
        />
      </div>

      <MobileCartBar
        itemCount={itemCount}
        onCheckout={() => setCheckoutOpen(true)}
        totalCents={totalCents}
      />

      <CheckoutModal
        cart={cart}
        onClose={() => setCheckoutOpen(false)}
        onSubmit={confirmSale}
        open={checkoutOpen}
        totalCents={totalCents}
      />

      {customizerProduct && (
        <ProductCustomizer
          onAdd={(selection) => {
            addCustomized(customizerProduct, selection);
            setCustomizerProduct(null);
          }}
          onClose={() => setCustomizerProduct(null)}
          open={customizerProduct !== null}
          product={customizerProduct}
        />
      )}
    </main>
  );
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }, (_, index) => (
        <div
          className="card card-border h-36 bg-base-100 p-3"
          key={index}
        >
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-4 w-1/2" />
          <div className="skeleton mt-auto h-5 w-16" />
        </div>
      ))}
    </div>
  );
}

function ProductCard({
  product,
  onSelect,
}: {
  product: ProductView;
  onSelect: () => void;
}) {
  const image = product.images[0];

  return (
    <button
      className="card card-border bg-base-100 text-left transition hover:border-primary/60 active:scale-[0.98]"
      onClick={onSelect}
      type="button"
    >
      {image ? (
        <figure>
          <Image
            alt=""
            className="h-24 w-full object-cover sm:h-28"
            height={160}
            src={apiAssetUrl(image.url)}
            width={240}
          />
        </figure>
      ) : null}
      <div className="card-body gap-1 p-3">
        <span className="line-clamp-2 min-h-10 text-sm font-semibold leading-tight">
          {product.name}
        </span>
        {product.modifiers.length > 0 ? (
          <span className="text-xs text-base-content/60">
            {product.modifiers.length}{" "}
            {product.modifiers.length === 1 ? "opción" : "opciones"}
          </span>
        ) : null}
        <span className="mt-auto text-base font-bold tabular-nums text-primary">
          {formatMoney(product.priceCents)}
        </span>
      </div>
    </button>
  );
}

function QuantityStepper({
  quantity,
  onChange,
}: {
  quantity: number;
  onChange: (delta: number) => void;
}) {
  return (
    <div className="join">
      <button
        aria-label="Quitar uno"
        className="btn btn-sm join-item"
        onClick={() => onChange(-1)}
        type="button"
      >
        <Minus size={14} />
      </button>
      <span className="btn btn-sm join-item pointer-events-none w-9 tabular-nums">
        {quantity}
      </span>
      <button
        aria-label="Agregar uno"
        className="btn btn-sm join-item"
        onClick={() => onChange(1)}
        type="button"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

function CartPanel({
  cart,
  changeQuantity,
  clearCart,
  itemCount,
  onCheckout,
  totalCents,
}: {
  cart: CartItem[];
  changeQuantity: (itemKey: string, delta: number) => void;
  clearCart: () => void;
  itemCount: number;
  onCheckout: () => void;
  totalCents: number;
}) {
  return (
    <Card className="hidden h-fit lg:sticky lg:top-16 lg:block">
      <CardBody className="gap-0 p-4">
        <div className="flex items-center justify-between pb-3">
          <h2 className="text-base font-semibold">
            Carrito
            <span className="ml-2 align-middle text-sm font-normal text-base-content/60">
              {itemCount} {itemCount === 1 ? "artículo" : "artículos"}
            </span>
          </h2>
          <button
            aria-label="Vaciar carrito"
            className="btn btn-ghost btn-sm btn-square text-error"
            disabled={cart.length === 0}
            onClick={clearCart}
            type="button"
          >
            <Trash2 size={17} />
          </button>
        </div>

        {cart.length === 0 ? (
          <p className="border-y border-base-300 py-10 text-center text-sm text-base-content/50">
            Toca un producto para agregarlo al pedido.
          </p>
        ) : (
          <ul className="max-h-[45vh] divide-y divide-base-300 overflow-y-auto border-y border-base-300">
            {cart.map((item) => (
              <li
                className="flex items-start gap-3 py-3"
                key={cartItemKey(item)}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                  {item.modifierOptionIds.length > 0 ? (
                    <p className="text-xs text-base-content/60">
                      {item.modifierOptionIds.length}{" "}
                      {item.modifierOptionIds.length === 1
                        ? "personalización"
                        : "personalizaciones"}
                    </p>
                  ) : null}
                  {item.notes ? (
                    <p className="truncate text-xs text-base-content/50">
                      Nota: {item.notes}
                    </p>
                  ) : null}
                  <p className="text-xs tabular-nums text-base-content/60">
                    {formatMoney(item.priceCents)} c/u
                  </p>
                </div>
                <QuantityStepper
                  onChange={(delta) => changeQuantity(cartItemKey(item), delta)}
                  quantity={item.quantity}
                />
                <p className="w-20 text-right text-sm font-semibold tabular-nums">
                  {formatMoney(item.priceCents * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between pt-4">
          <span className="text-sm text-base-content/60">Total</span>
          <span className="text-2xl font-bold tabular-nums">
            {formatMoney(totalCents)}
          </span>
        </div>
        <Button
          block
          className="mt-3"
          disabled={cart.length === 0}
          onClick={onCheckout}
          size="lg"
          variant="primary"
        >
          Cobrar
        </Button>
      </CardBody>
    </Card>
  );
}

function MobileCartBar({
  itemCount,
  onCheckout,
  totalCents,
}: {
  itemCount: number;
  onCheckout: () => void;
  totalCents: number;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-base-300 bg-base-100/95 p-3 backdrop-blur lg:hidden">
      <Button
        block
        disabled={itemCount === 0}
        onClick={onCheckout}
        size="lg"
        variant="primary"
      >
        <span className="flex w-full items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-medium">
            <ShoppingBag size={18} />
            {itemCount} {itemCount === 1 ? "artículo" : "artículos"}
          </span>
          <span className="font-bold tabular-nums">
            Cobrar {formatMoney(totalCents)}
          </span>
        </span>
      </Button>
    </div>
  );
}

function CheckoutModal({
  cart,
  onClose,
  onSubmit,
  open,
  totalCents,
}: {
  cart: CartItem[];
  onClose: () => void;
  onSubmit: (values: {
    paymentMethod: PaymentMethod;
    amountReceived: string;
  }) => Promise<void>;
  open: boolean;
  totalCents: number;
}) {
  return (
    <Modal onClose={onClose} open={open} title="Cobrar pedido">
      <div className="mb-4 flex items-baseline justify-between rounded-box bg-base-200 px-4 py-3">
        <span className="text-sm text-base-content/60">Total a cobrar</span>
        <span className="text-2xl font-bold tabular-nums">
          {formatMoney(totalCents)}
        </span>
      </div>

      <ul className="mb-4 max-h-32 divide-y divide-base-300 overflow-y-auto border-y border-base-300">
        {cart.map((item) => (
          <li
            className="flex justify-between gap-3 py-2 text-sm"
            key={cartItemKey(item)}
          >
            <span className="min-w-0 truncate">
              {item.quantity} × {item.name}
              {item.modifierOptionIds.length > 0 ? (
                <span className="ml-1 text-xs text-base-content/60">
                  (+{item.modifierOptionIds.length})
                </span>
              ) : null}
            </span>
            <span className="shrink-0 tabular-nums">
              {formatMoney(item.priceCents * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <Formik
        initialValues={{
          paymentMethod: "cash" as PaymentMethod,
          amountReceived: String(totalCents / 100),
        }}
        onSubmit={onSubmit}
        validationSchema={checkoutSchema}
      >
        {({ errors, isSubmitting, setFieldValue, touched, values }) => {
          const receivedCents = pesosToCents(values.amountReceived);
          const changeCents = Math.max(receivedCents - totalCents, 0);

          return (
            <Form className="flex flex-col gap-4" id="checkout-form">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["cash", Banknote],
                    ["card", CreditCard],
                    ["bank_transfer", Send],
                  ] as const
                ).map(([method, Icon]) => (
                  <button
                    className={clsx(
                      "btn h-auto flex-col gap-1 py-3",
                      values.paymentMethod === method
                        ? "btn-neutral"
                        : "btn-outline",
                    )}
                    key={method}
                    onClick={() => setFieldValue("paymentMethod", method)}
                    type="button"
                  >
                    <Icon size={20} />
                    <span className="text-xs font-medium">
                      {paymentLabels[method]}
                    </span>
                  </button>
                ))}
              </div>

              {values.paymentMethod === "cash" ? (
                <>
                  <TextField
                    error={touched.amountReceived && errors.amountReceived}
                    id="amountReceived"
                    inputClassName="text-lg font-semibold tabular-nums"
                    inputMode="decimal"
                    label="Efectivo recibido"
                    name="amountReceived"
                    onChange={(event) =>
                      setFieldValue("amountReceived", event.target.value)
                    }
                    type="number"
                    value={values.amountReceived}
                  />
                  <QuickCash
                    onSelect={(cents) =>
                      setFieldValue("amountReceived", String(cents / 100))
                    }
                    totalCents={totalCents}
                  />
                  <div className="flex items-center justify-between rounded-box bg-success/10 px-4 py-3 text-success">
                    <span className="text-sm font-medium">Cambio</span>
                    <span className="text-xl font-bold tabular-nums">
                      {formatMoney(changeCents)}
                    </span>
                  </div>
                </>
              ) : null}

              <Button
                block
                loading={isSubmitting}
                size="lg"
                type="submit"
                variant="primary"
              >
                Confirmar venta
              </Button>
            </Form>
          );
        }}
      </Formik>
    </Modal>
  );
}

function QuickCash({
  totalCents,
  onSelect,
}: {
  totalCents: number;
  onSelect: (cents: number) => void;
}) {
  const amounts = [totalCents, 5000, 10000, 20000, 50000]
    .filter(
      (value, index, values) =>
        value >= totalCents && values.indexOf(value) === index,
    )
    .slice(0, 5);

  return (
    <div className="flex flex-wrap gap-2">
      {amounts.map((cents) => (
        <button
          className="btn btn-soft btn-sm"
          key={cents}
          onClick={() => onSelect(cents)}
          type="button"
        >
          {formatMoney(cents)}
        </button>
      ))}
    </div>
  );
}

function cartItemKey(item: {
  productId: string;
  modifierOptionIds: string[];
  notes?: string;
}): string {
  const sorted = [...item.modifierOptionIds].sort();
  return `${item.productId}#${sorted.join(",")}#${item.notes ?? ""}`;
}

function calculateExtraCents(product: ProductView, optionIds: string[]): number {
  let total = 0;
  for (const optionId of optionIds) {
    for (const modifier of product.modifiers) {
      const option = modifier.options.find((option) => option.id === optionId);
      if (option) {
        total += option.priceCents;
        break;
      }
    }
  }
  return total;
}
