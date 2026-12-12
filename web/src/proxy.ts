import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  // Organizer screens: HTTP basic auth with ADMIN_PASSWORD (any user name).
  // shortcut: one shared password, swap for real organizer accounts after the hackathon.
  if (request.nextUrl.pathname.startsWith("/admin")) {
    const expected = process.env.ADMIN_PASSWORD;
    const encoded = request.headers.get("authorization")?.match(/^Basic (.+)$/)?.[1];
    const given = encoded ? atob(encoded).split(":").slice(1).join(":") : "";
    if (expected && given === expected) return NextResponse.next();
    return new NextResponse("Autentificare necesară", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="NIBIRU organizatori"' } });
  }

  // Fans: refresh the Supabase session once per navigation so server code sees a valid token.
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = { matcher: ["/crews/:path*", "/admin/:path*", "/api/:path*"] };
