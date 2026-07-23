"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import toast from "react-hot-toast";

import {
  formValuesToModifierPayload,
  ModifierForm,
  type ModifierFormValues,
} from "@/components/admin/modifier-form";
import { AppHeader } from "@/components/app-header";
import { ProtectedPage } from "@/components/protected-page";
import { Button, Card, CardBody, PageHeader } from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type { CreateModifierPayload, ModifierView } from "@/lib/api-types";
import { getStoredUser } from "@/lib/auth-storage";

export default function NewModifierPage() {
  return (
    <ProtectedPage>
      <NewModifier />
    </ProtectedPage>
  );
}

function NewModifier() {
  const router = useRouter();

  useEffect(() => {
    const user = getStoredUser();
    if (user?.role !== "administrator") {
      router.replace("/pos");
    }
  }, [router]);

  async function handleSubmit(values: ModifierFormValues) {
    const toastId = toast.loading("Creando modificador…");
    try {
      const payload: CreateModifierPayload = formValuesToModifierPayload(values);
      const modifier = await apiClient.post<ModifierView>("/modifiers", payload);
      toast.success("Modificador creado", { id: toastId });
      router.push(`/admin/modifiers/${modifier.id}/edit`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo crear el modificador",
        { id: toastId },
      );
    }
  }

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
          description="Crea un grupo de opciones reutilizable."
          title="Nuevo modificador"
        />

        <Card>
          <CardBody className="p-5">
            <ModifierForm
              initialValues={{
                name: "",
                selectionType: "single",
                required: false,
                active: true,
                options: [{ name: "", pricePesos: "0" }],
              }}
              onSubmit={handleSubmit}
              submitLabel="Crear modificador"
            />
          </CardBody>
        </Card>
      </section>
    </main>
  );
}
