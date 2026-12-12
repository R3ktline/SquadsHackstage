import { notFound } from "next/navigation";
import { isMember, requireStep } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Screen } from "../../ui";
import Chat from "./Chat";
import ReportButton from "./ReportButton";

export default async function ChatPage({ params }: PageProps<"/crews/chat/[id]">) {
  const { id } = await params;
  const me = await requireStep("crew");
  if (!(await isMember(id, me.id))) notFound();
  const db = supabaseAdmin();
  const [{ data: crew }, { data: members }, { data: messages }] = await Promise.all([
    db.from("crews").select("set_id, sets(stage, artists(name))").eq("id", id).single(),
    db.from("crew_members").select("user_id, users(first_name)").eq("crew_id", id),
    db.from("messages").select("id, user_id, body, created_at").eq("crew_id", id).order("created_at").limit(200),
  ]);
  const set = crew!.sets as unknown as { stage: string; artists: { name: string } };
  // Ice breakers about the music: the set's artist, plus the other artist most of the squad listens to (2+ members).
  const { data: picks } = await db.from("user_artists").select("artists(name)").in("user_id", (members ?? []).map(m => m.user_id));
  const counts = new Map<string, number>();
  for (const p of picks ?? []) { const n = (p.artists as unknown as { name: string }).name; if (n !== set.artists.name) counts.set(n, (counts.get(n) ?? 0) + 1); }
  const [other] = [...counts].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]);
  const prompts = [
    `Care e melodia voastră preferată de la ${set.artists.name}?`,
    `Care e albumul vostru preferat de la ${set.artists.name}?`,
    `Ce piesă vreți să cânte ${set.artists.name} la final?`,
    ...(other ? [`Și ${other[0]}: care e piesa voastră preferată?`] : []),
  ];
  // First names only; past members' messages show as "Fost membru".
  const names = Object.fromEntries((members ?? []).map(m => [m.user_id, (m.users as unknown as { first_name: string }).first_name]));
  return (
    <Screen step={me.onboarded ? undefined : 7} title={`Squad ${set.artists.name}`} back={`/crews/set/${crew!.set_id}`}
      headerExtra={<ReportButton crewId={id} messageId={null} label="Raportează squad-ul" big />}>
      <Chat crewId={id} meId={me.id} names={names} initial={messages ?? []} prompts={prompts} />
    </Screen>
  );
}
