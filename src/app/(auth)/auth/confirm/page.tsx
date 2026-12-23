import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ConfirmEmailForm } from "@/features/auth/components/confirm-email-form";

export const metadata: Metadata = { title: "Confirm your email" };

/**
 * The link in the confirmation email (supabase/templates/confirmation.html) opens this page.
 * Opening it changes nothing: some email services open every link to check it, which would use
 * up the single-use token. Only the button confirms.
 */
export default async function ConfirmEmailPage({ searchParams }: PageProps<"/auth/confirm">) {
  const { token_hash: tokenHash, type } = await searchParams;

  // Only sign-up confirmation is supported, so any other type is refused.
  if (typeof tokenHash !== "string" || !tokenHash || type !== "email") {
    redirect("/login?error=confirmation");
  }

  return <ConfirmEmailForm tokenHash={tokenHash} />;
}
