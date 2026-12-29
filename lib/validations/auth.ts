import { z } from "zod";

export const createSignInSchema = (t: (path: string) => string) =>
  z.object({
    email: z
      .string()
      .min(1, t("authPage.signinPage.errors.emailRequired"))
      .email(t("authPage.signinPage.errors.emailInvalid")),
    password: z
      .string()
      .min(6, t("authPage.signinPage.errors.passwordRequired")),
  });

export type SignInFormData = z.infer<ReturnType<typeof createSignInSchema>>;

export const createForgotPasswordSchema = (t: (path: string) => string) =>
  createSignInSchema(t).pick({ email: true });

export type ForgotPasswordFormData = z.infer<
  ReturnType<typeof createForgotPasswordSchema>
>;

export const adminResetPasswordSchema = (t: (path: string) => string) =>
  z
    .object({
      currentPassword: z
        .string()
        .min(6, t("authPage.signinPage.errors.passwordRequired"))
        .max(128, t("authPage.changePasswordPage.errors.passwordTooLong")),

      newPassword: z
        .string()
        .min(8, t("authPage.changePasswordPage.errors.passwordTooShort"))
        .max(128, t("authPage.changePasswordPage.errors.passwordTooLong")),

      confirmPassword: z
        .string()
        .min(8, t("authPage.changePasswordPage.errors.passwordTooShort"))
        .max(128, t("authPage.changePasswordPage.errors.passwordTooLong")),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    });

export type AdminResetPasswordFormData = z.infer<
  ReturnType<typeof adminResetPasswordSchema>
>;
