// Fills image_url and spotify_id in seed/artists.csv from Spotify search, and saves each photo to
// public/artists/<key>.jpg so the demo works offline. Only rows without an image; only exact name matches.
// Run: node --env-file=.env.local scripts/fetch-artist-images.ts, then npm run seed:build.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET } = process.env;
if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) throw new Error('Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET');
const file = new URL('../seed/artists.csv', import.meta.url);
const out = new URL('../public/artists/', import.meta.url);
mkdirSync(out, { recursive: true });

const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}` },
  body: 'grant_type=client_credentials',
});
if (!tokenRes.ok) throw new Error(`Spotify token: ${tokenRes.status}`);
const { access_token } = await tokenRes.json();

// Splits on commas outside quotes and keeps the quotes, so rows are written back unchanged ("Beach, Please! 2027").
const [head, ...rows] = readFileSync(file, 'utf8').trim().split('\n').map(l => l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/));
const col = Object.fromEntries(head.map((h, i) => [h, i]));
const missed: string[] = [];
// "Vița de Vie" = "Vita de Vie", "Snap" = "SNAP!": compare without diacritics, case and punctuation.
const norm = (s: string) => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();
for (const r of rows) {
  if (r[col.image_url]) continue;
  const name = r[col.name];
  let res = await fetch(`https://api.spotify.com/v1/search?type=artist&limit=5&q=${encodeURIComponent(name)}`, { headers: { Authorization: `Bearer ${access_token}` } });
  if (res.status === 429) { await new Promise(ok => setTimeout(ok, 1000 * Number(res.headers.get('retry-after') ?? 2))); res = await fetch(res.url, { headers: { Authorization: `Bearer ${access_token}` } }); }
  if (!res.ok) { missed.push(`${name} (${res.status})`); continue; }
  const items: { id: string; name: string; images?: { url: string; width: number }[] }[] = (await res.json()).artists?.items ?? [];
  const hit = items.find(a => norm(a.name) === norm(name) && a.images?.length);
  if (!hit) { missed.push(name); continue; }
  // Smallest photo that is still sharp at 72px on a 2x screen.
  const img = [...hit.images!].sort((a, b) => a.width - b.width).find(i => i.width >= 160) ?? hit.images![0];
  const bytes = await fetch(img.url).then(x => x.arrayBuffer());
  writeFileSync(new URL(`${r[col.key]}.jpg`, out), Buffer.from(bytes));
  r[col.image_url] = `/artists/${r[col.key]}.jpg`;
  r[col.spotify_id] ||= hit.id;
  await new Promise(ok => setTimeout(ok, 150));
}
writeFileSync(file, [head, ...rows].map(r => r.join(',')).join('\n') + '\n');
console.log(`done; no exact match for ${missed.length}: ${missed.join(', ')}`);
