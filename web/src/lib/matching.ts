// Crew matching. Crews are per set (one artist's performance), 3–5 people, ties go to the earliest request.
// Score between two fans: shared lineup artists (Jaccard) plus a smaller share of wider taste (past artists, Spotify
// artists outside the catalog, genres), scaled by how close their age, party style and fan level are.
// Hard rules: 18+ is filtered before matching; women-only fans are only placed with women; a mixed crew never
// has exactly one woman. Location is never used. Pure functions: the server, seed builder and tests share them.

export type Gender = 'f' | 'm' | 'x';
export type Fan = {
  id: string;
  artists: Set<string>; // lineup artists (have a set this year)
  taste?: Set<string>; // wider taste: past artists, "sp:<spotify id>", "g:<genre>"; counts TASTE_WEIGHT as much
  goingAt: number; // when they asked for a crew; earlier wins ties
  age: number;
  gender: Gender;
  womenOnly: boolean;
  party: 'chill' | 'activ';
  fanLevel: number; // 1–5, self-assessed
  left?: Set<string>; // crews they left: lowest priority when placed again
};

// Vibe = how close age, party style and fan level are (0–1). It scales taste between 50% and 100%,
// so shared artists decide who matches and the tags only rank people who already share taste.
export const VIBE_WEIGHTS = { age: 0.45, party: 0.35, fanLevel: 0.2 };
// Below this average a fan is not added to a crew; one shared artist from another genre stays under it.
export const MIN_SCORE = 0.15;
// Wider taste only nudges: alone it stays under MIN_SCORE, so a crew still needs a shared lineup artist or set.
export const TASTE_WEIGHT = 0.14;

export function jaccard(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const x of a) if (b.has(x)) shared++;
  const union = a.size + b.size - shared;
  return union ? shared / union : 0;
}

export function score(a: Fan, b: Fan): number {
  const vibe = VIBE_WEIGHTS.age * Math.max(0, 1 - Math.abs(a.age - b.age) / 10)
    + VIBE_WEIGHTS.party * (a.party === b.party ? 1 : 0)
    + VIBE_WEIGHTS.fanLevel * (1 - Math.abs(a.fanLevel - b.fanLevel) / 4);
  const taste = Math.min(1, jaccard(a.artists, b.artists) + TASTE_WEIGHT * jaccard(a.taste ?? new Set(), b.taste ?? new Set()));
  return taste * (0.5 + 0.5 * vibe);
}

const avg = (fan: Fan, group: Fan[]) => group.reduce((s, m) => s + score(fan, m), 0) / group.length;
const women = (crew: Fan[]) => crew.filter(m => m.gender === 'f').length;
const womenOnly = (crew: Fan[]) => crew.some(m => m.womenOnly);

// Can this fan sit in this crew without breaking a women-only choice?
export function compatible(fan: Fan, crew: Fan[]): boolean {
  if (fan.womenOnly) return crew.every(m => m.gender === 'f');
  return !womenOnly(crew) || fan.gender === 'f';
}
// A finished crew: 3+ people, and never exactly one woman.
export const validCrew = (crew: Fan[], min = 3) => crew.length >= min && women(crew) !== 1;

// Best next member above MIN_SCORE; while a crew has exactly one woman, another woman is picked first.
function pickNext(crew: Fan[], pool: Fan[]): number {
  let cands = pool.map((f, i) => ({ i, s: compatible(f, crew) ? avg(f, crew) : -1, w: f.gender === 'f' })).filter(c => c.s >= MIN_SCORE);
  if (women(crew) === 1 && cands.some(c => c.w)) cands = cands.filter(c => c.w);
  return cands.reduce((b, c) => (c.s > b.s ? c : b), { i: -1, s: -Infinity }).i;
}

// Start with the earliest unplaced fan, add the best compatible match until full. Invalid crews dissolve back
// into the waiting list; pairs merge into the closest crew with room when that crew stays valid.
export function buildCrews(fans: Fan[], limit = 5): Fan[][] {
  const pool = [...fans].sort((a, b) => a.goingAt - b.goingAt);
  const crews: Fan[][] = [];
  while (pool.length) {
    const crew = [pool.shift()!];
    for (let i; crew.length < limit && (i = pickNext(crew, pool)) >= 0;) crew.push(pool.splice(i, 1)[0]);
    crews.push(crew);
  }
  const kept = crews.filter(c => validCrew(c));
  for (const pair of crews.filter(c => c.length === 2)) {
    const fit = (c: Fan[]) => c.length + 2 <= limit && pair.every(p => compatible(p, c)) && validCrew([...c, ...pair]);
    const pairScore = (c: Fan[]) => (avg(pair[0], c) + avg(pair[1], c)) / 2;
    const target = kept.filter(c => fit(c) && pairScore(c) >= MIN_SCORE).sort((x, y) => pairScore(y) - pairScore(x))[0];
    target?.push(...pair);
  }
  return kept;
}

export type Crew = { id: string; members: Fan[]; limit: number };

// Waiting fans join the best existing crew with room (people already in crews are never reshuffled),
// then the rest form new crews among themselves. Whoever is left keeps waiting.
// A crew the fan left comes last: they go back there only if no other crew, old or new, takes them, and only after
// waiting LEFT_CREW_WAIT_MS (a few rounds), so new fans asking at the set get the chance to form another crew first.
export const LEFT_CREW_WAIT_MS = 12_000;
export function assign(waiting: Fan[], crews: Crew[], limit = 5, now = Date.now()): { joins: Map<string, string>; created: Fan[][]; stillWaiting: Fan[] } {
  const joins = new Map<string, string>();
  const rest: Fan[] = [];
  const live = crews.map(c => ({ ...c, members: [...c.members] }));
  type Live = (typeof live)[number];
  const fits = (fan: Fan, c: Live) => c.members.length < c.limit && compatible(fan, c.members) && validCrew([...c.members, fan], 0);
  const fallback = new Map<string, Live>();
  for (const fan of [...waiting].sort((a, b) => a.goingAt - b.goingAt)) {
    let best: Live | null = null, bestScore = MIN_SCORE - 1e-9, back: Live | null = null, backScore = bestScore;
    for (const c of live) {
      if (!fits(fan, c)) continue;
      const s = avg(fan, c.members);
      if (fan.left?.has(c.id)) { if (s > backScore) { back = c; backScore = s; } }
      else if (s > bestScore) { best = c; bestScore = s; }
    }
    if (best) { best.members.push(fan); joins.set(fan.id, best.id); continue; }
    rest.push(fan);
    if (back) fallback.set(fan.id, back);
  }
  const created = buildCrews(rest, limit);
  const placed = new Set(created.flat().map(f => f.id));
  const stillWaiting: Fan[] = [];
  for (const fan of rest.filter(f => !placed.has(f.id))) {
    const c = fallback.get(fan.id);
    if (c && now - fan.goingAt >= LEFT_CREW_WAIT_MS && fits(fan, c)) { c.members.push(fan); joins.set(fan.id, c.id); } else stillWaiting.push(fan);
  }
  return { joins, created, stillWaiting };
}

// Everyone asking for a crew at a set is going to that same concert: the set's artist counts as shared taste.
export const atEvent = (fan: Fan, artistId: string): Fan => ({ ...fan, artists: new Set([...fan.artists, artistId]) });

// Demo only: which fans "arrive" next while someone waits. The most compatible first; a woman waiting
// gets women first, since a mixed crew needs at least two.
export function pickArrivals(me: Fan, pool: Fan[], n = 2): Fan[] {
  const rank = (f: Fan) => score(me, f) + (me.gender === "f" && f.gender === "f" ? 1 : 0);
  return pool.filter(f => f.id !== me.id && compatible(f, [me]) && compatible(me, [f])).sort((a, b) => rank(b) - rank(a)).slice(0, n);
}

export function closestMatches(fan: Fan, others: Fan[], n = 3) {
  return others
    .filter(o => o.id !== fan.id && compatible(fan, [o]) && compatible(o, [fan]))
    .map(o => ({ fan: o, score: score(fan, o) }))
    .sort((a, b) => b.score - a.score || a.fan.goingAt - b.fan.goingAt)
    .slice(0, n);
}

// Lineup sort: half for liking the artist, half for how close the people asking for a crew are to you (best 5).
export function setMatch(fan: Fan, artistId: string, others: Fan[]): number {
  const top = others.filter(o => o.id !== fan.id).map(o => score(fan, o)).sort((a, b) => b - a).slice(0, 5);
  const crowd = top.length ? top.reduce((s, x) => s + x, 0) / top.length : 0;
  return Math.round(100 * ((fan.artists.has(artistId) ? 0.5 : 0) + 0.5 * Math.min(1, crowd * 2)));
}

export function ageOn(birthDate: string, onDate: string): number {
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const [y, m, d] = onDate.split('-').map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

export function ageRange(age: number): string {
  return age < 22 ? '18–21' : age < 26 ? '22–25' : age < 31 ? '26–30' : '31+';
}

// "HH:MM[:SS]" minus 30 minutes, wrapping past midnight.
export function meetTime(start: string): string {
  const m = (Number(start.slice(0, 2)) * 60 + Number(start.slice(3, 5)) - 30 + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// "Aș mai merge cu ei": a crew stays together when at least 2 members, and more than half of them, said yes.
export const stays = (members: number, yes: number) => yes >= 2 && yes * 2 > members;

// Hidden fan rating, admins only: 50 to start, crew-mates' "da" +5 / "nu" -5, each report on their messages -15. 0..100.
export const fanRating = (yes: number, no: number, reports: number) => Math.max(0, Math.min(100, 50 + 5 * (yes - no) - 15 * reports));

// Festival passport. "Beach, Please! 2025" -> "Beach, Please!"; an edition before this festival's year is one you've been to.
const yearOf = (event: string) => Number(event.match(/\b20\d\d\b/)?.[0] ?? 0);
export const festivalName = (event: string) => event.replace(/\s*\b20\d\d\b/, "");
export const beenTo = (event: string, year: number) => yearOf(event) > 0 && yearOf(event) < year;

// Spotify genres ("romanian hip hop", "reggaeton") in the catalog's words. First rule that matches wins; null if none.
const GENRE_RULES: [RegExp, string][] = [
  [/k-?pop/, "K-pop"],
  [/romanian.*(rap|hip hop|trap)|(rap|hip hop|trap).*romanian/, "Romanian rap"],
  [/romanian|manele/, "Pop românesc"],
  [/(uk|german|french|italian|polish|dutch|spanish).*(rap|hip hop|drill|grime)|grime|uk drill/, "UK & European rap"],
  [/rap|hip hop|trap|drill/, "US rap"],
  [/latin|reggaeton|urbano|bachata|salsa/, "Latin"],
  [/eurodance|90s|europop/, "Dance anii '90"],
  [/house|techno|edm|electro|trance|dubstep|drum and bass|dance/, "Electronic"],
  [/rock|metal|punk|grunge/, "Rock"],
  [/pop/, "Pop"],
];
export const catalogGenre = (spotifyGenres: string[] = []) => {
  for (const [rule, genre] of GENRE_RULES) if (spotifyGenres.some(g => rule.test(g.toLowerCase()))) return genre;
  return null;
};
