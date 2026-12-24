import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { code, error, error_code: errorCode, notice } = await searchParams;

  // Supabase's default confirmation email comes back here with a code.
  if (typeof code === "string" && code) {
    redirect(`/auth/callback?code=${encodeURIComponent(code)}`);
  }

  // Only these fixed texts can be shown, never text from the address.
  // "confirmation" comes from /auth/confirm, and "otp_expired" from Supabase.
  const linkFailed = error === "confirmation" || errorCode === "otp_expired";

  return (
    <LoginForm
      initialError={
        linkFailed
          ? "This confirmation link is invalid or has expired. If you already confirmed your email, sign in."
          : undefined
      }
      // It does not claim success: anyone can open this address.
      notice={
        notice === "confirmed"
          ? "If you just confirmed your email, your account is ready. Sign in to continue."
          : undefined
      }
    />
  );
}
