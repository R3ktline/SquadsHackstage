import { notFound } from "next/navigation";
import { isMember, requireStep } from "@/lib/crews";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Header, fmtTime, step } from "../../ui";
import Chat from "./Chat";
import ReportButton from "./ReportButton";

export default async function ChatPage({ params }: PageProps<"/crews/chat/[id]">) {
  const { id } = await params;
  const me = await requireStep("crew");
  if (!(await isMember(id, me.id))) notFound();
  const db = supabaseAdmin();
  const [{ data: crew }, { data: members }, { data: messages }] = await Promise.all([
    db.from("crews").select("meet_time, set_id, sets(stage, artists(name))").eq("id", id).single(),
    db.from("crew_members").select("user_id, users(first_name)").eq("crew_id", id),
    db.from("messages").select("id, user_id, body, created_at").eq("crew_id", id).order("created_at").limit(200),
  ]);
  const set = crew!.sets as unknown as { stage: string; artists: { name: string } };
  // First names only; past members' messages show as "Fost membru".
  const names = Object.fromEntries((members ?? []).map(m => [m.user_id, (m.users as unknown as { first_name: string }).first_name]));
  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col">
      <Header title={`Crew · ${set.artists.name}`} back={`/crews/set/${crew!.set_id}`} step={step(7, `${set.stage} · întâlnire la ${fmtTime(crew!.meet_time)} · doar chat de grup`)}>
        <ReportButton crewId={id} messageId={null} label="Raportează crew-ul" big />
      </Header>
      <Chat crewId={id} meId={me.id} names={names} initial={messages ?? []} />
    </div>
  );
}
