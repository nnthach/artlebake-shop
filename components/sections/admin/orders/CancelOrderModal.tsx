"use client";

import { authenticatedFetch as fetch } from "@/lib/fastapi/auth-fetch";
import { useCallback, useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useI18n } from "@/context/I18nContext";

export interface CancellationReason {
  code: string;
  name: { vi: string; en: string };
  requires_note: boolean;
}

interface CancelOrderModalProps {
  orderCode: string;
  /** The amount to give back when the customer already paid at the store. */
  refund: string | null;
  /** Resolves to false when cancelling failed, so the dialog keeps the input. */
  onConfirm: (reason: string, note: string) => Promise<boolean>;
}

const NOTE_MAX_LENGTH = 500;

export default function CancelOrderModal({
  orderCode,
  refund,
  onConfirm,
}: CancelOrderModalProps) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [reasons, setReasons] = useState<CancellationReason[]>([]);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadReasons = useCallback(async () => {
    setHasLoadError(false);
    try {
      const response = await fetch("/api/admin/orders/cancellation-reasons");
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to load cancellation reasons");
      }
      setReasons(data.data);
    } catch (error) {
      console.error("Load cancellation reasons error:", error);
      setHasLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setCode("");
    setNote("");
    loadReasons();
  }, [open, loadReasons]);

  const noteRequired =
    reasons.find((reason) => reason.code === code)?.requires_note ?? false;
  const canSubmit = !!code && (!noteRequired || !!note.trim()) && !isSubmitting;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    const cancelled = await onConfirm(code, note.trim());
    setIsSubmitting(false);
    if (cancelled) setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="gap-2">
          <X className="h-4 w-4" />
          {t("admin.orderDetailSheet.footer.cancel")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("admin.cancelOrderModal.title")}</DialogTitle>
          <DialogDescription>
            {t("admin.cancelOrderModal.description").replace(
              "{orderCode}",
              orderCode,
            )}
          </DialogDescription>
        </DialogHeader>

        {refund && (
          <p className="rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
            {t("admin.cancelOrderModal.refund").replace("{amount}", refund)}
          </p>
        )}

        {hasLoadError ? (
          <div className="flex items-center justify-between gap-3 text-sm text-red-600">
            {t("admin.cancelOrderModal.loadError")}
            <Button variant="outline" size="sm" onClick={loadReasons}>
              {t("admin.cancelOrderModal.retry")}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-2">
              <label htmlFor="cancel-reason" className="text-sm font-medium">
                {t("admin.cancelOrderModal.reason")}{" "}
                <span className="text-red-600">*</span>
              </label>
              <select
                id="cancel-reason"
                className="h-9 w-full rounded-md border bg-white px-2 text-sm"
                value={code}
                disabled={isSubmitting}
                onChange={(event) => setCode(event.target.value)}
              >
                <option value="" disabled>
                  {t("admin.cancelOrderModal.reasonPlaceholder")}
                </option>
                {reasons.map((reason) => (
                  <option key={reason.code} value={reason.code}>
                    {reason.name[locale]}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <label htmlFor="cancel-note" className="text-sm font-medium">
                {t("admin.cancelOrderModal.note")}{" "}
                {noteRequired && <span className="text-red-600">*</span>}
              </label>
              <textarea
                id="cancel-note"
                className="min-h-20 w-full rounded-md border p-2 text-sm"
                maxLength={NOTE_MAX_LENGTH}
                placeholder={t("admin.cancelOrderModal.notePlaceholder")}
                value={note}
                disabled={isSubmitting}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isSubmitting}>
              {t("admin.cancelOrderModal.back")}
            </Button>
          </DialogClose>
          <Button onClick={handleConfirm} disabled={!canSubmit}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("admin.cancelOrderModal.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
