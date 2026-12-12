import { eventsOf, getFestival, requireStep } from "@/lib/crews";
import { fromAccount } from "@/lib/nibiru";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Icon, Screen } from "../ui";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const me = await requireStep("profile");
  // Festival passport: events with a verified ticket and how many crews you had. Shown to you only.
  const [festival, events, { count: crews }] = await Promise.all([
    getFestival(),
    eventsOf([me.id]),
    supabaseAdmin().from("crew_members").select("crew_id", { count: "exact", head: true }).eq("user_id", me.id),
  ]);
  const passport = [festival.name, ...(events.get(me.id) ?? [])];
  return (
    <Screen step={me.onboarded ? undefined : 3} title="Despre tine" back="/app/index.html#home">
      {me.onboarded && (
        <section className="card mb-6">
          <span className="flex items-center gap-2 text-[15px] font-bold"><Icon name="ticket" className="size-5 text-pink" />Pașaportul tău de festival</span>
          <div className="mt-3 flex flex-wrap gap-1.5">{passport.map(e => <span key={e} className="chip">{e}</span>)}</div>
          <p className="mt-2 text-[13px] text-muted">Bilete verificate · {crews === 1 ? "1 squad" : `${crews ?? 0} squad-uri`}</p>
        </section>
      )}
      <ProfileForm needsRules={!me.agreed_conduct} genderFromAccount={fromAccount(me.email) && Boolean(me.gender)} initial={{ gender: me.gender, women_only: me.women_only, party_style: me.party_style, fan_level: me.fan_level }} />
    </Screen>
  );
}
