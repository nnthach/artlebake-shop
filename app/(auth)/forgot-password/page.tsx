"use client";

import LanguageToggle from "@/components/custom/LanguageToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/context/I18nContext";
import {
  createForgotPasswordSchema,
  ForgotPasswordFormData,
} from "@/lib/validations/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [sent, setSent] = useState(false);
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
        setSent(true);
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
              sent
                ? "authPage.forgotPasswordPage.sent"
                : "authPage.forgotPasswordPage.subtitle",
            )}
          </p>
        </div>

        {!sent && (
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
                  className="border-white/15 bg-white/5 pl-10 text-white placeholder:text-white/35 hover:border-primary/40 focus-visible:border-primary focus-visible:ring-0 focus-visible:ring-offset-0"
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
