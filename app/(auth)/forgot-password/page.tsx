"use client";

import LanguageToggle from "@/components/custom/LanguageToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/context/I18nContext";
import { markAuthSessionChanged } from "@/lib/fastapi/auth-fetch";
import {
  AdminResetPasswordFormData,
  adminResetPasswordSchema,
  createForgotPasswordSchema,
  ForgotPasswordFormData,
} from "@/lib/validations/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";

const FIELD_CLASS =
  "border-white/15 bg-white/5 text-white placeholder:text-white/35 hover:border-primary/40 focus-visible:border-primary focus-visible:ring-0 focus-visible:ring-offset-0";

function NewPasswordForm({ email }: { email: string }) {
  const { t } = useI18n();
  const { setUser } = useAuth();
  const router = useRouter();
  const schema = useMemo(() => adminResetPasswordSchema(t), [t]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminResetPasswordFormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: AdminResetPasswordFormData) => {
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          temporaryPassword: data.currentPassword.trim(),
          newPassword: data.newPassword,
        }),
      });

      if (!res.ok) {
        const key =
          {
            400: "forgotPasswordPage.errors.samePassword",
            401: "forgotPasswordPage.errors.wrongTemporary",
            429: "forgotPasswordPage.errors.tooMany",
          }[res.status] ?? "signinPage.errors.generic";
        toast.error(t(`authPage.${key}`));
        return;
      }

      const { data: result } = await res.json();
      if (!result.user) {
        toast.success(t("authPage.forgotPasswordPage.changedSignIn"));
        router.replace("/signin");
        return;
      }
      setUser(result.user);
      markAuthSessionChanged(true);
      toast.success(t("authPage.forgotPasswordPage.changed"));
      router.replace(
        result.user.role === "customer"
          ? "/"
          : `/${result.user.role}/dashboard`,
      );
    } catch {
      toast.error(t("authPage.signinPage.errors.generic"));
    }
  };

  const fields = [
    ["currentPassword", "temporaryLabel", "text", "off"],
    ["newPassword", "newLabel", "password", "new-password"],
    ["confirmPassword", "confirmLabel", "password", "new-password"],
  ] as const;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {fields.map(([name, label, type, autoComplete]) => (
        <div key={name}>
          <label
            htmlFor={name}
            className="mb-1.5 block text-sm font-medium text-white/80"
          >
            {t(`authPage.forgotPasswordPage.${label}`)}
          </label>
          <Input
            id={name}
            type={type}
            autoComplete={autoComplete}
            disabled={isSubmitting}
            className={FIELD_CLASS}
            {...register(name)}
          />
          {errors[name] && (
            <p className="mt-1.5 text-xs text-coral-600">
              {errors[name]?.message}
            </p>
          )}
        </div>
      ))}
      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full font-semibold"
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          t("authPage.forgotPasswordPage.save")
        )}
      </Button>
    </form>
  );
}

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const schema = useMemo(() => createForgotPasswordSchema(t), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        setSentTo(data.email);
      } else {
        toast.error(
          t(
            res.status === 429
              ? "authPage.forgotPasswordPage.errors.tooMany"
              : "authPage.signinPage.errors.generic",
          ),
        );
      }
    } catch {
      toast.error(t("authPage.signinPage.errors.generic"));
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-10">
      <Image
        src="/images/banner3.webp"
        alt=""
        fill
        priority
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal-900/80 via-charcoal-900/60 to-charcoal-900/85" />

      <div className="absolute right-6 top-6 z-20">
        <LanguageToggle />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-charcoal-900/40 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-white">
            {t("authPage.forgotPasswordPage.title")}
          </h1>
          <p className="mt-2 text-sm text-white/60" role="status">
            {t(
              sentTo
                ? "authPage.forgotPasswordPage.sent"
                : "authPage.forgotPasswordPage.subtitle",
            )}
          </p>
        </div>

        {sentTo ? (
          <NewPasswordForm email={sentTo} />
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-white/80"
              >
                {t("authPage.signinPage.emailLabel")}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t("authPage.signinPage.emailPlaceholder")}
                  disabled={isSubmitting}
                  className={`${FIELD_CLASS} pl-10`}
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-coral-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full font-semibold"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                t("authPage.forgotPasswordPage.submit")
              )}
            </Button>
          </form>
        )}

        <Link
          href="/signin"
          className="mt-5 block text-center text-sm text-white/70 underline-offset-4 hover:text-white hover:underline"
        >
          {t("authPage.forgotPasswordPage.back")}
        </Link>
      </div>
    </main>
  );
}
