import { requireStep } from "@/lib/crews";
import { Header, step } from "../ui";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const me = await requireStep("profile");
  return (
    <>
      <Header title="Despre tine" back="/crews/conduct" step={step(3, "Ne ajută să-ți găsim oamenii potriviți")} />
      <ProfileForm initial={{ gender: me.gender, women_only: me.women_only, party_style: me.party_style, fan_level: me.fan_level }} />
    </>
  );
}
