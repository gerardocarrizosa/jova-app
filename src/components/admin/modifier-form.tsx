"use client";

import clsx from "clsx";
import { Form, Formik } from "formik";
import { Minus, Plus } from "lucide-react";
import * as Yup from "yup";

import { Button, TextField } from "@/components/ui";
import type { ModifierView } from "@/lib/api-types";
import { centsToPesos, pesosToCents } from "@/lib/money";

const modifierSchema = Yup.object({
  name: Yup.string()
    .min(2, "Mínimo 2 caracteres")
    .max(150, "Máximo 150 caracteres")
    .required("El nombre es obligatorio"),
  selectionType: Yup.mixed<"single" | "multiple">()
    .oneOf(["single", "multiple"])
    .required("El tipo de selección es obligatorio"),
  required: Yup.boolean().required(),
  active: Yup.boolean().required(),
  options: Yup.array()
    .of(
      Yup.object({
        id: Yup.string(),
        name: Yup.string()
          .min(2, "Mínimo 2 caracteres")
          .max(150, "Máximo 150 caracteres")
          .required("El nombre es obligatorio"),
        pricePesos: Yup.number()
          .min(0, "El precio no puede ser negativo")
          .required("El precio es obligatorio"),
      }),
    )
    .min(1, "Agrega al menos una opción")
    .required(),
});

export type ModifierFormValues = {
  name: string;
  selectionType: "single" | "multiple";
  required: boolean;
  active: boolean;
  options: { id?: string; name: string; pricePesos: string }[];
};

export type ModifierFormProps = {
  initialValues: ModifierFormValues;
  onSubmit: (values: ModifierFormValues) => Promise<void>;
  submitLabel: string;
};

export function ModifierForm({
  initialValues,
  onSubmit,
  submitLabel,
}: ModifierFormProps) {
  return (
    <Formik
      initialValues={initialValues}
      validationSchema={modifierSchema}
      onSubmit={async (values, helpers) => {
        await onSubmit(values);
        helpers.setSubmitting(false);
      }}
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
            label="Nombre del modificador"
            name="name"
            onBlur={handleBlur}
            onChange={handleChange}
            placeholder="Ej. Tipo de leche"
            type="text"
            value={values.name}
          />

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Tipo de selección</legend>
            <select
              className={clsx(
                "select w-full",
                touched.selectionType && errors.selectionType && "select-error",
              )}
              id="selectionType"
              name="selectionType"
              onBlur={handleBlur}
              onChange={(event) =>
                setFieldValue("selectionType", event.target.value)
              }
              value={values.selectionType}
            >
              <option value="single">Selección simple</option>
              <option value="multiple">Selección múltiple</option>
            </select>
            {touched.selectionType && errors.selectionType ? (
              <p className="label text-error">{errors.selectionType}</p>
            ) : null}
          </fieldset>

          <div className="grid grid-cols-2 gap-4">
            <label className="fieldset-label cursor-pointer gap-3">
              <input
                checked={values.required}
                className="checkbox"
                name="required"
                onChange={handleChange}
                type="checkbox"
              />
              <span className="fieldset-legend">Obligatorio</span>
            </label>

            <label className="fieldset-label cursor-pointer gap-3">
              <input
                checked={values.active}
                className="checkbox checkbox-success"
                name="active"
                onChange={handleChange}
                type="checkbox"
              />
              <span className="fieldset-legend">Activo</span>
            </label>
          </div>

          <div className="rounded-box border border-base-300 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">Opciones</h3>
              <Button
                onClick={() =>
                  setFieldValue("options", [
                    ...values.options,
                    { name: "", pricePesos: "0" },
                  ])
                }
                size="sm"
                type="button"
                variant="soft"
              >
                <Plus size={16} />
                Agregar opción
              </Button>
            </div>

            <div className="flex flex-col gap-3">
              {values.options.map((option, index) => (
                <div
                  className="grid grid-cols-[1fr_1fr_auto] items-start gap-2"
                  key={option.id ?? `new-${index}`}
                >
                  <TextField
                    error={
                      touched.options?.[index]?.name &&
                      (errors.options?.[index] as Yup.ValidationError | undefined)?.message
                    }
                    id={`options[${index}].name`}
                    label={index === 0 ? "Nombre" : undefined}
                    name={`options[${index}].name`}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    placeholder="Ej. Entera"
                    type="text"
                    value={option.name}
                  />
                  <TextField
                    error={
                      touched.options?.[index]?.pricePesos &&
                      (errors.options?.[index] as Yup.ValidationError | undefined)?.message
                    }
                    id={`options[${index}].pricePesos`}
                    inputMode="decimal"
                    label={index === 0 ? "Precio extra" : undefined}
                    name={`options[${index}].pricePesos`}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    placeholder="0.00"
                    step="0.01"
                    type="number"
                    value={option.pricePesos}
                  />
                  <div className={clsx("flex", index === 0 && "pt-7")}>
                    <Button
                      className="btn-square text-error"
                      disabled={values.options.length <= 1}
                      onClick={() => {
                        const next = values.options.filter((_, i) => i !== index);
                        setFieldValue("options", next);
                      }}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <Minus size={16} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            {typeof errors.options === "string" ? (
              <p className="label text-error">{errors.options}</p>
            ) : null}
          </div>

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

export function modifierToFormValues(modifier: ModifierView): ModifierFormValues {
  return {
    name: modifier.name,
    selectionType: modifier.selectionType,
    required: modifier.required,
    active: modifier.active,
    options: modifier.options.map((option) => ({
      id: option.id,
      name: option.name,
      pricePesos: String(centsToPesos(option.priceCents)),
    })),
  };
}

export function formValuesToModifierPayload(values: ModifierFormValues): {
  name: string;
  selectionType: "single" | "multiple";
  required: boolean;
  active: boolean;
  options: { id?: string; name: string; priceCents: number }[];
} {
  return {
    name: values.name.trim(),
    selectionType: values.selectionType,
    required: values.required,
    active: values.active,
    options: values.options.map((option) => ({
      id: option.id,
      name: option.name.trim(),
      priceCents: pesosToCents(option.pricePesos),
    })),
  };
}
