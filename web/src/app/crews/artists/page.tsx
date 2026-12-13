import Toast from "../Toast";
import { getLineupIds, getMe, getSets, requireStep } from "@/lib/crews";
import { getBrand } from "@/lib/brand";
import { ticketedArtists, ticketedEvents } from "@/lib/nibiru";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Screen } from "../shell";
import ArtistPicker from "./ArtistPicker";

// Spotify's logo glyph (Simple Icons), in Spotify green.
const SpotifyLogo = () => (
  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="#1DB954" aria-hidden="true">
    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
  </svg>
);

const SPOTIFY_NOTES: Record<string, string> = {
  error: "Importul din Spotify n-a mers. Alege manual.",
  empty: "Contul tău Spotify nu are încă un top. Alege manual.",
  "0": "Niciun artist din topul tău Spotify nu e în listă. Alege manual.",
};

export default async function ArtistsPage({ searchParams }: PageProps<"/crews/artists">) {
  // Open without a ticket too: then `me` is the local account (ensureGuest) or nobody yet, and `fan` is null.
  const me = (await getMe())?.verified ? await requireStep("artists") : await getMe();
  const fan = me?.verified ? me : null;
  const myPicks = me?.picks ?? [];
  const { spotify, din } = await searchParams;
  const db = supabaseAdmin();
  const [{ data: catalog }, lineup, mine, { data: allSets }, brand] = await Promise.all([
    db.from("artists").select("id, name, genre, image_url, event").order("name"),
    getLineupIds(),
    getSets(),
    db.from("sets").select("event"),
    getBrand(),
  ]);
  // NIBIRU also lists past festivals' artists (wider taste), minus those who only play the other app's events.
  // Squads lists its lineup only, grouped by each set's event ("Club Night"), not the artist's NIBIRU past.
  const eventOf = new Map(mine.map(s => [s.artist_id, s.event]));
  const elsewhere = new Set((allSets ?? []).map(s => s.event).filter(e => e && !mine.some(m => m.event === e)));
  const artists = (catalog ?? []).filter(a => brand.hosted ? !elsewhere.has(a.event) : lineup.has(a.id))
    .map(a => ({ ...a, event: eventOf.get(a.id) ?? a.event }));
  // Suggestions: lineup artists you haven't picked, in the genres of the artists Spotify brought in.
  const picked = new Set(myPicks.map(p => p.artist_id));
  const spotifyGenres = new Set((artists ?? []).filter(a => myPicks.some(p => p.artist_id === a.id && p.source === "spotify")).map(a => a.genre));
  const suggested = (artists ?? []).filter(a => lineup.has(a.id) && !picked.has(a.id) && spotifyGenres.has(a.genre)).map(a => a.id);
  // Artists you already have a ticket for at other NIBIRU events: marked, and pre-selected until you save picks.
  const events = ticketedEvents(fan?.email ?? null), favs = ticketedArtists(fan?.email ?? null);
  const tickets = Object.fromEntries((artists ?? []).filter(a => a.event && events.has(a.event)).map(a => [a.id, a.event!]));
  const fav = (artists ?? []).filter(a => favs.has(a.name)).map(a => a.id);
  const preselect = !myPicks.length && fav.length > 0;
  const note = typeof spotify === "string" ? SPOTIFY_NOTES[spotify] ?? `Am bifat ${spotify} artiști din Spotify.` : null;
  return (
    <Screen step={!fan || fan.onboarded ? undefined : 4} title="Ce asculți?" back={fan ? "/crews/profile" : "/crews/calendar"}>
      {/* target=_top: on desktop the page runs in the phone iframe, where the return from Spotify (cross-site) gets no Lax cookies, so no session. */}
      {note && <Toast><SpotifyLogo />{note}</Toast>}
      {/* Once Spotify brought artists in, the import button goes away. */}
      {spotifyGenres.size > 0 ? null : process.env.SPOTIFY_CLIENT_ID ? (
        <a href="/api/spotify/login" target="_top" className="btn-outline mb-3"><SpotifyLogo />Importă din Spotify</a>
      ) : (
        <button type="button" disabled title="Spotify nu e configurat pe acest server" className="btn-outline mb-3 cursor-not-allowed opacity-50"><SpotifyLogo />Importă din Spotify (indisponibil)</button>
      )}
      <ArtistPicker artists={artists ?? []} lineup={[...lineup]} suggested={suggested} tickets={tickets} headliners={fav} picked={preselect ? fav : myPicks.map(p => p.artist_id)}
        fromProfile={!!fan?.onboarded && din === "profil"} />
    </Screen>
  );
}
