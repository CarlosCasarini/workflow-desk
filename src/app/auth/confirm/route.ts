import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/** The link in the confirmation email (supabase/templates/confirmation.html) opens this. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");

  // Only sign-up confirmation is supported, so any other type is refused.
  if (tokenHash && searchParams.get("type") === "email") {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: "email", token_hash: tokenHash });
    if (!error) redirect("/dashboard");
  }

  redirect("/login?error=confirmation");
}
