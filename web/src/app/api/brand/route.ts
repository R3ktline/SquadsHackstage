import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { BRANDS, isBrand } from "@/lib/brand";
import { removeLiveFan } from "@/lib/crews";

// The start screen's two doors: remembers the app (not httpOnly: the NIBIRU app mock sets the same cookie in JS)
// and opens it. NIBIRU starts in its host app, Squads straight in /crews.
export async function GET(request: NextRequest) {
  const b = request.nextUrl.searchParams.get("b");
  if (!isBrand(b)) redirect("/");
  const jar = await cookies();
  // Switching apps: the fan signed in to the other one leaves (shortcut: demo only, one fan per browser; with real
  // accounts the same person would keep one profile per app instead).
  if ((jar.get("brand")?.value ?? "nibiru") !== b) await removeLiveFan();
  jar.set("brand", b, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  redirect(BRANDS[b].hosted ? BRANDS[b].home : "/crews");
}
