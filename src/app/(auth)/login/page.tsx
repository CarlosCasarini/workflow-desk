import type { Metadata } from "next";

import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  // Set by /auth/confirm. Only this fixed text can be shown.
  const notice =
    (await searchParams).error === "confirmation"
      ? "This confirmation link is invalid or has expired. If you already confirmed your email, sign in."
      : undefined;

  return <LoginForm notice={notice} />;
}
