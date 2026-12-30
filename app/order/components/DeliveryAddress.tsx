"use client";

import { useEffect } from "react";
import { FieldErrors, UseFormRegister, UseFormSetValue } from "react-hook-form";

import InputFormField from "@/components/custom/InputFormField";
import { useI18n } from "@/context/I18nContext";
import { DELIVERY_CITY, useDeliveryWards } from "@/hooks/useDeliveryWards";
import { ShippingFormData } from "@/lib/validations/order";

const fieldClassName =
  "flex w-full rounded-md border border-charcoal/10 focus:border-primary outline-none bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground";

interface DeliveryAddressProps {
  register: UseFormRegister<ShippingFormData>;
  setValue: UseFormSetValue<ShippingFormData>;
  errors: FieldErrors<ShippingFormData>;
  isSubmitting: boolean;
}

export default function DeliveryAddress({
  register,
  setValue,
  errors,
  isSubmitting,
}: DeliveryAddressProps) {
  const { t } = useI18n();
  const { wards, hasError, loadWards } = useDeliveryWards();
  const isLoading = wards.length === 0 && !hasError;

  // The only city the store delivers to, so there is nothing to choose.
  useEffect(() => {
    setValue("city", DELIVERY_CITY);
  }, [setValue]);

  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-primary">
        {t("orderPage.deliveryAddress.title")}
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <InputFormField
          label={t("orderPage.info.city")}
          type="text"
          name="city"
          value={DELIVERY_CITY}
          disabled
          className={`${fieldClassName} disabled:bg-stone-100 disabled:text-stone-600`}
        />

        <div>
          <InputFormField
            label={t("orderPage.info.ward")}
            type="select"
            selectData={[
              {
                value: "",
                label: t(
                  `orderPage.info.${isLoading ? "loading" : "wardPlaceholder"}`,
                ),
              },
              ...wards.map((ward) => ({ value: ward, label: ward })),
            ]}
            required
            disabled={isSubmitting || wards.length === 0}
            error={errors.ward?.message}
            className={fieldClassName}
            {...register("ward")}
          />
          {hasError && (
            <p role="alert" className="mt-1.5 text-sm text-red-600">
              {t("orderPage.info.wardLoadError")}{" "}
              <button
                type="button"
                onClick={loadWards}
                className="font-semibold underline"
              >
                {t("orderPage.info.retry")}
              </button>
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <InputFormField
            label={t("orderPage.info.address")}
            type="text"
            placeholder={t("orderPage.info.addressPlaceholder")}
            required
            disabled={isSubmitting}
            error={errors.address?.message}
            className={fieldClassName}
            {...register("address")}
          />
        </div>
      </div>
    </section>
  );
}
