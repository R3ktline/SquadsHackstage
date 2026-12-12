import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getMe } from "@/lib/crews";
import { catalogGenre } from "@/lib/matching";
import { supabaseAdmin } from "@/lib/supabase/server";

// Spotify sends the fan back here. We read their top artists once. Those in the artists table (this year's lineup and
// past Beach, Please! / NIBIRU artists) become picks with source "spotify"; the rest are kept as wider taste in
// user_spotify_artists, replacing the last import. The Spotify token is not stored.
// Development Mode apps get no genres from Spotify (Feb 2026 API change), so genres come from our own catalog; when
// Spotify does send genres, artists outside the catalog keep one, in the catalog's words (catalogGenre).
export async function GET(request: NextRequest) {
  // redirect() keeps the host the fan opened (request.url can say localhost), so the session cookie still applies.
  const back = async (result: string | number): Promise<never> => {
    (await cookies()).delete({ name: "spotify_state", path: "/api/spotify" });
    redirect(`/crews/artists?spotify=${result}`);
  };
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  if (!code || !state || state !== request.cookies.get("spotify_state")?.value) return await back("error");
  const me = await getMe();
  if (!me) redirect("/crews");

  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REDIRECT_URI } = process.env;
  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}` },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: SPOTIFY_REDIRECT_URI! }),
  });
  if (!tokenRes.ok) return await back("error");
  const { access_token } = await tokenRes.json();
  const topRes = await fetch("https://api.spotify.com/v1/me/top/artists?limit=50&time_range=medium_term", { headers: { Authorization: `Bearer ${access_token}` } });
  if (!topRes.ok) return await back("error");
  const top: { id: string; name: string; genres?: string[] }[] = (await topRes.json()).items ?? [];

  const db = supabaseAdmin();
  const { data: catalog } = await db.from("artists").select("id, name, spotify_id");
  const known = (t: { id: string; name: string }) =>
    (catalog ?? []).find(a => a.spotify_id === t.id || a.name.toLowerCase() === t.name.toLowerCase());
  const matched = [...new Set(top.map(known).filter(a => a !== undefined))];
  const others = top.filter(t => !known(t));
  if (matched.length) {
    const { error } = await db.from("user_artists").upsert(matched.map(a => ({ user_id: me.id, artist_id: a.id, source: "spotify" })), { onConflict: "user_id,artist_id", ignoreDuplicates: true });
    if (error) return await back("error");
  }
  const { error } = await db.from("user_spotify_artists").delete().eq("user_id", me.id);
  if (error) return await back("error");
  if (others.length && (await db.from("user_spotify_artists").insert(others.map(t => ({ user_id: me.id, spotify_id: t.id, name: t.name, genre: catalogGenre(t.genres) })))).error) return await back("error");
  return await back(top.length ? matched.length : "empty");
}
