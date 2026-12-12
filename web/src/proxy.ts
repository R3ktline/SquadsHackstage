import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { isAdmin } from "@/lib/admin-auth";

export async function proxy(request: NextRequest) {
  // Organizer screens (the reset action checks the password again, since actions can be called from any path).
  if (request.nextUrl.pathname.startsWith("/admin")) {
    if (isAdmin(request.headers.get("authorization"))) return NextResponse.next();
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
