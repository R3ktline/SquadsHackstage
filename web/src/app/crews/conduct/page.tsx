import { requireStep } from "@/lib/crews";
import { agreeConduct } from "../actions";
import { ActionBar, Icon, Screen } from "../ui";
import SubmitButton from "../SubmitButton";

const RULES = [
  ["users", "Respect pentru toți membrii crew-ului, indiferent de gusturi."],
  ["pin", "Ne întâlnim doar la punctele publice de întâlnire din festival."],
  ["chat", "Totul rămâne în grup: nu există mesaje private."],
  ["shield", "Zero toleranță pentru hărțuire, amenințări sau discriminare."],
  ["flag", "Raportezi orice problemă: ajunge direct la echipa de securitate."],
] as const;

export default async function ConductPage() {
  await requireStep("conduct");
  return (
    <Screen step={2} title="Regulile crew-urilor" back="/crews" subtitle="Le acceptă toți membrii înainte să primească un crew.">
      <ul className="divide-y divide-line">
        {RULES.map(([icon, r]) => (
          <li key={r} className="flex items-start gap-3.5 py-4 text-[15px] leading-snug">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-pink"><Icon name={icon} className="size-[18px]" /></span>
            <span className="pt-1.5">{r}</span>
          </li>
        ))}
      </ul>
      <form action={agreeConduct}>
        <ActionBar hint="Urmează: câteva întrebări despre tine.">
          <SubmitButton pendingLabel="Salvăm…"><Icon name="check" className="size-4" />Accept regulile</SubmitButton>
        </ActionBar>
      </form>
    </Screen>
  );
}
