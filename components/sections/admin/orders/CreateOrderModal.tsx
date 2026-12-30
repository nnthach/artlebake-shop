"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CakeSlice, Check, Loader2, Minus, Plus, Search } from "lucide-react";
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
import {
  createShippingSchema,
  ShippingFormData,
} from "@/lib/validations/order";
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
const LOW_STOCK = 3;
const ALL_CATEGORIES = "";
const STEPS = ["cakes", "info", "payment"] as const;
type Step = (typeof STEPS)[number];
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
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex gap-1 rounded-lg bg-stone-200/60 p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "relative flex min-h-10 flex-1 cursor-pointer flex-col items-center justify-center rounded-md px-2 py-1.5 text-center text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
              value === option.value
                ? "bg-white font-semibold text-primary shadow-sm"
                : "text-stone-600 hover:text-stone-900",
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
              <span className="text-xs font-normal text-stone-500">
                {option.hint}
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Chips({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-2 text-sm"
    >
      <span className="mr-1 text-stone-600">{label}</span>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            "h-9 rounded-full border px-4 outline-none focus-visible:ring-2 focus-visible:ring-primary",
            value === option.id
              ? "border-primary bg-primary font-semibold text-white"
              : "border-stone-300 bg-white hover:border-primary",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function CakeTile({
  product,
  remaining,
  quantity,
  disabled,
  onAdd,
}: {
  product: SellableProduct;
  remaining: number;
  quantity: number;
  disabled: boolean;
  onAdd: () => void;
}) {
  const { t } = useI18n();
  const isOnSale = remaining > 0;

  return (
    <button
      type="button"
      disabled={disabled || quantity >= remaining}
      aria-label={
        isOnSale
          ? t("admin.createOrderModal.increase").replace("{name}", product.name)
          : undefined
      }
      onClick={onAdd}
      className={cn(
        "relative flex w-full flex-col overflow-hidden rounded-lg bg-white text-left outline-none ring-1 ring-stone-200 transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transform-none",
        quantity > 0 && "ring-2 ring-primary",
        isOnSale ? "enabled:hover:ring-primary" : "opacity-50 grayscale",
      )}
    >
      <span className="relative block aspect-[4/3] w-full bg-stone-100">
        {product.image_url[0] ? (
          <Image
            src={product.image_url[0]}
            alt=""
            fill
            sizes="220px"
            className="object-cover"
          />
        ) : (
          <CakeSlice className="absolute inset-0 m-auto h-8 w-8 text-stone-300" />
        )}
        {quantity > 0 && (
          <span className="absolute right-2 top-2 flex h-8 min-w-8 items-center justify-center rounded-full bg-primary px-2 text-base font-bold text-white">
            {quantity}
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col p-3">
        <span className="line-clamp-2 text-sm font-medium leading-snug">
          {product.name}
        </span>
        <span className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 pt-2">
          <span className="font-bold">
            {product.price !== null && formatPrice(product.price)}
          </span>
          <span
            className={cn(
              "text-xs",
              isOnSale && remaining <= LOW_STOCK
                ? "font-semibold text-amber-700"
                : "text-stone-500",
            )}
          >
            {isOnSale
              ? t("admin.createOrderModal.remaining").replace(
                  "{count}",
                  String(remaining),
                )
              : t("admin.createOrderModal.notOnSale")}
          </span>
        </span>
      </span>
    </button>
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
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [step, setStep] = useState<Step>("cakes");
  const [chosenMode, setMode] = useState<ReceiveMode>("now");
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [payment, setPayment] = useState<StorePayment>("in_store");
  const [linkOrder, setLinkOrder] = useState<{
    orderCode: string;
    link: string;
  } | null>(null);
  const isSending = useRef(false);
  const stepPanel = useRef<HTMLDivElement>(null);

  const dates = useMemo(() => preorderDates(products), [products]);
  // A schedule may close while the dialog is open.
  const date = dates.some(({ id }) => id === selectedDate)
    ? selectedDate
    : TODAY;
  // Cakes of a later date cannot be taken now.
  const mode = date !== TODAY && chosenMode === "now" ? "pickup" : chosenMode;

  const schema = createShippingSchema(
    t,
    mode === "delivery" ? "delivery" : "pickup",
    { contact: mode === "now" ? "none" : "phone" },
  );
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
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
        if (!response.ok || !data.success)
          throw new Error("Menu request failed");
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

  const lines = orderLines(products, quantities, date);
  const total = lines.reduce(
    (sum, { product, quantity }) => sum + (product.price ?? 0) * quantity,
    0,
  );
  const isOnSale = (product: SellableProduct) =>
    remainingFor(product, date) > 0;
  const hasStock = products.some(isOnSale);
  const nextDate = dates.find(({ id }) =>
    products.some((product) => remainingFor(product, id) > 0),
  );
  const categories = Array.from(
    new Map(products.map((product) => [product.category.id, product.category])),
    ([id, { name }]) => ({ id, label: name[locale] }),
  );
  const matches = products.filter(
    (product) =>
      (category === ALL_CATEGORIES || product.category.id === category) &&
      product.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const visible = [
    ...matches.filter(isOnSale),
    ...matches.filter((product) => !isOnSale(product)),
  ];

  const setQuantity = (id: string, next: number) =>
    setQuantities((previous) => ({ ...previous, [id]: next }));

  const changeMode = (next: ReceiveMode) => {
    setMode(next);
    clearErrors();
    // The address selects start empty each time they are shown.
    setValue("city", "");
    setValue("district", "");
    setValue("ward", "");
  };

  const goTo = (next: Step) => {
    setStep(next);
    stepPanel.current?.focus();
    stepPanel.current?.scrollTo({ top: 0 });
    // On a phone the whole dialog scrolls instead of this panel.
    stepPanel.current?.closest("[role=dialog]")?.scrollTo({ top: 0 });
  };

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
        goTo("cakes");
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

  const next = {
    cakes: () => goTo("info"),
    info: handleSubmit(() => goTo("payment")),
    payment: handleSubmit(submit, () => goTo("info")),
  }[step];
  const stepIndex = STEPS.indexOf(step);

  const customer = getValues();
  const summary = [
    [
      t("admin.createOrderModal.customer"),
      customer.name.trim() || t("admin.createOrderModal.walkIn"),
    ],
    [t("admin.createOrderModal.phone"), customer.phone.trim()],
    [
      t("admin.createOrderModal.fulfillment"),
      t(`admin.createOrderModal.${mode === "now" ? "takeNow" : mode}`),
    ],
    [
      t("admin.createOrderModal.date"),
      formatDate(dates.find(({ id }) => id === date)?.date ?? "") ||
        t("admin.createOrderModal.today"),
    ],
    [
      t("admin.createOrderModal.address"),
      mode === "delivery"
        ? [customer.address, customer.ward, customer.district, customer.city]
            .filter(Boolean)
            .join(", ")
        : "",
    ],
    [t("admin.createOrderModal.note"), customer.note?.trim() ?? ""],
  ].filter(([, value]) => value);

  if (linkOrder) return <PaymentLink order={linkOrder} onClose={onClose} />;

  return (
    <DialogContent className="flex h-[94vh] flex-col gap-0 overflow-y-auto p-0 md:max-w-[min(1180px,94vw)] md:flex-row md:overflow-hidden">
      <div className="flex min-w-0 shrink-0 flex-col bg-stone-100 md:min-h-0 md:shrink md:flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-stone-200 bg-white p-4 pr-12 md:px-6">
          <DialogHeader>
            <DialogTitle>{t("admin.createOrderModal.title")}</DialogTitle>
            <DialogDescription className="sr-only">
              {t("admin.createOrderModal.description")}
            </DialogDescription>
          </DialogHeader>
          <ol className="flex items-center gap-3 whitespace-nowrap text-xs sm:gap-4 sm:text-sm">
            {STEPS.map((name, index) => {
              const isDone = index < stepIndex;
              return (
                <li key={name}>
                  <button
                    type="button"
                    disabled={!isDone || isSubmitting}
                    aria-current={name === step ? "step" : undefined}
                    onClick={() => goTo(name)}
                    className={cn(
                      "flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      name === step
                        ? "font-semibold"
                        : isDone
                          ? "text-stone-700 hover:text-primary"
                          : "text-stone-400",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                        index <= stepIndex
                          ? "bg-primary text-white"
                          : "bg-stone-200 text-stone-500",
                      )}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
                    </span>
                    {t(`admin.createOrderModal.steps.${name}`)}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div
          ref={stepPanel}
          tabIndex={-1}
          className="p-4 outline-none md:min-h-0 md:flex-1 md:overflow-y-auto md:p-6"
        >
          {step === "cakes" && (
            <>
              <div className="mb-5 space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t("admin.createOrderModal.search")}
                    aria-label={t("admin.createOrderModal.search")}
                    className="h-11 bg-white pl-9"
                  />
                </div>
                <div className="flex flex-wrap gap-x-8 gap-y-3">
                  <Chips
                    label={t("admin.createOrderModal.category")}
                    value={category}
                    onChange={setCategory}
                    options={[
                      {
                        id: ALL_CATEGORIES,
                        label: t("admin.createOrderModal.allCategories"),
                      },
                      ...categories,
                    ]}
                  />
                  {dates.length > 0 && (
                    <Chips
                      label={t("admin.createOrderModal.date")}
                      value={date}
                      onChange={setSelectedDate}
                      options={[
                        {
                          id: TODAY,
                          label: t("admin.createOrderModal.today"),
                        },
                        ...dates.map((item) => ({
                          id: item.id,
                          label: formatDate(item.date),
                        })),
                      ]}
                    />
                  )}
                </div>
              </div>
              {isLoading ? (
                <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-stone-400" />
              ) : hasLoadError ? (
                <div className="flex items-center justify-between gap-3 text-sm text-red-600">
                  {t("admin.createOrderModal.loadError")}
                  <Button variant="outline" size="sm" onClick={loadProducts}>
                    {t("admin.createOrderModal.retry")}
                  </Button>
                </div>
              ) : (
                <>
                  {!hasStock && (
                    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-amber-100 p-4 text-sm text-amber-950">
                      <p className="min-w-48 flex-1 font-medium">
                        {t("admin.createOrderModal.noProducts")}
                      </p>
                      {nextDate && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setSelectedDate(nextDate.id)}
                        >
                          {t("admin.createOrderModal.useDate").replace(
                            "{date}",
                            formatDate(nextDate.date),
                          )}
                        </Button>
                      )}
                      {date === TODAY && (
                        <Button asChild variant="outline" size="sm">
                          <Link href="/admin/store-inventories">
                            {t("admin.createOrderModal.openSale")}
                          </Link>
                        </Button>
                      )}
                    </div>
                  )}
                  {hasStock && visible.length === 0 && (
                    <p className="py-16 text-center text-sm text-stone-500">
                      {t("admin.createOrderModal.noMatch")}
                    </p>
                  )}
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {visible.map((product) => {
                      const remaining = remainingFor(product, date);
                      const quantity = Math.min(
                        quantities[product.id] ?? 0,
                        remaining,
                      );
                      return (
                        <li key={product.id} className="flex">
                          <CakeTile
                            product={product}
                            remaining={remaining}
                            quantity={quantity}
                            disabled={isSubmitting}
                            onAdd={() => setQuantity(product.id, quantity + 1)}
                          />
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </>
          )}

          {/* Kept mounted, so the address selects survive going back. */}
          <div
            className={cn(
              "mx-auto max-w-xl space-y-5",
              step !== "info" && "hidden",
            )}
          >
            <Choice
              label={t("admin.createOrderModal.fulfillment")}
              value={mode}
              onChange={changeMode}
              disabled={isSubmitting}
              options={[
                ...(date === TODAY
                  ? [
                      {
                        value: "now" as const,
                        label: t("admin.createOrderModal.takeNow"),
                      },
                    ]
                  : []),
                { value: "pickup", label: t("admin.createOrderModal.pickup") },
                {
                  value: "delivery",
                  label: t("admin.createOrderModal.delivery"),
                },
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <InputFormField
                label={t("admin.createOrderModal.name")}
                type="text"
                placeholder={
                  mode === "now"
                    ? t("admin.createOrderModal.walkIn")
                    : undefined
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
              type="text"
              disabled={isSubmitting}
              {...register("note")}
            />
          </div>

          {step === "payment" && (
            <div className="mx-auto max-w-xl space-y-6">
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
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-lg bg-white p-5 text-sm ring-1 ring-stone-200">
                {summary.map(([label, value]) => (
                  <Fragment key={label}>
                    <dt className="text-stone-500">{label}</dt>
                    <dd className="min-w-0 break-words text-right font-medium">
                      {value}
                    </dd>
                  </Fragment>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      <div className="contents bg-white md:flex md:min-h-0 md:w-[320px] md:flex-col md:shrink-0 md:border-l md:border-stone-200 lg:w-[360px]">
        <div className="shrink-0 grow space-y-4 p-4 md:min-h-0 md:shrink md:flex-1 md:overflow-y-auto md:p-6">
          <h3 className="pr-8 font-semibold">
            {t("admin.createOrderModal.cart")}
          </h3>
          {lines.length === 0 ? (
            <p className="rounded-lg border border-dashed border-stone-300 px-4 py-6 text-center text-sm text-stone-500">
              {t("admin.createOrderModal.empty")}
            </p>
          ) : (
            <ul className="divide-y divide-dashed divide-stone-300 border-y border-dashed border-stone-300">
              {lines.map(({ product, quantity }) => (
                <li key={product.id} className="py-3 text-sm">
                  <div className="flex justify-between gap-3 font-medium">
                    <span className="min-w-0">{product.name}</span>
                    <span className="shrink-0 tabular-nums">
                      {formatPrice((product.price ?? 0) * quantity)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-stone-500">
                      {formatPrice(product.price ?? 0)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        disabled={isSubmitting}
                        aria-label={t(
                          "admin.createOrderModal.decrease",
                        ).replace("{name}", product.name)}
                        onClick={() => setQuantity(product.id, quantity - 1)}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-8 text-center text-base font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        disabled={
                          isSubmitting ||
                          quantity >= remainingFor(product, date)
                        }
                        aria-label={t(
                          "admin.createOrderModal.increase",
                        ).replace("{name}", product.name)}
                        onClick={() => setQuantity(product.id, quantity + 1)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="sticky bottom-0 shrink-0 space-y-3 border-t border-stone-200 bg-white p-4 md:px-6">
          <p className="flex items-baseline justify-between">
            <span className="font-medium">
              {t("admin.createOrderModal.total")}
            </span>
            <span className="text-2xl font-bold tabular-nums">
              {formatPrice(total)}
            </span>
          </p>
          <div className="flex gap-2">
            {step !== "cakes" && (
              <Button
                type="button"
                variant="outline"
                className="h-12"
                disabled={isSubmitting}
                onClick={() => goTo(STEPS[stepIndex - 1])}
              >
                {t("admin.createOrderModal.back")}
              </Button>
            )}
            <Button
              type="button"
              className="h-12 flex-1 text-base"
              disabled={isSubmitting || isLoading || lines.length === 0}
              onClick={(event) => {
                // A double click must not run through to the next step's action.
                if (event.detail <= 1) next();
              }}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t(
                step === "payment"
                  ? "admin.createOrderModal.submit"
                  : "admin.createOrderModal.next",
              )}
            </Button>
          </div>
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
