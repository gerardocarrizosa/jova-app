"use client";

import clsx from "clsx";
import { useMemo, useState } from "react";

import { Button, Modal } from "@/components/ui";
import type { ProductModifierView, ProductView } from "@/lib/api-types";
import { formatMoney } from "@/lib/money";

export type CustomizerSelection = {
  modifierOptionIds: string[];
  notes: string;
};

export type ProductCustomizerProps = {
  product: ProductView;
  open: boolean;
  onClose: () => void;
  onAdd: (selection: CustomizerSelection) => void;
};

export function ProductCustomizer({
  product,
  open,
  onClose,
  onAdd,
}: ProductCustomizerProps) {
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);

  const selectedByModifier = useMemo(() => {
    const grouped = new Map<string, string[]>();
    for (const modifier of product.modifiers) {
      grouped.set(modifier.modifierId, []);
    }
    for (const optionId of selectedOptionIds) {
      for (const modifier of product.modifiers) {
        if (modifier.options.some((option) => option.id === optionId)) {
          grouped.set(modifier.modifierId, [
            ...(grouped.get(modifier.modifierId) ?? []),
            optionId,
          ]);
          break;
        }
      }
    }
    return grouped;
  }, [selectedOptionIds, product.modifiers]);

  const extraCents = useMemo(() => {
    let total = 0;
    for (const optionId of selectedOptionIds) {
      for (const modifier of product.modifiers) {
        const option = modifier.options.find((option) => option.id === optionId);
        if (option) {
          total += option.priceCents;
          break;
        }
      }
    }
    return total;
  }, [selectedOptionIds, product.modifiers]);

  const missingRequired = useMemo(() => {
    return product.modifiers.filter(
      (modifier) =>
        modifier.required && (selectedByModifier.get(modifier.modifierId) ?? []).length === 0,
    );
  }, [product.modifiers, selectedByModifier]);

  const isValid = missingRequired.length === 0;

  function toggleOption(modifier: ProductModifierView, optionId: string) {
    setSelectedOptionIds((current) => {
      if (modifier.selectionType === "single") {
        const otherIds = current.filter(
          (id) => !modifier.options.some((option) => option.id === id),
        );
        if (current.includes(optionId)) {
          return otherIds;
        }
        return [...otherIds, optionId];
      }

      if (current.includes(optionId)) {
        return current.filter((id) => id !== optionId);
      }
      return [...current, optionId];
    });
  }

  function handleAdd() {
    setTouched(true);
    if (!isValid) return;
    onAdd({ modifierOptionIds: selectedOptionIds, notes: notes.trim() });
    setSelectedOptionIds([]);
    setNotes("");
    setTouched(false);
  }

  return (
    <Modal
      footer={
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <span className="text-base-content/60">Total ítem: </span>
            <span className="font-bold tabular-nums">
              {formatMoney(product.priceCents + extraCents)}
            </span>
          </div>
          <Button
            disabled={touched && !isValid}
            onClick={handleAdd}
            variant="primary"
          >
            Agregar al carrito
          </Button>
        </div>
      }
      onClose={onClose}
      open={open}
      title={`Personalizar ${product.name}`}
    >
      <div className="flex flex-col gap-5">
        {product.modifiers.map((modifier) => {
          const selected = selectedByModifier.get(modifier.modifierId) ?? [];
          return (
            <div key={modifier.modifierId}>
              <div className="mb-2 flex items-center gap-2">
                <h4 className="font-semibold">{modifier.name}</h4>
                {modifier.required ? (
                  <span className="badge badge-error badge-sm">Obligatorio</span>
                ) : null}
              </div>
              <div className="flex flex-col gap-2">
                {modifier.options.map((option) => {
                  const isSelected = selected.includes(option.id);
                  const inputId = `${modifier.modifierId}-${option.id}`;
                  return (
                    <label
                      className="fieldset-label cursor-pointer items-start gap-3"
                      htmlFor={inputId}
                      key={option.id}
                    >
                      <input
                        checked={isSelected}
                        className={clsx(
                          modifier.selectionType === "single" ? "radio" : "checkbox",
                        )}
                        id={inputId}
                        onChange={() => toggleOption(modifier, option.id)}
                        type={
                          modifier.selectionType === "single" ? "radio" : "checkbox"
                        }
                      />
                      <div className="flex flex-1 items-center justify-between">
                        <span>{option.name}</span>
                        {option.priceCents > 0 ? (
                          <span className="text-sm tabular-nums text-base-content/70">
                            +{formatMoney(option.priceCents)}
                          </span>
                        ) : null}
                      </div>
                    </label>
                  );
                })}
              </div>
              {touched && modifier.required && selected.length === 0 ? (
                <p className="label text-error">Selecciona una opción</p>
              ) : null}
            </div>
          );
        })}

        <fieldset className="fieldset">
          <legend className="fieldset-legend">Notas</legend>
          <textarea
            className="textarea w-full"
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Ej. Sin hielo, temperatura tibia…"
            rows={2}
            value={notes}
          />
        </fieldset>
      </div>
    </Modal>
  );
}
