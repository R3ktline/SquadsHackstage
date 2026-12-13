import { redirect } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { ensureGuest } from "@/lib/crews";

// Starts Spotify sign-in to read the fan's top artists (scope user-top-read only).
// show_dialog: always show Spotify's consent screen, even after a first approval, so the fan sees (and can switch) the account.
// redirect() keeps the host the fan opened (request.url can say localhost), so the session cookie still applies.
export async function GET(request: NextRequest) {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_REDIRECT_URI } = process.env;
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_REDIRECT_URI) redirect("/crews/artists");
  // The state cookie must live on the host Spotify returns to (e.g. localhost vs 127.0.0.1), or the first try always fails.
  const back = new URL(SPOTIFY_REDIRECT_URI);
  if (request.headers.get("host") !== back.host) redirect(new URL("/api/spotify/login", back.origin).toString());
  // No ticket needed: the import lands on the local account (ensureGuest) if there's no other.
  if (!(await ensureGuest())) redirect("/crews/artists?spotify=error");
  const state = crypto.randomUUID();
  const url = new URL("https://accounts.spotify.com/authorize");
  url.search = new URLSearchParams({ response_type: "code", client_id: SPOTIFY_CLIENT_ID, scope: "user-top-read", redirect_uri: SPOTIFY_REDIRECT_URI, state, show_dialog: "true" }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set("spotify_state", state, { httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", maxAge: 600, path: "/api/spotify" });
  return res;
}
