"use client";

import clsx from "clsx";
import { Form, Formik } from "formik";
import * as Yup from "yup";

import { Button, TextField } from "@/components/ui";
import type { CategoryView } from "@/lib/api-types";

const productSchema = Yup.object({
  name: Yup.string()
    .min(2, "Mínimo 2 caracteres")
    .max(150, "Máximo 150 caracteres")
    .required("El nombre es obligatorio"),
  description: Yup.string().max(2000, "Máximo 2000 caracteres"),
  categoryId: Yup.string().required("La categoría es obligatoria"),
  pricePesos: Yup.number()
    .min(0, "El precio no puede ser negativo")
    .required("El precio es obligatorio"),
});

export type ProductFormValues = {
  name: string;
  description: string;
  categoryId: string;
  pricePesos: string;
};

export type ProductFormProps = {
  initialValues: ProductFormValues;
  categories: CategoryView[];
  onSubmit: (values: ProductFormValues) => Promise<void>;
  submitLabel: string;
};

export function ProductForm({
  initialValues,
  categories,
  onSubmit,
  submitLabel,
}: ProductFormProps) {
  return (
    <Formik
      initialValues={initialValues}
      validationSchema={productSchema}
      onSubmit={onSubmit}
    >
      {({
        errors,
        touched,
        values,
        handleBlur,
        handleChange,
        isSubmitting,
        setFieldValue,
      }) => (
        <Form className="flex flex-col gap-4">
          <TextField
            error={touched.name && errors.name}
            id="name"
            label="Nombre del producto"
            name="name"
            onBlur={handleBlur}
            onChange={handleChange}
            placeholder="Ej. Café Americano"
            type="text"
            value={values.name}
          />

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Descripción</legend>
            <textarea
              className={clsx(
                "textarea w-full",
                touched.description && errors.description && "textarea-error",
              )}
              id="description"
              name="description"
              onBlur={handleBlur}
              onChange={handleChange}
              placeholder="Opcional: ingredientes, notas, etc."
              rows={3}
              value={values.description}
            />
            {touched.description && errors.description ? (
              <p className="label text-error">{errors.description}</p>
            ) : null}
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Categoría</legend>
            <select
              className={clsx(
                "select w-full",
                touched.categoryId && errors.categoryId && "select-error",
              )}
              id="categoryId"
              name="categoryId"
              onBlur={handleBlur}
              onChange={(event) => setFieldValue("categoryId", event.target.value)}
              value={values.categoryId}
            >
              <option value="">Selecciona una categoría</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {touched.categoryId && errors.categoryId ? (
              <p className="label text-error">{errors.categoryId}</p>
            ) : null}
          </fieldset>

          <TextField
            error={touched.pricePesos && errors.pricePesos}
            hint="Ej. 45.00"
            id="pricePesos"
            inputMode="decimal"
            label="Precio"
            name="pricePesos"
            onBlur={handleBlur}
            onChange={handleChange}
            placeholder="0.00"
            step="0.01"
            type="number"
            value={values.pricePesos}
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
