import Link from "next/link";
import { requireStep } from "@/lib/crews";
import { getBrand } from "@/lib/brand";
import { ageRange } from "@/lib/matching";
import { fromAccount } from "@/lib/nibiru";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Avatar, ProfileHead } from "../ui";
import { Screen } from "../shell";
import ProfileEdit from "./ProfileEdit";
import ProfileForm from "./ProfileForm";
import ShareStats from "./ShareStats";
import { myStats } from "./stats";

export default async function ProfilePage() {
  const me = await requireStep("profile");
  const genderFromAccount = fromAccount(me.email) && Boolean(me.gender);

  // Onboarding: one question per screen.
  if (!me.onboarded || !me.party_style || !me.fan_level || !me.gender) return (
    <Screen step={me.onboarded ? undefined : 3} title="Despre tine" back={(await getBrand()).home}>
      <ProfileForm needsRules={!me.agreed_conduct} genderFromAccount={genderFromAccount} initial={{ gender: me.gender, women_only: me.women_only, party_style: me.party_style, fan_level: me.fan_level }} />
    </Screen>
  );

  // After onboarding: a real profile. Who you are on top, your answers as dropdowns, your artists below.
  const ids = me.picks.map(p => p.artist_id);
  const [{ data: artists }, stats] = await Promise.all([
    ids.length ? supabaseAdmin().from("artists").select("id, name, image_url").in("id", ids) : { data: [] },
    myStats(me.id),
  ]);
  return (
    <Screen title="Profilul tău" back="/crews">
      <ProfileHead id={me.id} name={me.first_name} age={ageRange(me.age)} party={me.party_style} fanLevel={me.fan_level} />

      <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
        {stats.map(([n, l]) => (
          <div key={l} className="rounded-2xl bg-card px-2 py-3"><dd className="text-2xl font-black text-pink">{n}</dd><dt className="text-[12px] text-muted">{l}</dt></div>
        ))}
      </dl>
      <ShareStats />

      <h2 className="section-title">Setări</h2>
      <ProfileEdit genderFromAccount={genderFromAccount}
        initial={{ gender: me.gender, women_only: me.women_only, party_style: me.party_style, fan_level: me.fan_level }} />

      <h2 className="section-title flex items-baseline justify-between">Artiștii tăi
        <Link href="/crews/artists?din=profil" className="text-[13px] font-medium text-pink hover:underline">Schimbă</Link>
      </h2>
      <ul className="flex flex-wrap gap-2">
        {(artists ?? []).map(a => (
          <li key={a.id} className="flex items-center gap-2 rounded-full bg-card py-1 pr-3.5 pl-1">
            <Avatar name={a.name} image={a.image_url} size="size-7" /><span className="text-[13px] font-medium">{a.name}</span>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
