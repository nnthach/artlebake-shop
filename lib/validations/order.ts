import { z } from "zod";

export const createShippingSchema = (
  t: (path: string) => string,
  fulfillmentMethod: "delivery" | "pickup",
  // Orders created at the store need no email, and a walk-in may leave no contact.
  { contact = "full" }: { contact?: "full" | "phone" | "none" } = {},
) =>
  z
    .object({
      name:
        contact === "none"
          ? z.string()
          : z.string().trim().min(1, t("orderPage.errors.fullNameRequired")),

      phone: z
        .string()
        .trim()
        .min(contact === "none" ? 0 : 1, t("orderPage.errors.phoneRequired"))
        .regex(
          contact === "none" ? /^((0|\+84)\d{9,10})?$/ : /^(0|\+84)\d{9,10}$/,
          t("orderPage.errors.phoneInvalid"),
        ),

      email:
        contact === "full"
          ? z
              .string()
              .min(1, t("orderPage.errors.emailRequired"))
              .email(t("orderPage.errors.emailInvalid"))
          : z.string(),

      city: z.string().optional(),
      district: z.string().optional(),
      ward: z.string().optional(),
      address: z.string().optional(),

      note: z.string().optional(),

      paymentMethod: z.enum(["visa", "qr", ""]),
    })
    .superRefine((data, ctx) => {
      // Chỉ validate địa chỉ khi giao hàng
      if (fulfillmentMethod === "delivery") {
        if (!data.city) {
          ctx.addIssue({
            code: "custom",
            path: ["city"],
            message: t("orderPage.errors.cityRequired"),
          });
        }

        if (!data.district) {
          ctx.addIssue({
            code: "custom",
            path: ["district"],
            message: t("orderPage.errors.districtRequired"),
          });
        }

        if (!data.ward) {
          ctx.addIssue({
            code: "custom",
            path: ["ward"],
            message: t("orderPage.errors.wardRequired"),
          });
        }

        if (!data.address) {
          ctx.addIssue({
            code: "custom",
            path: ["address"],
            message: t("orderPage.errors.addressRequired"),
          });
        }
      }
    });

export type ShippingFormData = z.infer<ReturnType<typeof createShippingSchema>>;
