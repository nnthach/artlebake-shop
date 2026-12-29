"use client";

import LanguageToggle from "@/components/custom/LanguageToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/context/I18nContext";
import { createSignInSchema, SignInFormData } from "@/lib/validations/auth";
import { markAuthSessionChanged } from "@/lib/fastapi/auth-fetch";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";

export default function SignInPage() {
  const { t, locale } = useI18n();
  const { setUser } = useAuth();
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);

  const signInSchema = useMemo(() => createSignInSchema(t), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const onSubmit = async (data: SignInFormData) => {
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();

      if (res.status === 429) {
        toast.error(
          locale == "vi"
            ? "Bạn thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 1 phút."
            : "Too many attempts. Please try again in a minute.",
        );
        return;
      }

      if (!res.ok || !result.success || !result.data?.user) {
        throw new Error(result.error || "Sign-in failed.");
      }

      setUser(result.data.user);
      markAuthSessionChanged(true);

      toast.success(
        locale == "vi" ? "Đăng nhập thành công!" : "Sign in successful!",
      );

      if (result.data.user.must_change_password) {
        router.replace("/change-password");
      } else if (result.data.user.role === "admin") {
        router.replace("/admin/dashboard");
      } else if (result.data.user.role === "staff") {
        router.replace("/staff/dashboard");
      } else {
        router.replace("/");
      }
    } catch (error) {
      console.error("Sign in error:", error);
      toast.error(locale == "vi" ? "Đăng nhập thất bại!" : "Sign in failed!");
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-10">
      <Image
        src="/images/banner3.webp"
        alt="Freshly baked pastries"
        fill
        priority
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal-900/80 via-charcoal-900/60 to-charcoal-900/85" />

      <div className="absolute right-6 top-6 z-20">
        <LanguageToggle />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-charcoal-900/40 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2">
          <Image
            src="/images/logo.jpg"
            alt="Artle Bakeshop"
            width={36}
            height={36}
            className="h-9 w-9 rounded-full object-cover"
          />
          <span className="font-script text-xl font-bold text-white">
            Artle Bakeshop
          </span>
        </Link>

        <div className="mb-6 text-center">
          <p className="font-script text-3xl text-primary">
            {t("authPage.signinPage.badge")}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">
            {t("authPage.signinPage.title")}
          </h1>
          <p className="mt-2 text-sm text-white/60">
            {t("authPage.signinPage.subtitle")}
          </p>
        </div>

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

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-white/80"
            >
              {t("authPage.signinPage.passwordLabel")}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder={t("authPage.signinPage.passwordPlaceholder")}
                disabled={isSubmitting}
                className="border-white/15 bg-white/5 pl-10 pr-10 text-white placeholder:text-white/35 hover:border-primary/40 focus-visible:border-primary focus-visible:ring-0 focus-visible:ring-offset-0"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-white/70"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1.5 text-xs text-coral-600">
                {errors.password.message}
              </p>
            )}
            <Link
              href="/forgot-password"
              className="mt-2 block text-right text-sm text-white/70 underline-offset-4 hover:text-white hover:underline"
            >
              {t("authPage.signinPage.forgotPassword")}
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              type="submit"
              variant="default"
              disabled={isSubmitting}
              className="w-full font-semibold col-span-2"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                t("authPage.signinPage.submit")
              )}
            </Button>
          </div>
        </form>
      </div>
    </main>
  );
}
