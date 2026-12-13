import { notFound } from "next/navigation";
import { isMember, requireStep } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Screen } from "../../shell";
import Chat from "./Chat";
import ReportButton from "./ReportButton";

export default async function ChatPage({ params }: PageProps<"/crews/chat/[id]">) {
  const { id } = await params;
  const me = await requireStep("crew");
  if (!(await isMember(id, me.id))) notFound();
  const db = supabaseAdmin();
  const [{ data: crew }, { data: members }, { data: messages }] = await Promise.all([
    db.from("crews").select("set_id, sets(stage, artists(name, image_url))").eq("id", id).single(),
    db.from("crew_members").select("user_id, users(first_name)").eq("crew_id", id),
    db.from("messages").select("id, user_id, body, created_at").eq("crew_id", id).order("created_at").limit(200),
  ]);
  const set = crew!.sets as unknown as { stage: string; artists: { name: string; image_url: string | null } };
  // Ice breakers about the music: the set's artist, plus the other artist most of the squad listens to (2+ members).
  const { data: picks } = await db.from("user_artists").select("artists(name, image_url)").in("user_id", (members ?? []).map(m => m.user_id));
  const counts = new Map<string, { artist: { name: string; image_url: string | null }; n: number }>();
  for (const p of picks ?? []) {
    const a = p.artists as unknown as { name: string; image_url: string | null };
    if (a.name !== set.artists.name) counts.set(a.name, { artist: a, n: (counts.get(a.name)?.n ?? 0) + 1 });
  }
  const other = [...counts.values()].filter(c => c.n >= 2).sort((a, b) => b.n - a.n)[0]?.artist;
  const a = set.artists;
  const prompts = [
    { artist: a, text: `Care e melodia voastră preferată de la ${a.name}?` },
    { artist: a, text: `Care e albumul vostru preferat de la ${a.name}?` },
    { artist: a, text: `Ce piesă vreți să cânte ${a.name} la final?` },
    { artist: a, text: `Prima piesă pe care ați ascultat-o de la ${a.name}?` },
    { artist: a, text: `Care e cel mai bun feat cu ${a.name}?` },
    { artist: a, text: `Ați mai văzut ${a.name} live?` },
    { artist: a, text: `Care e cea mai subestimată piesă de la ${a.name}?` },
    { artist: a, text: `Cum ați descoperit ${a.name}?` },
    { artist: a, text: `Ce piesă i-ați da cuiva care n-a auzit niciodată de ${a.name}?` },
    ...(other ? [{ artist: other, text: `Și ${other.name}: care e piesa voastră preferată?` }] : []),
  ];
  // First names only; past members' messages show as "Fost membru".
  const names = Object.fromEntries((members ?? []).map(m => [m.user_id, (m.users as unknown as { first_name: string }).first_name]));
  return (
    <Screen step={me.onboarded ? undefined : 7} title={`Squad ${set.artists.name}`} back={`/crews/set/${crew!.set_id}`} stickyHeader
      headerExtra={<ReportButton crewId={id} messageId={null} label="Raportează squad-ul" big />}>
      <Chat crewId={id} meId={me.id} names={names} initial={messages ?? []} prompts={prompts} />
    </Screen>
  );
}
