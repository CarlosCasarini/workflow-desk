import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/**
 * Finishes a confirmation made with Supabase's default email template. That link confirms the
 * email on Supabase and comes back to /login with a single-use code, which /login sends here.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    // Works only in the browser that signed up: it keeps the other half of the code in a cookie.
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect("/dashboard");
  }

  redirect("/login?notice=confirmed");
}
