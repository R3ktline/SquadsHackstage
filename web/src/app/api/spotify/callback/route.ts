import { NextResponse, type NextRequest } from "next/server";
import { getMe } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";

// Spotify sends the fan back here. We read their top artists once, keep only the ones in the lineup,
// and store them as picks with source "spotify". The Spotify token is not stored.
export async function GET(request: NextRequest) {
  const back = (result: string | number) => {
    const res = NextResponse.redirect(new URL(`/crews/artists?spotify=${result}`, request.url));
    res.cookies.delete({ name: "spotify_state", path: "/api/spotify" });
    return res;
  };
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  if (!code || !state || state !== request.cookies.get("spotify_state")?.value) return back("error");
  const me = await getMe();
  if (!me) return NextResponse.redirect(new URL("/crews", request.url));

  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REDIRECT_URI } = process.env;
  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}` },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: SPOTIFY_REDIRECT_URI! }),
  });
  if (!tokenRes.ok) return back("error");
  const { access_token } = await tokenRes.json();
  const topRes = await fetch("https://api.spotify.com/v1/me/top/artists?limit=50&time_range=medium_term", { headers: { Authorization: `Bearer ${access_token}` } });
  if (!topRes.ok) return back("error");
  const top: { id: string; name: string }[] = (await topRes.json()).items ?? [];

  const db = supabaseAdmin();
  const { data: lineup } = await db.from("artists").select("id, name, spotify_id");
  const ids = new Set(top.map(a => a.id)), names = new Set(top.map(a => a.name.toLowerCase()));
  const matched = (lineup ?? []).filter(a => (a.spotify_id && ids.has(a.spotify_id)) || names.has(a.name.toLowerCase()));
  if (matched.length) {
    await db.from("user_artists").upsert(matched.map(a => ({ user_id: me.id, artist_id: a.id, source: "spotify" })), { onConflict: "user_id,artist_id", ignoreDuplicates: true });
  }
  return back(matched.length);
}
