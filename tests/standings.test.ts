import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getStandingsWithCache,
  parseExcelRowsToStandings,
  resetStandingsCacheForTests,
} from '../netlify/functions/standings.js';

test('parseExcelRowsToStandings parses Sheet2 columns, sorts groups a-h, and sorts entries by rank ascending', () => {
  const rows = [
    ['groupe', 'rank', 'team', 'points', 'total'],
    ['c', 2, 'دور تمهيدي 3', 3, 102],
    ['a', 3, 'BRISTOL', 1, 88],
    ['a', 1, 'دور تمهيدي 1', 6, 145],
    ['a', 2, 'Liverpool', 4, 130],
    ['a', 4, 'دور تمهيدي 2', 0, 74],
    ['b', 1, 'CARDIFF', 9, 200],
    [null, null, null, null, null],
    ['', 1, 'Skipped', 0, 0],
    ['h', 1, 'اولاد زبانة', 7, 160],
  ];

  const groups = parseExcelRowsToStandings(rows);
  assert.deepEqual(
    groups.map((g) => g.groupe),
    ['a', 'b', 'c', 'h'],
  );
  assert.deepEqual(
    groups[0].entries.map((e) => ({ rank: e.rank, team: e.team, points: e.points, total: e.total })),
    [
      { rank: 1, team: 'دور تمهيدي 1', points: 6, total: 145 },
      { rank: 2, team: 'Liverpool', points: 4, total: 130 },
      { rank: 3, team: 'BRISTOL', points: 1, total: 88 },
      { rank: 4, team: 'دور تمهيدي 2', points: 0, total: 74 },
    ],
  );
  assert.equal(groups[0].entries[0].logoUrl, undefined);
  assert.equal(groups[0].entries[1].logoUrl, '/logos/LIVERPOOL.png');
  assert.equal(groups[0].entries[2].logoUrl, '/logos/BRISTOL.PNG');
  assert.equal(groups[1].entries[0].logoUrl, '/logos/CARDIFF.PNG');
  assert.equal(groups[3].entries[0].logoUrl, `/logos/${encodeURIComponent('اولاد زبانة')}.png`);
});

test('parseExcelRowsToStandings handles reordered headers case-insensitively and returns empty array for empty sheet', () => {
  const rows = [
    ['Team', 'Total', 'Groupe', 'Points', 'Rank'],
    ['Ipswich Town', 110, 'B', 5, 2],
    ['Swansea City', 140, 'B', 9, 1],
  ];

  const groups = parseExcelRowsToStandings(rows);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].groupe, 'b');
  assert.equal(groups[0].label, 'B');
  assert.deepEqual(
    groups[0].entries.map((e) => [e.rank, e.team, e.points, e.total]),
    [
      [1, 'Swansea City', 9, 140],
      [2, 'Ipswich Town', 5, 110],
    ],
  );

  assert.deepEqual(parseExcelRowsToStandings([]), []);
  assert.deepEqual(parseExcelRowsToStandings([['groupe', 'rank', 'team', 'points', 'total']]), []);
});

test('getStandingsWithCache caches responses and coalesces concurrent requests', async () => {
  resetStandingsCacheForTests();
  let calls = 0;

  const loader = async () => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 15));
    return { sheetName: 'Sheet2', hasSheet: true, groups: [], updatedAt: 'now' };
  };

  const t0 = 1_000_000;
  const [r1, r2] = await Promise.all([
    getStandingsWithCache(t0, loader),
    getStandingsWithCache(t0, loader),
  ]);

  assert.equal(calls, 1);
  assert.equal(r1.cacheState, 'MISS');
  assert.equal(r2.cacheState, 'MISS');

  const hit = await getStandingsWithCache(Date.now() + 10_000, loader);
  assert.equal(hit.cacheState, 'HIT');
  assert.equal(calls, 1);
});
