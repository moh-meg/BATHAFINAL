import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FPL_EVENT,
  FPL_BOOTSTRAP_CACHE_TTL_MS,
  fetchFplSquadFromApi,
  resetFplCachesForTests,
  resolveActiveGameweekFromBootstrap,
  resolveCurrentFplEventWithCache,
} from '../netlify/lib/fpl.js';
import { handler as currentGameweekHandler } from '../netlify/functions/current-gameweek.js';
import { handler as fplSquadHandler, resolveExcelPointsForEntry } from '../netlify/functions/fpl-squad.js';
import { handler as teamCountsHandler } from '../netlify/functions/team-counts.js';
import {
  fetchCurrentGameweekData,
  fetchFplSquadData,
  fetchTeamCountsData,
  normalizeFplSquadResponse,
  parsePlayersWorkbookRows,
  resetFplClientCachesForTests,
  resolveActiveGameweekFromBootstrapClient,
  resolveExcelManagerPoints,
} from '../src/utils/matchesService.ts';

test('resolveActiveGameweekFromBootstrap prioritizes is_current, then is_next, then highest data_checked, then fallback', () => {
  // 1. is_current wins even if is_next and higher data_checked exist
  assert.equal(
    resolveActiveGameweekFromBootstrap({
      events: [
        { id: 16, is_current: false, is_next: false, data_checked: true },
        { id: 17, is_current: true, is_next: false, data_checked: false },
        { id: 18, is_current: false, is_next: true, data_checked: false },
      ],
    }),
    17,
  );

  // 2. is_next wins when no event is is_current
  assert.equal(
    resolveActiveGameweekFromBootstrap({
      events: [
        { id: 16, is_current: false, is_next: false, data_checked: true },
        { id: 18, is_current: false, is_next: true, data_checked: false },
        { id: 19, is_current: false, is_next: true, data_checked: false },
      ],
    }),
    18,
  );

  // 3. Highest data_checked wins when neither is_current nor is_next is true
  assert.equal(
    resolveActiveGameweekFromBootstrap({
      events: [
        { id: 14, is_current: false, is_next: false, data_checked: true },
        { id: 19, is_current: false, is_next: false, data_checked: true },
        { id: 20, is_current: false, is_next: false, data_checked: false },
      ],
    }),
    19,
  );

  // 4. Empty or invalid events fall back safely
  assert.equal(resolveActiveGameweekFromBootstrap({ events: [] }), DEFAULT_FPL_EVENT);
  assert.equal(resolveActiveGameweekFromBootstrap(null), DEFAULT_FPL_EVENT);
  assert.equal(
    resolveActiveGameweekFromBootstrap({ events: [{ id: 99, is_current: true }] }),
    DEFAULT_FPL_EVENT,
  );

  // Client helper matches exact same priority rules
  assert.equal(
    resolveActiveGameweekFromBootstrapClient({
      events: [
        { id: 21, is_current: false, is_next: true, data_checked: false },
        { id: 20, is_current: false, is_next: false, data_checked: true },
      ],
    }),
    21,
  );
  assert.equal(
    resolveActiveGameweekFromBootstrapClient({
      events: [
        { id: 16, is_current: false, is_next: false, data_checked: true },
        { id: 22, is_current: true, is_next: false, data_checked: false },
      ],
    }),
    22,
  );
});

test('resolveCurrentFplEventWithCache caches for 10 minutes and rolls over after TTL expiry', async () => {
  resetFplCachesForTests();
  let calls = 0;
  let activeGw = 17;

  const mockFetch = async () => {
    calls += 1;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        teams: [],
        elements: [],
        events: [{ id: activeGw, is_current: true, is_next: false, data_checked: false }],
      }),
    };
  };

  const t0 = Date.now();
  const first = await resolveCurrentFplEventWithCache(t0, mockFetch as unknown as typeof fetch);
  assert.equal(first.gameweek, 17);
  assert.equal(first.event, 17);
  assert.equal(first.source, 'fpl');
  assert.equal(calls, 1);

  // Still inside 10-minute TTL window -> cached
  activeGw = 18;
  const second = await resolveCurrentFplEventWithCache(
    t0 + FPL_BOOTSTRAP_CACHE_TTL_MS - 1_000,
    mockFetch as unknown as typeof fetch,
  );
  assert.equal(second.gameweek, 17);
  assert.equal(calls, 1);

  // Past 10-minute TTL window -> re-fetches and switches to GW 18
  const third = await resolveCurrentFplEventWithCache(
    t0 + FPL_BOOTSTRAP_CACHE_TTL_MS + 1_000,
    mockFetch as unknown as typeof fetch,
  );
  assert.equal(third.gameweek, 18);
  assert.equal(calls, 2);
});

test('resolveCurrentFplEventWithCache falls back to DEFAULT_FPL_EVENT when upstream is unreachable', async () => {
  resetFplCachesForTests();
  const res = await resolveCurrentFplEventWithCache(
    20_000_000,
    (async () => {
      throw new Error('Network down');
    }) as unknown as typeof fetch,
  );
  assert.equal(res.gameweek, DEFAULT_FPL_EVENT);
  assert.equal(res.event, DEFAULT_FPL_EVENT);
  assert.equal(res.source, 'fallback');
});

test('fetchFplSquadFromApi auto-resolves event from bootstrap-static when event is omitted', async () => {
  resetFplCachesForTests();
  const requestedUrls: string[] = [];

  const mockFetch = async (url: string) => {
    requestedUrls.push(url);
    if (url.includes('/bootstrap-static/')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          events: [{ id: 19, is_current: true, is_next: false, data_checked: false }],
          teams: [{ id: 1, code: 3, short_name: 'ARS', name: 'Arsenal' }],
          elements: [
            { id: 10, code: 223340, web_name: 'Saka', element_type: 3, team: 1, team_code: 3 },
          ],
        }),
      };
    }
    if (url.includes('/event/19/picks/')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          active_chip: null,
          entry_history: { event: 19, total_points: 1000, points_on_bench: 0, rank: 100 },
          picks: [{ element: 10, position: 1, multiplier: 2, is_captain: true, is_vice_captain: false }],
        }),
      };
    }
    if (url.includes('/event/19/live/')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ elements: [{ id: 10, stats: { total_points: 8, minutes: 90 } }] }),
      };
    }
    if (url.includes('/fixtures/?event=19')) {
      return {
        ok: true,
        status: 200,
        json: async () => [{ team_h: 1, team_a: 2, started: true, finished: true }],
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  const squad = await fetchFplSquadFromApi('122', null, mockFetch as unknown as typeof fetch);
  assert.equal(squad.event, 19);
  assert.ok(requestedUrls.some((u) => u.includes('/entry/122/event/19/picks/')));
  assert.ok(requestedUrls.some((u) => u.includes('/event/19/live/')));
  assert.ok(requestedUrls.some((u) => u.includes('/fixtures/?event=19')));
});

test('Netlify handlers reject invalid explicit event and current-gameweek returns JSON payload', async () => {
  const invalidSquad = await fplSquadHandler({
    queryStringParameters: { entryId: '122', event: '99' },
  });
  assert.equal(invalidSquad.statusCode, 400);
  assert.equal(JSON.parse(invalidSquad.body).errorCode, 'INVALID_EVENT');

  const invalidCounts = await teamCountsHandler({
    queryStringParameters: { event: '0' },
  });
  assert.equal(invalidCounts.statusCode, 400);
  assert.equal(JSON.parse(invalidCounts.body).errorCode, 'INVALID_EVENT');

  resetFplCachesForTests();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      events: [{ id: 24, is_current: true }],
      teams: [],
      elements: [],
    }),
  })) as unknown as typeof fetch;

  try {
    const gwRes = await currentGameweekHandler();
    assert.equal(gwRes.statusCode, 200);
    const body = JSON.parse(gwRes.body);
    assert.equal(body.gameweek, 24);
    assert.equal(body.event, 24);
    assert.equal(body.source, 'fpl');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Client fetchCurrentGameweekData, fetchTeamCountsData, and fetchFplSquadData adopt server gameweek and GW Excel columns', async () => {
  resetFplClientCachesForTests();

  // 1. fetchCurrentGameweekData caches for 10 min
  let gwCalls = 0;
  const gwRes = await fetchCurrentGameweekData(
    ['/api/current-gameweek'],
    async () => {
      gwCalls += 1;
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({ gameweek: 23, event: 23, source: 'fpl', updatedAt: 'now' }),
      };
    },
    { nowMs: 50_000 },
  );
  assert.equal(gwRes.gameweek, 23);
  assert.equal(gwRes.source, 'api');
  assert.equal(gwCalls, 1);

  const gwCached = await fetchCurrentGameweekData(
    ['/api/current-gameweek'],
    async () => {
      gwCalls += 1;
      return { ok: false, status: 500 };
    },
    { nowMs: 50_000 + 60_000 },
  );
  assert.equal(gwCached.gameweek, 23);
  assert.equal(gwCalls, 1);

  // 2. fetchTeamCountsData omits event when null and adopts server gameweek
  const countsRes = await fetchTeamCountsData(
    [{ id: 'p1', teamName: 'Arsenal', playerName: 'Ali', playerId: '122', playerScore: 10 }],
    null,
    ['/.netlify/functions/team-counts'],
    async (url) => {
      assert.equal(url, '/.netlify/functions/team-counts');
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        text: async () =>
          JSON.stringify({
            event: 23,
            gameweek: 23,
            teams: { Arsenal: { total: 12, played: 5, playing: 4, remaining: 3 } },
          }),
      };
    },
    false,
  );
  assert.equal(countsRes.event, 23);
  assert.equal(countsRes.gameweek, 23);

  // 3. Multi-GW Excel parsing + exact/closest fallback
  const multiGwPlayers = parsePlayersWorkbookRows(
    [
      ['team', 'player name', 'id', 'points', 'GW15', 'GW 16'],
      ['Arsenal', 'Ali', 122, 40, 55, 72],
    ],
    16,
  );
  assert.equal(multiGwPlayers[0].playerScore, 72);
  assert.deepEqual(multiGwPlayers[0].scoresByEvent, { 15: 55, 16: 72 });
  assert.equal(resolveExcelManagerPoints({ entryId: '122', players: multiGwPlayers, event: 15 }), 55);
  assert.equal(resolveExcelManagerPoints({ entryId: '122', players: multiGwPlayers, event: 18 }), 72);
  assert.equal(resolveExcelPointsForEntry('122', multiGwPlayers, 15), 55);
  assert.equal(resolveExcelPointsForEntry('122', multiGwPlayers, 18), 72);

  // 4. normalizeFplSquadResponse & fetchFplSquadData adopt server gameweek and match GW Excel points
  const normalized = normalizeFplSquadResponse({
    entryId: '122',
    gameweek: 16,
    activeChip: null,
    eventPoints: 0,
    startingXI: [
      { elementId: 10, webName: 'Saka', elementType: 3, position: 1, multiplier: 2, isCaptain: true, points: 10 },
    ],
    bench: [],
  });
  assert.equal(normalized?.event, 16);
  assert.equal(normalized?.gameweek, 16);

  const squadRes = await fetchFplSquadData(
    '122',
    null,
    ['/.netlify/functions/fpl-squad'],
    async (url) => {
      assert.equal(url, '/.netlify/functions/fpl-squad?entryId=122');
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        text: async () =>
          JSON.stringify({
            entryId: '122',
            event: 16,
            gameweek: 16,
            activeChip: null,
            eventPoints: 0,
            startingXI: [
              { elementId: 10, webName: 'Saka', elementType: 3, position: 1, multiplier: 2, isCaptain: true, points: 10 },
            ],
            bench: [],
          }),
      };
    },
    false,
    { players: multiGwPlayers },
  );
  assert.equal(squadRes.squad?.event, 16);
  assert.equal(squadRes.squad?.eventPoints, 72);
});
