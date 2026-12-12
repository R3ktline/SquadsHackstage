import { requireStep } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Screen } from "../ui";
import ArtistPicker from "./ArtistPicker";

const SPOTIFY_NOTES: Record<string, string> = {
  error: "Importul din Spotify nu a mers. Poți alege artiștii manual.",
  "0": "Nu am găsit în lineup artiștii tăi preferați de pe Spotify. Alege-i manual.",
};

export default async function ArtistsPage({ searchParams }: PageProps<"/crews/artists">) {
  const me = await requireStep("artists");
  const { spotify } = await searchParams;
  const { data: artists } = await supabaseAdmin().from("artists").select("id, name, genre, image_url").order("genre").order("name");
  const note = typeof spotify === "string" ? SPOTIFY_NOTES[spotify] ?? `Am adăugat ${spotify} artiști din Spotify. Verifică și continuă.` : null;
  return (
    <Screen step={4} title="Ce asculți?" back="/crews/profile" subtitle="Alege cel puțin 3 artiști. Cu cât alegi mai mulți, cu atât crew-ul se potrivește mai bine.">
      {process.env.SPOTIFY_CLIENT_ID && (
        <a href="/api/spotify/login" className="btn-outline mb-3">Importă din Spotify</a>
      )}
      {note && <p className="msg-info mb-3 animate-rise">{note}</p>}
      <ArtistPicker artists={artists ?? []} picked={me.picks.map(p => p.artist_id)} />
    </Screen>
  );
}
