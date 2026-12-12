// shortcut: stands in for the NIBIRU account (single sign-on, profile and the tickets the account holds); the demo has
// a few fixed accounts and no real API. Replace with the NIBIRU session and its endpoints when Crews moves into the app.
type Account = { first_name: string; email: string; gender: "f" | "m"; code?: string; tickets: { event: string; artists: string[] }[];
  been?: string[]; // past NIBIRU events with a verified ticket: the festival passport, copied to event_tickets at login
  squads?: string[] }; // artists whose seed squad the account joins at login, so the demo hub already has a past squad

// Keys match the presets in the NIBIRU app mock (Profil > Demo prezentare). No code: takes a free NIB-10xx ticket.
export const ACCOUNTS: Record<string, Account> = {
  andrei: { first_name: "Andrei", email: "andrei.popescu@example.com", gender: "m", tickets: [
    { event: "K-Pop Days 2027", artists: ["Taemin", "JEON SOMI", "EVERGLOW"] },
    { event: "Galaxia Festival 2027", artists: ["DJ Snake", "Black Coffee"] },
  ], been: ["Beach, Please! 2025", "K-Pop Days 2026"], squads: ["Black Coffee"] },
  maria: { first_name: "Maria", email: "maria.ionescu@example.com", gender: "f", tickets: [
    { event: "STARDUST 2027", artists: ["Becky G", "Ozuna", "Anitta"] },
  ], been: ["STARDUST 2026", "Galaxia Festival 2026"] },
  ioana: { first_name: "Ioana", email: "ioana.dumitru@example.com", gender: "f", code: "NIB-17", tickets: [] },
};

export const fromAccount = (email: string | null) => Object.values(ACCOUNTS).some(a => a.email === email);

// The events the account holds a ticket for: the ticket covers every artist there.
export const ticketedEvents = (email: string | null) =>
  new Set(Object.values(ACCOUNTS).find(a => a.email === email)?.tickets.map(t => t.event) ?? []);

// Whether the fan may ask for a squad at a set of this event. A NIBIRU account fan needs that event's ticket (`events`:
// eventsOf, so tickets activated from the app count); a fan who typed a festival code holds the demo festival ticket,
// which covers every set.
export const hasTicketFor = (email: string | null, event: string | null, events: Set<string>) =>
  !fromAccount(email) || (event !== null && events.has(event));

// The headliners of those events: starred and pre-selected on the artists screen. Only fans who came in through a NIBIRU account.
export const ticketedArtists = (email: string | null) =>
  new Map(Object.values(ACCOUNTS).find(a => a.email === email)?.tickets.flatMap(t => t.artists.map(a => [a, t.event] as const)) ?? []);
