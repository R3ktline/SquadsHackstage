import { requireStep } from "@/lib/crews";
import { agreeConduct } from "../actions";
import { Header, Icon, step } from "../ui";

const RULES = [
  "Respect pentru toți membrii crew-ului, indiferent de gusturi.",
  "Ne întâlnim doar la punctele publice de întâlnire din festival.",
  "Totul rămâne în grup: nu există mesaje private.",
  "Zero toleranță pentru hărțuire, amenințări sau discriminare.",
  "Raportezi orice problemă: ajunge direct la echipa de securitate.",
];

export default async function ConductPage() {
  await requireStep("conduct");
  return (
    <>
      <Header title="Cod de conduită" back="/crews" step={step(2, "Obligatoriu înainte de potrivire")} />
      <ol className="mb-4">
        {RULES.map((r, i) => (
          <li key={r} className="flex items-start gap-3 border-b border-line py-3.5 text-[13px] leading-snug">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-pink text-xs font-bold text-black">{i + 1}</span>
            {r}
          </li>
        ))}
      </ol>
      <form action={agreeConduct}>
        <button className="btn"><Icon name="check" className="size-4" /> Sunt de acord</button>
      </form>
    </>
  );
}
