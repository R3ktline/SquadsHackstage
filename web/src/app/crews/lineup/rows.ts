import { eventOfSet, eventsOf, getSets, holdsTicket, isPast, loadWorld, type Me } from "@/lib/crews";
import { getBrand } from "@/lib/brand";
import { ticketedArtists } from "@/lib/nibiru";
import { MIN_SCORE, score, setMatch } from "@/lib/matching";
import { buyUrl } from "../ui";

// Every set of this app's lineup as the fan sees it (their squad status, ticket, match): the lineup and the calendar
// both list these rows (SetRow), sorted and filtered their own way. me null: someone just looking (calendar), no
// account yet: no status, no match, no ticket.
export async function lineupRows(me: Me | null) {
  const [w, sets, events, brand] = await Promise.all([
    loadWorld(),
    getSets(),
    me ? eventsOf([me.id]).then(m => m.get(me.id)!) : new Set<string>(),
    getBrand(),
  ]);
  const meFan = me && w.fan(me.id);
  const rows = sets.map(s => {
    const others = w.attendance.filter(a => a.set_id === s.id && a.user_id !== me?.id && w.eligible(a.user_id));
    const status = !me ? "none" : w.members.some(m => m.set_id === s.id && m.user_id === me.id) ? "crew"
      : w.attendance.some(a => a.set_id === s.id && a.user_id === me.id) ? "waiting" : "none";
    const artist = s.artists as unknown as { name: string; image_url: string | null; event: string | null; genre: string };
    const event = eventOfSet(s);
    const fans = meFan ? others.map(a => w.fan(a.user_id, s.id)) : [];
    return { ...s, artist, status, ticket: !!me && holdsTicket(brand.hosted, me.email, event, events), buy: event && buyUrl(brand.hosted, event),
      match: meFan ? setMatch(meFan, s.artist_id, fans) : 0, similar: meFan ? fans.filter(o => score(meFan, o) >= MIN_SCORE).length : 0, past: isPast(s) };
  });
  return { rows, events, headliners: ticketedArtists(me?.email ?? null), hosted: brand.hosted };
}
