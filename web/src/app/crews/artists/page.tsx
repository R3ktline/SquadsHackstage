import { getLineupIds, requireStep } from "@/lib/crews";
import { ticketedArtists } from "@/lib/nibiru";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Screen } from "../ui";
import ArtistPicker from "./ArtistPicker";

const SPOTIFY_NOTES: Record<string, string> = {
  error: "Importul din Spotify n-a mers. Alege manual.",
  empty: "Contul tău Spotify nu are încă un top. Alege manual.",
  "0": "Niciun artist din topul tău Spotify nu e în listă. Alege manual.",
};

export default async function ArtistsPage({ searchParams }: PageProps<"/crews/artists">) {
  const me = await requireStep("artists");
  const { spotify } = await searchParams;
  const db = supabaseAdmin();
  const [{ data: artists }, lineup] = await Promise.all([
    db.from("artists").select("id, name, genre, image_url, event").order("name"),
    getLineupIds(),
  ]);
  // Suggestions: lineup artists you haven't picked, in the genres of the artists Spotify brought in.
  const picked = new Set(me.picks.map(p => p.artist_id));
  const spotifyGenres = new Set((artists ?? []).filter(a => me.picks.some(p => p.artist_id === a.id && p.source === "spotify")).map(a => a.genre));
  const suggested = (artists ?? []).filter(a => lineup.has(a.id) && !picked.has(a.id) && spotifyGenres.has(a.genre)).map(a => a.id);
  // Artists you already have a ticket for at other NIBIRU events: marked, and pre-selected until you save picks.
  const byName = ticketedArtists(me.email);
  const tickets = Object.fromEntries((artists ?? []).filter(a => byName.has(a.name)).map(a => [a.id, byName.get(a.name)!]));
  const preselect = !me.picks.length && Object.keys(tickets).length > 0;
  const note = typeof spotify === "string" ? SPOTIFY_NOTES[spotify] ?? `Am bifat ${spotify} artiști din Spotify.` : null;
  return (
    <Screen step={me.onboarded ? undefined : 4} title="Ce asculți?" back="/crews/profile">
      {/* target=_top: on desktop the page runs in the phone iframe, where the return from Spotify (cross-site) gets no Lax cookies, so no session. */}
      {/* After an import: one line with the result and a small re-import link, instead of the big button. */}
      {note ? (
        <p className="msg-info mb-3 flex items-center justify-between gap-3 animate-rise">
          {note}<a href="/api/spotify/login" target="_top" className="shrink-0 font-bold text-white underline">Din nou</a>
        </p>
      ) : process.env.SPOTIFY_CLIENT_ID ? (
        <a href="/api/spotify/login" target="_top" className="btn-outline mb-3">Importă din Spotify</a>
      ) : (
        <button type="button" disabled title="Spotify nu e configurat pe acest server" className="btn-outline mb-3 cursor-not-allowed opacity-50">Importă din Spotify (indisponibil)</button>
      )}
      {preselect && <p className="msg-info mb-3 animate-rise">Am bifat artiștii la care ai deja bilet.</p>}
      <ArtistPicker artists={artists ?? []} lineup={[...lineup]} suggested={suggested} tickets={tickets} picked={preselect ? Object.keys(tickets) : me.picks.map(p => p.artist_id)} />
    </Screen>
  );
}
