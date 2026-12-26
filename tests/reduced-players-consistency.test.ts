import test from 'node:test';
import assert from 'node:assert/strict';
import {
  accumulateSquadPlayerBuckets,
  computeSquadPlayCounts,
  reconcileTeamPlayerBucketMaps,
  resolvePlayerFixtureBucketStatus,
} from '../netlify/lib/fpl.js';
import {
  accumulateSquadPlayerBucketsClient,
  computeReducedPlayersBetweenTeams,
  computeSquadPlayCounts as computeSquadPlayCountsClient,
  reconcileTeamPlayerBucketMapsClient,
  resetFplClientCachesForTests,
  resolveMatchReducedPlayersData,
  resolvePlayerFixtureBucketStatusClient,
} from '../src/utils/matchesService.ts';
import { sumReducedEntryWeights } from '../src/components/ReducedPlayersModal.tsx';

test('resolvePlayerFixtureBucketStatus matches between computeSquadPlayCounts and accumulateSquadPlayerBuckets on server and client', () => {
  const mkPlayer = (
    elementId: number,
    webName: string,
    overrides: Partial<{
      position: number;
      multiplier: number;
      isCaptain: boolean;
      isViceCaptain: boolean;
      fixtureStatus: 'finished' | 'live' | 'upcoming';
      hasStarted: boolean;
      minutes: number;
    }> = {},
  ) => ({
    elementId,
    code: null,
    webName,
    elementType: 3,
    positionLabel: 'MID' as const,
    teamShortName: 'ARS',
    photoUrl: '',
    position: 1,
    multiplier: 1,
    isCaptain: false,
    isViceCaptain: false,
    points: 0,
    ...overrides,
  });

  // Missing fixtureStatus with hasStarted=true / minutes=45 must classify as 'live' in BOTH counts & buckets
  const startedPlayer = mkPlayer(101, 'Saka', { hasStarted: true, minutes: 45 });
  assert.equal(resolvePlayerFixtureBucketStatus(startedPlayer), 'live');
  assert.equal(resolvePlayerFixtureBucketStatusClient(startedPlayer), 'live');

  // Missing fixtureStatus with hasStarted=false and minutes=0 must classify as 'upcoming' in BOTH
  const upcomingPlayer = mkPlayer(102, 'Palmer', { hasStarted: false, minutes: 0 });
  assert.equal(resolvePlayerFixtureBucketStatus(upcomingPlayer), 'upcoming');
  assert.equal(resolvePlayerFixtureBucketStatusClient(upcomingPlayer), 'upcoming');

  const squad = {
    entryId: '500',
    event: 15,
    activeChip: null,
    eventPoints: 0,
    totalPoints: null,
    pointsOnBench: null,
    rank: null,
    startingXI: [
      { ...startedPlayer, position: 1, isCaptain: true, multiplier: 2 },
      { ...upcomingPlayer, position: 2, multiplier: 1 },
      mkPlayer(103, 'Raya', { position: 3, fixtureStatus: 'finished', multiplier: 1 }),
    ],
    bench: [mkPlayer(104, 'Watkins', { position: 12, fixtureStatus: 'upcoming', multiplier: 0 })],
    updatedAt: '',
  };

  const serverCounts = computeSquadPlayCounts(squad);
  const clientCounts = computeSquadPlayCountsClient(squad);
  assert.deepEqual(serverCounts, clientCounts);
  assert.deepEqual(
    { played: serverCounts.played, playing: serverCounts.playing, remaining: serverCounts.remaining, total: serverCounts.total },
    { played: 1, playing: 2, remaining: 1, total: 4 },
  );

  const serverBuckets = accumulateSquadPlayerBuckets(squad, 1);
  const clientBuckets = accumulateSquadPlayerBucketsClient(squad, 1);
  const serverLiveSum = Array.from(serverBuckets.liveMap.values()).reduce((s, i) => s + i.count, 0);
  const serverUpcomingSum = Array.from(serverBuckets.upcomingMap.values()).reduce((s, i) => s + i.count, 0);
  const clientLiveSum = Array.from(clientBuckets.liveMap.values()).reduce((s, i) => s + i.count, 0);
  const clientUpcomingSum = Array.from(clientBuckets.upcomingMap.values()).reduce((s, i) => s + i.count, 0);

  assert.equal(serverLiveSum, serverCounts.playing);
  assert.equal(serverUpcomingSum, serverCounts.remaining);
  assert.equal(clientLiveSum, clientCounts.playing);
  assert.equal(clientUpcomingSum, clientCounts.remaining);
});

test('reconcileTeamPlayerBucketMaps prevents a player from appearing in both live and upcoming buckets', () => {
  const liveMap = new Map([['411', { elementId: 411, webName: 'Haaland', count: 2 }]]);
  const upcomingMap = new Map([
    ['411', { elementId: 411, webName: 'Haaland', count: 3 }],
    ['15', { elementId: 15, webName: 'Palmer', count: 1 }],
  ]);

  const serverRec = reconcileTeamPlayerBucketMaps(liveMap, upcomingMap);
  assert.equal(serverRec.promotedWeight, 3);
  assert.equal(liveMap.get('411')?.count, 5);
  assert.equal(upcomingMap.has('411'), false);
  assert.equal(upcomingMap.get('15')?.count, 1);

  const clientLive = new Map([['411', { elementId: 411, webName: 'Haaland', count: 1 }]]);
  const clientUpcoming = new Map([['411', { elementId: 411, webName: 'Haaland', count: 2 }]]);
  const clientRec = reconcileTeamPlayerBucketMapsClient(clientLive, clientUpcoming);
  assert.equal(clientRec.promotedWeight, 2);
  assert.equal(clientLive.get('411')?.count, 3);
  assert.equal(clientUpcoming.has('411'), false);
});

test('computeReducedPlayersBetweenTeams promotes cross-side stale upcoming to live and unifies IDs/codes/names', () => {
  const comparison = computeReducedPlayersBetweenTeams(
    {
      live: [
        { elementId: 411, code: 223094, webName: 'Haaland', count: 5 },
      ],
      upcoming: [
        // Stale duplicate for Haaland on Home side must merge into live
        { elementId: 411, code: 223094, webName: 'Haaland', count: 1 },
        // Missing elementId, matching Away code 244851 (Palmer)
        { elementId: 0, code: 244851, webName: 'Palmer', count: 2 },
      ],
    },
    {
      live: [
        // Missing elementId, matching Home Haaland via code
        { elementId: 0, code: 223094, webName: 'Haaland', count: 2 },
      ],
      upcoming: [
        // Stale upcoming Haaland on Away side must move to live before subtracting!
        { elementId: 411, code: 223094, webName: 'Haaland', count: 1 },
        { elementId: 15, code: 244851, webName: 'Palmer', count: 2 },
        { elementId: 154, webName: 'Saka', count: 3 },
      ],
    },
  );

  // Haaland: Home (5+1=6) vs Away (2+1=3) -> Home live Haaland *3; NEVER in upcoming!
  assert.deepEqual(
    comparison.home.live.map((e) => e.displayLabel),
    ['Haaland *3'],
  );
  assert.equal(
    comparison.home.upcoming.some((e) => e.webName === 'Haaland'),
    false,
  );
  assert.equal(
    comparison.away.upcoming.some((e) => e.webName === 'Haaland'),
    false,
  );

  // Palmer: Home (code 244851, count 2) vs Away (elementId 15, code 244851, count 2) -> fully cancelled!
  assert.equal(
    comparison.home.upcoming.some((e) => e.webName === 'Palmer'),
    false,
  );
  assert.equal(
    comparison.away.upcoming.some((e) => e.webName === 'Palmer'),
    false,
  );

  // Away upcoming only has Saka *3
  assert.deepEqual(
    comparison.away.upcoming.map((e) => e.displayLabel),
    ['Saka *3'],
  );

  // Badge helper sums diff values (NOT row count)
  assert.equal(
    sumReducedEntryWeights([
      { key: '411', elementId: 411, webName: 'Haaland', count: 4, displayLabel: 'Haaland *4' },
      { key: '154', elementId: 154, webName: 'Saka', count: 2, displayLabel: 'Saka *2' },
    ]),
    6,
  );
  assert.equal(sumReducedEntryWeights([]), 0);
});

test('resolveMatchReducedPlayersData returns consistent debugSummary and guards against stale-event squads', async () => {
  resetFplClientCachesForTests();

  const mkPlayer = (
    elementId: number,
    webName: string,
    position: number,
    fixtureStatus: 'finished' | 'live' | 'upcoming',
    isCaptain = false,
    multiplier = position <= 11 ? 1 : 0,
  ) => ({
    elementId,
    code: null,
    webName,
    elementType: 3,
    positionLabel: 'MID' as const,
    teamShortName: 'ARS',
    photoUrl: '',
    position,
    multiplier,
    isCaptain,
    isViceCaptain: false,
    fixtureStatus,
    hasStarted: fixtureStatus !== 'upcoming',
    points: 0,
  });

  const existingSquads = new Map([
    [
      '101',
      {
        entryId: '101',
        event: 15,
        activeChip: '3xc',
        eventPoints: 0,
        totalPoints: null,
        pointsOnBench: null,
        rank: null,
        startingXI: [
          mkPlayer(411, 'Haaland', 1, 'live', true, 3),
          mkPlayer(15, 'Palmer', 2, 'upcoming', false, 1),
        ],
        bench: [mkPlayer(304, 'Watkins', 12, 'upcoming', false, 0)],
        updatedAt: '',
      },
    ],
    [
      '202',
      {
        entryId: '202',
        event: 15,
        activeChip: 'bboost',
        eventPoints: 0,
        totalPoints: null,
        pointsOnBench: null,
        rank: null,
        startingXI: [mkPlayer(411, 'Haaland', 1, 'live', false, 1)],
        bench: [mkPlayer(154, 'Saka', 12, 'upcoming', false, 1)],
        updatedAt: '',
      },
    ],
  ]);

  const res = await resolveMatchReducedPlayersData({
    match: {
      id: 'm1',
      stage: 'الدور التمهيدي',
      homeTeam: { id: 'h', name: 'BRISTOL', shortName: 'BRI', primaryColor: '#f00', secondaryColor: '#fff' },
      awayTeam: { id: 'a', name: 'WATFORD', shortName: 'WAT', primaryColor: '#00f', secondaryColor: '#fff' },
      homeScore: 10,
      awayScore: 12,
      status: 'live',
    },
    players: [
      { id: 'p1', teamName: 'BRISTOL', playerName: 'Home1', playerId: '101', playerScore: 10 },
      { id: 'p2', teamName: 'WATFORD', playerName: 'Away1', playerId: '202', playerScore: 12 },
    ],
    event: 15,
    existingSquadsByEntryId: existingSquads,
    enablePreviewFallback: false,
  });

  // Home Haaland 3 vs Away Haaland 1 -> Home live Haaland *2 (badge 2)
  assert.equal(sumReducedEntryWeights(res.comparison.home.live), 2);
  // Home Palmer 1 vs Away Saka 1 -> Home upcoming Palmer *1 (badge 1), Away upcoming Saka *1 (badge 1)
  assert.equal(sumReducedEntryWeights(res.comparison.home.upcoming), 1);
  assert.equal(sumReducedEntryWeights(res.comparison.away.upcoming), 1);

  assert.ok(res.debugSummary);
  assert.deepEqual(res.debugSummary?.home.rawSlots, { live: 1, upcoming: 1 });
  assert.deepEqual(res.debugSummary?.home.weightedBuckets, { live: 3, upcoming: 1 });
  assert.deepEqual(res.debugSummary?.home.reducedBadges, { live: 2, upcoming: 1 });
  assert.equal(res.debugSummary?.home.mismatchWarning, null);
  assert.equal(res.debugSummary?.away.mismatchWarning, null);
});
