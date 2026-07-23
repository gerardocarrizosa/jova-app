"use client";

import { Form, Formik } from "formik";
import * as Yup from "yup";

import { Button, TextField } from "@/components/ui";

const categorySchema = Yup.object({
  name: Yup.string()
    .min(2, "Mínimo 2 caracteres")
    .max(100, "Máximo 100 caracteres")
    .required("El nombre es obligatorio"),
});

export type CategoryFormValues = {
  name: string;
};

export type CategoryFormProps = {
  initialValues: CategoryFormValues;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
  submitLabel: string;
};

export function CategoryForm({
  initialValues,
  onSubmit,
  submitLabel,
}: CategoryFormProps) {
  return (
    <Formik
      initialValues={initialValues}
      validationSchema={categorySchema}
      onSubmit={onSubmit}
    >
      {({
        errors,
        touched,
        values,
        handleBlur,
        handleChange,
        isSubmitting,
      }) => (
        <Form className="flex flex-col gap-4">
          <TextField
            error={touched.name && errors.name}
            hint="Ej. Bebidas calientes"
            id="name"
            label="Nombre de la categoría"
            name="name"
            onBlur={handleBlur}
            onChange={handleChange}
            placeholder="Ej. Bebidas calientes"
            type="text"
            value={values.name}
          />

          <div className="mt-2 flex items-center gap-3">
            <Button loading={isSubmitting} size="lg" type="submit" variant="primary">
              {submitLabel}
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
