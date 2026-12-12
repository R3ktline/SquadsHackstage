import { requireStep } from "@/lib/crews";
import { fromAccount } from "@/lib/nibiru";
import { Screen } from "../ui";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const me = await requireStep("profile");
  return (
    <Screen step={me.onboarded ? undefined : 3} title="Despre tine" back="/app/index.html#home">
      <ProfileForm needsRules={!me.agreed_conduct} genderFromAccount={fromAccount(me.email) && Boolean(me.gender)} initial={{ gender: me.gender, women_only: me.women_only, party_style: me.party_style, fan_level: me.fan_level }} />
    </Screen>
  );
}
