import { eventsOf, getSets, isPast, loadWorld, type Me } from "@/lib/crews";
import { hasTicketFor, ticketedArtists } from "@/lib/nibiru";
import { MIN_SCORE, score, setMatch } from "@/lib/matching";

// Every set of this app's lineup as the fan sees it (their squad status, ticket, match): the lineup and the calendar
// both list these rows (SetRow), sorted and filtered their own way.
export async function lineupRows(me: Me) {
  const [w, sets, events] = await Promise.all([
    loadWorld(),
    getSets(),
    eventsOf([me.id]).then(m => m.get(me.id)!),
  ]);
  const meFan = w.fan(me.id);
  const rows = sets.map(s => {
    const others = w.attendance.filter(a => a.set_id === s.id && a.user_id !== me.id && w.eligible(a.user_id)).map(a => w.fan(a.user_id, s.id));
    const status = w.members.some(m => m.set_id === s.id && m.user_id === me.id) ? "crew"
      : w.attendance.some(a => a.set_id === s.id && a.user_id === me.id) ? "waiting" : "none";
    const artist = s.artists as unknown as { name: string; image_url: string | null; event: string | null };
    return { ...s, artist, status, ticket: hasTicketFor(me.email, artist.event, events),
      match: setMatch(meFan, s.artist_id, others), similar: others.filter(o => score(meFan, o) >= MIN_SCORE).length, past: isPast(s) };
  });
  return { rows, events, headliners: ticketedArtists(me.email) };
}
