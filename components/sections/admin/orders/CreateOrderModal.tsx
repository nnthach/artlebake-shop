"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Minus, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import DeliveryAddress from "@/app/order/components/DeliveryAddress";
import InputFormField from "@/components/custom/InputFormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/context/I18nContext";
import { authenticatedFetch } from "@/lib/fastapi/auth-fetch";
import { createShippingSchema, ShippingFormData } from "@/lib/validations/order";
import {
  adminOrderPayload,
  orderLines,
  preorderDates,
  ReceiveMode,
  remainingFor,
  SellableProduct,
  StorePayment,
  TODAY,
} from "@/utils/admin-order";
import { cn } from "@/utils/format-sth";

const MENU_PAGE_SIZE = 100;
const EMPTY_FORM: ShippingFormData = {
  name: "",
  phone: "",
  email: "",
  city: "",
  district: "",
  ward: "",
  address: "",
  note: "",
  paymentMethod: "",
};

const formatPrice = (price: number) => `${price.toLocaleString("vi-VN")} đ`;
const formatDate = (date: string) => date.split("-").reverse().join("/");

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
  disabled: boolean;
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: ChoiceProps<T>) {
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex-1 cursor-pointer rounded-md border px-2 py-2 text-center text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
              value === option.value
                ? "border-primary bg-primary/10 font-semibold text-primary"
                : "hover:border-primary/50",
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={label}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
            {option.hint && (
              <span className="block text-xs font-normal text-muted-foreground">
                {option.hint}
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function PaymentLink({
  order,
  onClose,
}: {
  order: { orderCode: string; link: string };
  onClose: () => void;
}) {
  const { t } = useI18n();

  const copy = async () => {
    await navigator.clipboard.writeText(order.link);
    toast.success(t("admin.createOrderModal.copied"));
  };

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {t("admin.createOrderModal.linkTitle").replace(
            "{orderCode}",
            order.orderCode,
          )}
        </DialogTitle>
        <DialogDescription>
          {t("admin.createOrderModal.linkDescription")}
        </DialogDescription>
      </DialogHeader>
      <p className="break-all rounded-md border p-2 text-sm">{order.link}</p>
      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose}>
          {t("admin.createOrderModal.close")}
        </Button>
        <Button variant="outline" onClick={copy}>
          {t("admin.createOrderModal.copyLink")}
        </Button>
        <Button asChild>
          <a href={order.link} target="_blank" rel="noopener noreferrer">
            {t("admin.createOrderModal.openLink")}
          </a>
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function CreateOrderForm({
  onCreated,
  onClose,
}: {
  onCreated: () => void;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const [products, setProducts] = useState<SellableProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<ReceiveMode>("now");
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [payment, setPayment] = useState<StorePayment>("in_store");
  const [linkOrder, setLinkOrder] = useState<{
    orderCode: string;
    link: string;
  } | null>(null);
  const isSending = useRef(false);

  const schema = createShippingSchema(
    t,
    mode === "delivery" ? "delivery" : "pickup",
    { contact: mode === "now" ? "none" : "phone" },
  );
  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ShippingFormData>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_FORM,
  });

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setHasLoadError(false);
    try {
      const all: SellableProduct[] = [];
      let totalPages = 1;
      for (let page = 1; page <= totalPages; page++) {
        const response = await fetch(
          `/api/products/menu?locale=${locale}&page=${page}&limit=${MENU_PAGE_SIZE}`,
          { cache: "no-store" },
        );
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error("Menu request failed");
        all.push(...data.data);
        totalPages = data.pagination.total_pages;
      }
      setProducts(all);
    } catch (error) {
      console.error("Load cakes for a store order error:", error);
      setHasLoadError(true);
    }
    setIsLoading(false);
  }, [locale]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const dates = useMemo(() => preorderDates(products), [products]);
  // A schedule may close while the dialog is open.
  const date =
    mode !== "now" && dates.some(({ id }) => id === selectedDate)
      ? selectedDate
      : TODAY;
  const lines = orderLines(products, quantities, date);
  const total = lines.reduce(
    (sum, { product, quantity }) => sum + (product.price ?? 0) * quantity,
    0,
  );
  const onSale = products.filter((product) => remainingFor(product, date) > 0);
  const visible = onSale.filter((product) =>
    product.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const submit = async (customer: ShippingFormData) => {
    // The disabled button is a render late for a fast double click.
    if (isSending.current || lines.length === 0) return;
    isSending.current = true;
    try {
      const response = await authenticatedFetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          adminOrderPayload({ mode, date, payment, locale, lines, customer }),
        ),
      });
      const data = await response.json();
      if (response.status === 409) {
        toast.error(t("admin.createOrderModal.conflict"));
        await loadProducts();
        return;
      }
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to create order");
      }

      toast.success(t("admin.createOrderModal.success"));
      onCreated();
      if (data.data.payment_link) {
        setLinkOrder({
          orderCode: data.data.order_code,
          link: data.data.payment_link,
        });
      } else {
        onClose();
      }
    } catch (error) {
      console.error("Create store order error:", error);
      toast.error(t("admin.createOrderModal.error"));
      onCreated();
    } finally {
      isSending.current = false;
    }
  };

  if (linkOrder) return <PaymentLink order={linkOrder} onClose={onClose} />;

  return (
    <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
      <DialogHeader>
        <DialogTitle>{t("admin.createOrderModal.title")}</DialogTitle>
        <DialogDescription>
          {t("admin.createOrderModal.description")}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("admin.createOrderModal.search")}
            aria-label={t("admin.createOrderModal.search")}
          />
          {isLoading ? (
            <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin" />
          ) : hasLoadError ? (
            <div className="flex items-center justify-between gap-3 text-sm text-red-600">
              {t("admin.createOrderModal.loadError")}
              <Button variant="outline" size="sm" onClick={loadProducts}>
                {t("admin.createOrderModal.retry")}
              </Button>
            </div>
          ) : visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {t("admin.createOrderModal.noProducts")}
            </p>
          ) : (
            <ul className="max-h-60 divide-y overflow-y-auto rounded-md border md:max-h-[52vh]">
              {visible.map((product) => {
                const remaining = remainingFor(product, date);
                const quantity = Math.min(quantities[product.id] ?? 0, remaining);
                const setQuantity = (next: number) =>
                  setQuantities((previous) => ({
                    ...previous,
                    [product.id]: next,
                  }));
                return (
                  <li key={product.id} className="flex items-center gap-3 p-2">
                    {product.image_url[0] && (
                      <Image
                        src={product.image_url[0]}
                        alt=""
                        width={44}
                        height={44}
                        className="h-11 w-11 shrink-0 rounded-md object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(product.price ?? 0)} ·{" "}
                        {t("admin.createOrderModal.remaining").replace(
                          "{count}",
                          String(remaining),
                        )}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={isSubmitting || quantity === 0}
                        aria-label={t("admin.createOrderModal.decrease").replace(
                          "{name}",
                          product.name,
                        )}
                        onClick={() => setQuantity(quantity - 1)}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-7 text-center text-sm font-semibold">
                        {quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={isSubmitting || quantity >= remaining}
                        aria-label={t("admin.createOrderModal.increase").replace(
                          "{name}",
                          product.name,
                        )}
                        onClick={() => setQuantity(quantity + 1)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <Choice
            label={t("admin.createOrderModal.fulfillment")}
            value={mode}
            onChange={(next) => {
              setMode(next);
              clearErrors();
              // The address selects start empty each time they are shown.
              setValue("city", "");
              setValue("district", "");
              setValue("ward", "");
            }}
            disabled={isSubmitting}
            options={[
              { value: "now", label: t("admin.createOrderModal.takeNow") },
              { value: "pickup", label: t("admin.createOrderModal.pickup") },
              { value: "delivery", label: t("admin.createOrderModal.delivery") },
            ]}
          />

          {mode !== "now" && (
            <InputFormField
              label={t("admin.createOrderModal.date")}
              type="select"
              name="receive-date"
              value={date}
              onChange={(event) => setSelectedDate(event.target.value)}
              disabled={isSubmitting}
              selectData={[
                { value: TODAY, label: t("admin.createOrderModal.today") },
                ...dates.map((item) => ({
                  value: item.id,
                  label: formatDate(item.date),
                })),
              ]}
            />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <InputFormField
              label={t("admin.createOrderModal.name")}
              type="text"
              placeholder={
                mode === "now" ? t("admin.createOrderModal.walkIn") : undefined
              }
              required={mode !== "now"}
              disabled={isSubmitting}
              error={errors.name?.message}
              {...register("name")}
            />
            <InputFormField
              label={t("admin.createOrderModal.phone")}
              type="text"
              required={mode !== "now"}
              disabled={isSubmitting}
              error={errors.phone?.message}
              {...register("phone")}
            />
          </div>

          {mode === "delivery" && (
            <DeliveryAddress
              register={register}
              setValue={setValue}
              errors={errors}
              isSubmitting={isSubmitting}
            />
          )}

          <InputFormField
            label={t("admin.createOrderModal.note")}
            type="textarea"
            rows={2}
            disabled={isSubmitting}
            {...register("note")}
          />

          <Choice
            label={t("admin.createOrderModal.payment")}
            value={payment}
            onChange={setPayment}
            disabled={isSubmitting}
            options={[
              {
                value: "in_store",
                label: t("admin.createOrderModal.paid"),
                hint: t("admin.createOrderModal.paidHint"),
              },
              {
                value: "payos",
                label: t("admin.createOrderModal.online"),
                hint: t("admin.createOrderModal.onlineHint"),
              },
            ]}
          />

          <div className="space-y-1 border-t pt-3 text-sm">
            {lines.length === 0 ? (
              <p className="text-muted-foreground">
                {t("admin.createOrderModal.empty")}
              </p>
            ) : (
              lines.map(({ product, quantity }) => (
                <p key={product.id} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {product.name} × {quantity}
                  </span>
                  <span className="shrink-0">
                    {formatPrice((product.price ?? 0) * quantity)}
                  </span>
                </p>
              ))
            )}
            <p className="flex justify-between pt-1 text-base font-bold">
              <span>{t("admin.createOrderModal.total")}</span>
              <span>{formatPrice(total)}</span>
            </p>
          </div>

          <Button
            type="button"
            className="w-full"
            disabled={isSubmitting || isLoading || lines.length === 0}
            onClick={handleSubmit(submit)}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("admin.createOrderModal.submit")}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

export default function CreateOrderModal({
  onCreated,
}: {
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          {t("admin.createOrderModal.open")}
        </Button>
      </DialogTrigger>
      {/* Mounted per opening, so every order starts empty with fresh stock. */}
      {open && (
        <CreateOrderForm onCreated={onCreated} onClose={() => setOpen(false)} />
      )}
    </Dialog>
  );
}
