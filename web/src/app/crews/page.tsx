import Link from "next/link";
import { getMe, type Me } from "@/lib/crews";
import { Header, Icon, step } from "./ui";
import TicketForm from "./TicketForm";

const nextStep = (me: Me) =>
  !me.agreed_conduct ? "/crews/conduct" : !me.gender ? "/crews/profile" : me.picks.length < 3 ? "/crews/artists" : "/crews/lineup";

export default async function TicketPage() {
  const me = await getMe();
  return (
    <>
      <Header title="NIBIRU Crews" back="/app/index.html#home" step={step(1, "Verificare bilet")} />
      <p className="mb-5 text-[13px] leading-relaxed text-[#ccc]">
        Vii singur la festival? Te punem într-un grup mic de fani cu același gust muzical, cu loc de întâlnire public.
        Doar pentru deținătorii de bilet, 18+.
      </p>
      {!me?.verified ? (
        <TicketForm />
      ) : !me.adult ? (
        <>
          <p className="msg-bad"><b>Crew-urile sunt doar pentru 18+.</b><br />Poți folosi în continuare lineup-ul.</p>
          <Link href="/crews/lineup" className="btn-outline mt-3">Vezi lineup-ul</Link>
        </>
      ) : (
        <>
          <span className="inline-flex items-center gap-2 rounded-full bg-ok-bg px-4 py-2 text-[13px] font-bold text-ok">
            <Icon name="check" className="size-4" /> Bilet verificat · 18+
          </span>
          <p className="mt-3 text-sm text-[#ccc]">Salut, {me.first_name}!</p>
          <Link href={nextStep(me)} className="btn mt-4">Continuă <Icon name="arrow" className="size-4" /></Link>
        </>
      )}
    </>
  );
}
