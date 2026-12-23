import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Routes that anyone can open without being signed in.
const PUBLIC_PATHS = ["/", "/login", "/signup", "/auth"];
// Public pages that make no sense for someone who is already signed in.
const SIGNED_OUT_ONLY_PATHS = ["/", "/login", "/signup"];

/**
 * Runs before every matched request (see src/proxy.ts):
 * 1. Refreshes the Supabase session cookie when it is about to expire.
 * 2. Sends signed-out visitors to /login, and signed-in users away from
 *    the home, sign-in and sign-up pages.
 *
 * Pages and Server Actions still check the user themselves: the proxy is a convenience
 * layer, not the only security barrier (RLS in the database is the final one).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Do not run code between createServerClient and getClaims():
  // getClaims() is what refreshes the session.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims);

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || (p !== "/" && path.startsWith(`${p}/`)));

  if (!isSignedIn && !isPublic) {
    return redirectKeepingCookies(request, response, "/login");
  }
  if (isSignedIn && SIGNED_OUT_ONLY_PATHS.includes(path)) {
    return redirectKeepingCookies(request, response, "/dashboard");
  }

  return response;
}

// A redirect must carry over any refreshed session cookies, or the user gets signed out.
function redirectKeepingCookies(request: NextRequest, from: NextResponse, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
