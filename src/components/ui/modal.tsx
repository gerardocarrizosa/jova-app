"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect } from "react";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Sticky footer content (e.g. the form submit button). */
  footer?: React.ReactNode;
  className?: string;
};

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <dialog className="modal modal-open modal-bottom sm:modal-middle">
      <div
        className={clsx(
          "modal-box flex max-h-[92dvh] flex-col gap-0 p-0",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-base-300 px-5 py-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button
            aria-label="Cerrar"
            className="btn btn-ghost btn-sm btn-square"
            onClick={onClose}
            type="button"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="border-t border-base-300 px-5 py-4">{footer}</div>
        ) : null}
      </div>
      <div className="modal-backdrop bg-neutral/60" onClick={onClose}>
        <button type="button">Cerrar</button>
      </div>
    </dialog>
  );
}
