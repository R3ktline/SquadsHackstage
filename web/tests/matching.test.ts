// Acceptance tests for the matching rules (spec + team suggestions). Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCrews, assign, atEvent, pickArrivals, closestMatches, jaccard, score, MIN_SCORE, ageOn, ageRange, meetTime, setMatch, validCrew, stays, beenTo, festivalName, catalogGenre, LEFT_CREW_WAIT_MS, fanRating, type Fan } from '../src/lib/matching.ts';

let t = 0;
const fan = (id: string, artists: string[], o: Partial<Fan> = {}): Fan =>
  ({ id, artists: new Set(artists), goingAt: t++, age: 24, gender: 'm', womenOnly: false, party: 'activ', fanLevel: 4, ...o });
const ids = (crews: Fan[][]) => crews.map(c => c.map(f => f.id).sort().join()).sort();
const roRap = ['ro1', 'ro2', 'ro3', 'ro4', 'ro5'];
const usTrap = ['us1', 'us2', 'us3', 'us4', 'us5'];
const seedFans = () => [
  fan('r1', roRap.slice(0, 4)), fan('r2', roRap.slice(1, 5)), fan('r3', ['ro1', 'ro3', 'ro5', 'us1']),
  fan('u1', usTrap.slice(0, 4)), fan('u2', usTrap.slice(1, 5)), fan('u3', ['us1', 'us2', 'us5', 'ro2']),
];

test('jaccard and score', () => {
  assert.equal(jaccard(new Set(['a', 'b']), new Set(['b', 'c'])), 1 / 3);
  assert.equal(score(fan('a', ['x']), fan('b', ['y'])), 0, 'no shared artist, no match');
  const base = fan('a', roRap);
  assert.ok(score(base, fan('b', roRap, { age: 25 })) > score(base, fan('c', roRap, { age: 35 })), 'closer age scores higher');
  assert.ok(score(base, fan('b', roRap)) > score(base, fan('c', roRap, { party: 'chill' })), 'same party style scores higher');
  assert.ok(score(base, fan('b', roRap)) > score(base, fan('c', roRap, { fanLevel: 1 })), 'closer fan level scores higher');
});

test('crews group like with like', () => {
  assert.deepEqual(ids(buildCrews(seedFans(), 4)), ['r1,r2,r3', 'u1,u2,u3']);
});

test('two Romanian rap fans land in the same crew; the US trap fan does not', () => {
  const crews = buildCrews(seedFans(), 4).map((members, i) => ({ id: `c${i}`, members, limit: 5 }));
  const ro = crews.find(c => c.members.some(m => m.id === 'r1'))!.id;
  const { joins } = assign([fan('phoneA', ['ro1', 'ro2', 'ro4']), fan('phoneB', ['ro2', 'ro3', 'ro5']), fan('trap', ['us1', 'us3', 'us4'])], crews);
  assert.equal(joins.get('phoneA'), ro);
  assert.equal(joins.get('phoneB'), ro);
  assert.notEqual(joins.get('trap'), ro);
});

test('a woman is never the only woman in a mixed crew', () => {
  const crews = buildCrews([fan('m1', roRap), fan('m2', roRap), fan('w1', roRap, { gender: 'f' }), fan('m3', roRap)], 5);
  for (const c of crews) assert.ok(validCrew(c), ids([c]).join());
  assert.ok(!crews.flat().some(f => f.id === 'w1'), 'w1 waits instead of joining alone');
  const withTwo = buildCrews([fan('m1', roRap), fan('w1', roRap, { gender: 'f' }), fan('m2', roRap), fan('w2', roRap, { gender: 'f' })], 5);
  assert.deepEqual(ids(withTwo), ['m1,m2,w1,w2']);
  // an all-male crew with room does not take a single woman
  const { joins, stillWaiting } = assign([fan('w3', roRap, { gender: 'f' })], [{ id: 'men', members: [fan('a', roRap), fan('b', roRap), fan('c', roRap)], limit: 5 }]);
  assert.equal(joins.size, 0);
  assert.deepEqual(stillWaiting.map(f => f.id), ['w3']);
});

test('women-only fans are only placed with women', () => {
  const fans = [fan('wo', roRap, { gender: 'f', womenOnly: true }), fan('m1', roRap), fan('w1', roRap, { gender: 'f' }), fan('m2', roRap), fan('w2', roRap, { gender: 'f' })];
  const crews = buildCrews(fans, 5);
  const hers = crews.find(c => c.some(f => f.id === 'wo'));
  assert.ok(hers?.every(f => f.gender === 'f'));
  assert.deepEqual(hers?.map(f => f.id).sort(), ['w1', 'w2', 'wo']);
  const { joins } = assign([fan('m3', roRap)], [{ id: 'women', members: hers!, limit: 5 }]);
  assert.equal(joins.size, 0, 'a man cannot join a women-only crew');
});

test('full crews are skipped; waiting fans form a new crew', () => {
  const full = { id: 'full', members: [1, 2, 3, 4, 5].map(i => fan(`f${i}`, roRap)), limit: 5 };
  const { joins, created, stillWaiting } = assign([fan('me', roRap), fan('x1', roRap), fan('x2', roRap.slice(0, 3)), fan('lonely', ['zzz'])], [full]);
  assert.equal(joins.size, 0);
  assert.deepEqual(ids(created), ['me,x1,x2']);
  assert.deepEqual(stillWaiting.map(f => f.id), ['lonely']);
});

test('a crew the fan left comes last', () => {
  const crew = (id: string, artists: string[]) => ({ id, members: [1, 2, 3].map(i => fan(`${id}${i}`, artists)), limit: 5 });
  const me = () => fan('me', roRap, { left: new Set(['old']) });
  // another crew fits, even a weaker one: that one, not the crew they left (a perfect fit)
  assert.equal(assign([me()], [crew('old', roRap), crew('other', roRap.slice(0, 3))]).joins.get('me'), 'other');
  // nothing else: back to the crew they left, but only after waiting a few rounds
  const m = me();
  assert.equal(assign([m], [crew('old', roRap)], 5, m.goingAt).joins.size, 0, 'just asked: keeps waiting');
  assert.equal(assign([m], [crew('old', roRap)], 5, m.goingAt + LEFT_CREW_WAIT_MS).joins.get('me'), 'old');
});

test('a fan with only niche artists waits and sees closest matches', () => {
  const niche = fan('niche', ['ro1', 'niche1', 'niche2', 'niche3']);
  const { stillWaiting } = assign([niche], [{ id: 'c', members: seedFans().slice(3), limit: 5 }]);
  assert.deepEqual(stillWaiting.map(f => f.id), ['niche']);
  const closest = closestMatches(niche, seedFans());
  assert.equal(closest.length, 3);
  assert.ok(['r1', 'r3'].includes(closest[0].fan.id));
});

test('age, age range, meet time and lineup match', () => {
  assert.equal(ageOn('2009-08-28', '2027-08-27'), 17);
  assert.equal(ageOn('2009-08-27', '2027-08-27'), 18);
  assert.equal(ageRange(18), '18–21');
  assert.equal(ageRange(31), '31+');
  assert.equal(meetTime('21:30:00'), '21:00');
  assert.equal(meetTime('00:15'), '23:45');
  const s = seedFans();
  assert.ok(setMatch(s[0], 'ro1', s.slice(0, 3)) > setMatch(s[0], 'us1', s.slice(3)));
});

test('the set itself counts as shared taste', () => {
  const a = fan('a', ['x1', 'x2', 'x3']), b = fan('b', ['y1', 'y2', 'y3']);
  assert.equal(score(a, b), 0);
  assert.ok(score(atEvent(a, 'set'), atEvent(b, 'set')) > 0);
});

test('demo arrivals respect the gender rules', () => {
  const pool = [fan('m1', roRap), fan('m2', roRap), fan('w1', roRap.slice(0, 2), { gender: 'f' }), fan('w2', ['ro1'], { gender: 'f' })];
  assert.deepEqual(pickArrivals(fan('her', roRap, { gender: 'f' }), pool).map(f => f.id), ['w1', 'w2'], 'women first for a woman');
  assert.deepEqual(pickArrivals(fan('wo', roRap, { gender: 'f', womenOnly: true }), pool, 4).map(f => f.id).sort(), ['w1', 'w2']);
  assert.deepEqual(pickArrivals(fan('him', roRap), pool).map(f => f.id), ['m1', 'm2']);
  assert.ok(!pickArrivals(fan('m3', roRap), [fan('wo2', roRap, { gender: 'f', womenOnly: true })]).length, 'never a man with a women-only fan');
});

test('wider taste (past artists, Spotify, genres) nudges the score but counts less than lineup artists', () => {
  const a = fan('a', ['x'], { taste: new Set(['g:Rock', 'past1']) });
  assert.equal(score(a, fan('b', ['y'])), 0, 'no shared taste at all');
  const sameTaste = score(a, fan('c', ['y'], { taste: new Set(['g:Rock', 'past1']) }));
  assert.ok(sameTaste > 0 && sameTaste < MIN_SCORE, 'identical wider taste alone stays under the threshold');
  const b = fan('b2', ['x', 'z'], { taste: new Set(['g:Rock']) });
  assert.ok(score(b, fan('d', ['x'], { taste: new Set(['g:Rock']) })) > score(b, fan('e', ['x'])), 'shared genre ranks higher');
});

test('wider taste from another genre does not pull a fan over the threshold', () => {
  // As loadWorld builds it: lineup picks in artists, past artists and their genres in taste.
  const ro = fan('ro', ['ro1', 'ro2', 'ro3', 'us1'], { taste: new Set(['past-ro', 'g:Romanian rap']) });
  const us = fan('us', ['us1', 'us2', 'us3', 'us4'], { taste: new Set(['past-us', 'g:US rap']) });
  assert.ok(score(ro, us) < MIN_SCORE, 'one shared artist from another genre stays under');
  const usToo = fan('ro2', ['ro1', 'ro2', 'ro3', 'us1'], { taste: new Set(['past-us2', 'g:US rap']) });
  assert.ok(score(usToo, us) > score(ro, us), 'a RO fan who also likes past US rap artists ranks closer');
});

test('a crew stays together only with 2+ yes votes and a majority', () => {
  assert.equal(stays(3, 2), true);
  assert.equal(stays(4, 2), false, 'half is not a majority');
  assert.equal(stays(2, 1), false, 'one yes is not a crew');
  assert.equal(stays(5, 3), true);
});

test('festival passport: past editions count as shared taste, this year does not', () => {
  assert.equal(festivalName('Beach, Please! 2025'), 'Beach, Please!');
  assert.equal(festivalName('NIBIRU 2026 · Center Stage'), 'NIBIRU · Center Stage');
  assert.equal(beenTo('Beach, Please! 2025', 2027), true);
  assert.equal(beenTo('Beach, Please! 2027', 2027), false);
  assert.equal(beenTo('NEBULA X', 2027), false, 'no year, no passport');
  const a = fan('a', ['ro1', 'ro2', 'ro3'], { taste: new Set(['ev:Beach, Please!']) });
  const b = fan('b', ['ro1', 'ro4', 'ro5'], { taste: new Set(['ev:Beach, Please!']) });
  const c = fan('c', ['ro1', 'ro4', 'ro5']);
  assert.ok(score(a, b) > score(a, c), 'both been to Beach, Please! ranks closer');
});

test('Spotify genres map to catalog genres', () => {
  assert.equal(catalogGenre(['romanian hip hop']), 'Romanian rap');
  assert.equal(catalogGenre(['reggaeton', 'latin pop']), 'Latin');
  assert.equal(catalogGenre(['k-pop girl group']), 'K-pop');
  assert.equal(catalogGenre(['uk drill']), 'UK & European rap');
  assert.equal(catalogGenre(['melodic techno']), 'Electronic');
  assert.equal(catalogGenre([]), null, 'Development Mode: no genres, nothing kept');
});

test('hidden fan rating', () => {
  assert.equal(fanRating(0, 0, 0), 50);
  assert.equal(fanRating(3, 1, 0), 60);
  assert.equal(fanRating(0, 0, 4), 0, 'never below 0');
  assert.equal(fanRating(20, 0, 0), 100, 'never above 100');
});
