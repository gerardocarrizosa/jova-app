"use client";

import { Form, Formik } from "formik";
import { Coffee, Lock, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import * as Yup from "yup";

import {
  Button,
  Card,
  CardBody,
  TextField,
  ThemeToggle,
} from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import type { LoginResponse } from "@/lib/api-types";
import { storeSession } from "@/lib/auth-storage";

const loginSchema = Yup.object({
  email: Yup.string()
    .email("Ingresa un correo válido")
    .required("El correo es obligatorio"),
  password: Yup.string().required("La contraseña es obligatoria"),
});

export default function LoginPage() {
  const router = useRouter();

  return (
    <main className="grid min-h-dvh place-items-center bg-base-200 p-4">
      <div className="fixed right-3 top-3">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="grid size-12 place-items-center rounded-box bg-primary text-primary-content">
            <Coffee size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Jova Café</h1>
            <p className="text-sm text-base-content/60">
              Punto de venta para cafetería
            </p>
          </div>
        </div>

        <Card>
          <CardBody className="gap-4 p-5">
            <div>
              <h2 className="text-lg font-semibold">Iniciar sesión</h2>
              <p className="text-sm text-base-content/60">
                Ingresa tus credenciales para abrir la caja.
              </p>
            </div>

            <Formik
              initialValues={{ email: "", password: "" }}
              validationSchema={loginSchema}
              onSubmit={async (values, { setSubmitting }) => {
                const toastId = toast.loading("Iniciando sesión…");
                try {
                  const result = await apiClient.post<LoginResponse>(
                    "/auth/login",
                    values,
                    { auth: false },
                  );
                  storeSession(result.accessToken, result.user);
                  toast.success(`Bienvenido, ${result.user.fullName}`, {
                    id: toastId,
                  });
                  router.replace("/pos");
                } catch (error) {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "No se pudo iniciar sesión",
                    { id: toastId },
                  );
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {({
                errors,
                touched,
                values,
                handleBlur,
                handleChange,
                isSubmitting,
              }) => (
                <Form className="flex flex-col gap-1">
                  <TextField
                    autoComplete="email"
                    error={touched.email && errors.email}
                    icon={Mail}
                    id="email"
                    label="Correo electrónico"
                    name="email"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    placeholder="empleado@jova.local"
                    type="email"
                    value={values.email}
                  />
                  <TextField
                    autoComplete="current-password"
                    error={touched.password && errors.password}
                    icon={Lock}
                    id="password"
                    label="Contraseña"
                    name="password"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    placeholder="Tu contraseña"
                    type="password"
                    value={values.password}
                  />
                  <Button
                    block
                    className="mt-3"
                    loading={isSubmitting}
                    size="lg"
                    type="submit"
                    variant="primary"
                  >
                    Entrar
                  </Button>
                </Form>
              )}
            </Formik>
          </CardBody>
        </Card>
      </div>
    </main>
  );
}
