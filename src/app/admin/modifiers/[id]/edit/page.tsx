"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
  formValuesToModifierPayload,
  ModifierForm,
  modifierToFormValues,
  type ModifierFormValues,
} from "@/components/admin/modifier-form";
import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import { Button, Card, CardBody, PageHeader } from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type { ModifierView, UpdateModifierPayload } from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";

export default function EditModifierPage() {
  return (
    <ProtectedPage>
      <EditModifier />
    </ProtectedPage>
  );
}

function EditModifier() {
  const router = useRouter();
  const params = useParams();
  const modifierId = params.id as string;

  const [modifier, setModifier] = useState<ModifierView | null>(null);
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
        const result = await apiClient.get<ModifierView>(`/modifiers/${modifierId}`);
        if (!active) return;
        setModifier(result);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudo cargar el modificador",
        );
        if (!active) return;
        router.replace("/admin/modifiers");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [modifierId, router]);

  async function handleSubmit(values: ModifierFormValues) {
    if (!modifier) return;
    const toastId = toast.loading("Guardando cambios…");
    try {
      const payload: UpdateModifierPayload = formValuesToModifierPayload(values);
      const updated = await apiClient.patch<ModifierView>(`/modifiers/${modifierId}`, payload);
      toast.success("Cambios guardados", { id: toastId });
      setModifier(updated);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudieron guardar los cambios",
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

  if (!modifier) return null;

  return (
    <main className="min-h-dvh bg-base-200">
      <AppHeader />
      <section className="mx-auto max-w-xl px-4 py-5">
        <div className="mb-4">
          <Link href="/admin/modifiers">
            <Button size="sm" variant="ghost">
              <ArrowLeft size={16} />
              Volver a modificadores
            </Button>
          </Link>
        </div>

        <PageHeader
          description="Edita el modificador y sus opciones."
          title="Editar modificador"
        />

        <Card>
          <CardBody className="p-5">
            <ModifierForm
              initialValues={modifierToFormValues(modifier)}
              onSubmit={handleSubmit}
              submitLabel="Guardar cambios"
            />
          </CardBody>
        </Card>
      </section>
    </main>
  );
}
