// Turns seed/*.csv into supabase/seed.sql. Run: npm run seed:build, then npm run db:reset.
// Seed fans go to the sets of their first 3 artists; seed crews are built with the real matching code,
// capped at 3 so every seed crew has two free seats: both demo phones can join the same crew.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildCrews, atEvent, ageOn, meetTime, type Fan, type Gender } from '../src/lib/matching.ts';

const FESTIVAL = { key: 'festival', name: 'NIBIRU 2027 (demo)', start: '2027-08-27', end: '2027-08-29' };
// The standalone Squads app: its own festival row (brand 'squads'), same dates. Rows with festival=squads in the CSVs
// (sets, meet points, tickets, fans) belong to it; the rest to NIBIRU.
const SQUADS = { key: 'festival-squads', name: 'Squads (demo)', start: '2027-08-27', end: '2027-08-29' };
const fidOf = (festival?: string) => id(festival === 'squads' ? SQUADS.key : FESTIVAL.key);
const isSquads = (u: Record<string, string>) => u.festival === 'squads';

// Minimal CSV reader: handles quoted fields with commas and doubled quotes.
function csv(name: string): Record<string, string>[] {
  const [head, ...lines] = readFileSync(new URL(`../seed/${name}`, import.meta.url), 'utf8').trim().split(/\r?\n/);
  const split = (line: string) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].slice(0, -1).map(m => m[1].startsWith('"') ? m[1].slice(1, -1).replace(/""/g, '"') : m[1]);
  const keys = split(head);
  return lines.map(l => Object.fromEntries(split(l).map((v, i) => [keys[i], v])));
}
const id = (key: string) => createHash('md5').update(key).digest('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
const q = (v: string | null | undefined) => (v ? `'${v.replace(/'/g, "''")}'` : 'null');
const insert = (table: string, cols: string[], rows: string[][]) =>
  rows.length ? `insert into ${table} (${cols.join(', ')}) values\n  ${rows.map(r => `(${r.join(', ')})`).join(',\n  ')};\n` : '';

const artists = csv('artists.csv'), sets = csv('sets.csv'), meetPoints = csv('meet_points.csv');
const users = csv('users.csv'), tickets = csv('tickets.csv'), messages = csv('messages.csv');
const fid = id(FESTIVAL.key);
const setOf = new Map(sets.map(s => [s.artist_key, s]));
for (const u of users) for (const a of u.artists.split(';')) if (!artists.some(x => x.key === a)) throw new Error(`users.csv: unknown artist ${a}`);
for (const s of sets) if (!artists.some(x => x.key === s.artist_key)) throw new Error(`sets.csv: unknown artist ${s.artist_key}`);
// artists.name is unique and the Spotify import matches names case-insensitively: "TAEMIN" and "Taemin" are one artist.
for (const [i, a] of artists.entries()) if (artists.findIndex(x => x.name.toLowerCase() === a.name.toLowerCase()) !== i) throw new Error(`artists.csv: duplicate name ${a.name}`);

// Attendance: first 3 artists that have a set at the fan's own festival.
const attendance = users.flatMap((u, i) => u.artists.split(';').filter(a => setOf.has(a) && setOf.get(a)!.festival === u.festival).slice(0, 3).map(a => ({ user: u.key, artist: a, order: i })));
const fans = new Map(users.map((u, i): [string, Fan] => [u.key, {
  id: u.key, artists: new Set(u.artists.split(';')), goingAt: i, age: ageOn(u.birth_date, FESTIVAL.start),
  gender: u.gender as Gender, womenOnly: u.women_only === 'true', party: u.party_style as Fan['party'], fanLevel: Number(u.fan_level),
}]));
const adult = (key: string) => fans.get(key)!.age >= 18;

const crews: { key: string; artist: string; members: string[] }[] = [];
for (const s of sets) {
  const going = attendance.filter(a => a.artist === s.artist_key && adult(a.user)).map(a => atEvent(fans.get(a.user)!, s.artist_key));
  buildCrews(going, 3).forEach((c, i) => crews.push({ key: `crew-${s.artist_key}-${i}`, artist: s.artist_key, members: c.map(f => f.id) }));
}

// Tickets to other NIBIRU events in 2027: every seed fan holds one for each 2027 event of the artists they listen to.
// Drives "2 din squad au bilet la Galaxia" and the festival passport.
const eventOf = new Map(artists.map(a => [a.key, a.event]));
const eventTickets = users.filter(u => !isSquads(u)).flatMap(u =>
  [...new Set(u.artists.split(';').map(a => eventOf.get(a)).filter(e => e?.endsWith(' 2027')))].map(e => [q(id(u.key)), q(e)]));
// Festival passport: 3 in 4 seed fans have been to one past NIBIRU festival, a third of them to a second one, spread
// over every festival so the passport tags vary. Names as NIBIRU writes them (DESIGN.md), with the edition's year.
const PAST = ['Beach, Please! 2025', 'Galaxia Festival 2026', 'STARDUST 2026', 'K-Pop Days 2026', 'RETROGRADE 2026',
  'NEBULA X 2026', 'Rock Days 2026', 'Beach, Please! 2024', 'NIBIRU 2026 · Center Stage'];
const pastTickets = users.flatMap((u, i) => i % 4 === 3 || isSquads(u) ? [] : [...new Set([PAST[i % PAST.length], i % 3 === 0 && PAST[(i * 5 + 2) % PAST.length]].filter(Boolean) as string[])]
  .map(e => [q(id(u.key)), q(e)]));

const msgRows = messages.flatMap((m, i) => {
  const crew = crews.find(c => c.artist === m.artist_key);
  return crew ? [[q(id(`msg-${i}`)), q(id(crew.key)), q(id(crew.members[i % crew.members.length])), q(m.body), `now() - interval '${(messages.length - i) * 3} minutes'`]] : [];
});

const sql = `-- Generated by scripts/build-seed.ts from seed/*.csv. Do not edit by hand.
${insert('festivals', ['id', 'name', 'start_date', 'end_date', 'brand'], [[q(fid), q(FESTIVAL.name), q(FESTIVAL.start), q(FESTIVAL.end), q('nibiru')], [q(id(SQUADS.key)), q(SQUADS.name), q(SQUADS.start), q(SQUADS.end), q('squads')]])}
${insert('artists', ['id', 'name', 'genre', 'image_url', 'spotify_id', 'event', 'playlist_url'], artists.map(a => [q(id(a.key)), q(a.name), q(a.genre), q(a.image_url), q(a.spotify_id), q(a.event), q(a.playlist_url)]))}
${insert('sets', ['id', 'festival_id', 'artist_id', 'stage', 'day', 'start_time', 'end_time', 'event'], sets.map(s => [q(id(`set-${s.artist_key}`)), q(fidOf(s.festival)), q(id(s.artist_key)), q(s.stage), q(s.day), q(s.start_time), q(s.end_time), q(s.event)]))}
${insert('meet_points', ['id', 'festival_id', 'stage', 'label'], meetPoints.map(m => [q(id(`mp-${m.stage}`)), q(fidOf(m.festival)), q(m.stage), q(m.label)]))}
${insert('users', ['id', 'first_name', 'birth_date', 'gender', 'women_only', 'party_style', 'fan_level', 'verified', 'agreed_conduct', 'is_seed'], users.map(u => [q(id(u.key)), q(u.first_name), q(u.birth_date), q(u.gender), u.women_only, q(u.party_style), u.fan_level, 'true', 'true', 'true']))}
${insert('tickets', ['code', 'holder_name', 'birth_date', 'festival_id', 'used_by'], tickets.map(t => [q(t.code), q(t.holder_name), q(t.birth_date), q(fidOf(t.festival)), t.user_key ? q(id(t.user_key)) : 'null']))}
${insert('user_artists', ['user_id', 'artist_id'], users.flatMap(u => u.artists.split(';').map(a => [q(id(u.key)), q(id(a))])))}
${insert('set_attendance', ['user_id', 'set_id', 'created_at'], attendance.map(a => [q(id(a.user)), q(id(`set-${a.artist}`)), `now() - interval '${1000 - a.order} minutes'`]))}
${insert('crews', ['id', 'set_id', 'meet_point_id', 'meet_time', 'is_seed'], crews.map(c => { const s = setOf.get(c.artist)!; return [q(id(c.key)), q(id(`set-${c.artist}`)), q(id(`mp-${s.stage}`)), q(meetTime(s.start_time)), 'true']; }))}
${insert('crew_members', ['crew_id', 'user_id', 'set_id', 'is_seed'], crews.flatMap(c => c.members.map(m => [q(id(c.key)), q(id(m)), q(id(`set-${c.artist}`)), 'true'])))}
${insert('event_tickets', ['user_id', 'event'], [...eventTickets, ...pastTickets])}
${insert('messages', ['id', 'crew_id', 'user_id', 'body', 'created_at'], msgRows)}`;

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log(`seed.sql: ${artists.length} artists, ${sets.length} sets, ${users.length} fans, ${tickets.length} tickets, ${crews.length} crews, ${msgRows.length} messages`);
