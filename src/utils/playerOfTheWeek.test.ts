import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayerItem } from '../types/match';
import {
  buildCompetitionBestEleven433,
  buildCompetitionPlayerPhotoCandidates,
  computePlayerOfTheWeek,
  normalizeExcelPlayerPosition,
} from './playerOfTheWeek';

function makePlayer(overrides: Partial<PlayerItem> & Pick<PlayerItem, 'id' | 'teamName' | 'playerName' | 'playerId'>): PlayerItem {
  return {
    playerScore: null,
    ...overrides,
  };
}

test('returns empty summary when no players have positive scores', () => {
  const players: PlayerItem[] = [
    makePlayer({ id: '1', teamName: 'Arsenal', playerName: 'Ali', playerId: '101', playerScore: 0 }),
    makePlayer({ id: '2', teamName: 'Chelsea', playerName: 'Sami', playerId: '102', playerScore: null }),
  ];

  const summary = computePlayerOfTheWeek(players, 15);
  assert.equal(summary.gameweek, 15);
  assert.equal(summary.winners.length, 0);
  assert.equal(summary.topPlayers.length, 0);
  assert.equal(summary.topScore, null);
  assert.equal(summary.averageScore, null);
  assert.equal(summary.scoredPlayerCount, 0);
  assert.equal(summary.totalPlayerCount, 2);
});

test('selects single winner and computes accurate average score', () => {
  const players: PlayerItem[] = [
    makePlayer({ id: '1', teamName: 'BOLTON', playerName: 'abdo kh', playerId: '2362292', playerScore: 108 }),
    makePlayer({ id: '2', teamName: 'MILLWAL', playerName: 'asli yahia', playerId: '2269123', playerScore: 100 }),
    makePlayer({ id: '3', teamName: 'WEST HAM', playerName: 'YahiaK', playerId: '1344618', playerScore: 86 }),
    makePlayer({ id: '4', teamName: 'Arsenal', playerName: 'Inactive', playerId: '999', playerScore: 0 }),
  ];

  const summary = computePlayerOfTheWeek(players, 15, 10);
  assert.equal(summary.winners.length, 1);
  assert.equal(summary.winners[0].player.playerName, 'abdo kh');
  assert.equal(summary.winners[0].rank, 1);
  assert.equal(summary.winners[0].score, 108);
  assert.equal(summary.topScore, 108);
  assert.equal(summary.scoredPlayerCount, 3);
  assert.equal(summary.totalPlayerCount, 4);
  assert.equal(summary.averageScore, 98);
});

test('handles co-winners and uses standard competition ranking for ties', () => {
  const players: PlayerItem[] = [
    makePlayer({ id: '1', teamName: 'Liverpool', playerName: 'Walid', playerId: '1', playerScore: 95 }),
    makePlayer({ id: '2', teamName: 'BOLTON', playerName: 'Abdo', playerId: '2', playerScore: 95 }),
    makePlayer({ id: '3', teamName: 'MILLWAL', playerName: 'Bilal', playerId: '3', playerScore: 80 }),
    makePlayer({ id: '4', teamName: 'WATFORD', playerName: 'Smik', playerId: '4', playerScore: 80 }),
    makePlayer({ id: '5', teamName: 'WEST HAM', playerName: 'Diffa', playerId: '5', playerScore: 70 }),
  ];

  const summary = computePlayerOfTheWeek(players, 15, 3);
  assert.equal(summary.winners.length, 2);
  assert.deepEqual(
    summary.winners.map((w) => [w.rank, w.player.teamName, w.player.playerName]),
    [
      [1, 'BOLTON', 'Abdo'],
      [1, 'Liverpool', 'Walid'],
    ],
  );
  // Cutoff at index 2 has score 80, so both tied players at score 80 are kept
  assert.deepEqual(
    summary.topPlayers.map((item) => [item.rank, item.player.playerName, item.score]),
    [
      [1, 'Abdo', 95],
      [1, 'Walid', 95],
      [3, 'Bilal', 80],
      [3, 'Smik', 80],
    ],
  );
});

test('prefers scoresByEvent for the requested gameweek with fallback', () => {
  const players: PlayerItem[] = [
    makePlayer({
      id: '1',
      teamName: 'BOLTON',
      playerName: 'Player A',
      playerId: '1',
      playerScore: 100,
      scoresByEvent: { 14: 60, 15: 92 },
    }),
    makePlayer({
      id: '2',
      teamName: 'MILLWAL',
      playerName: 'Player B',
      playerId: '2',
      playerScore: 70,
      scoresByEvent: { 14: 99, 15: 75 },
    }),
  ];

  const gw14 = computePlayerOfTheWeek(players, 14);
  assert.equal(gw14.winners[0].player.playerName, 'Player B');
  assert.equal(gw14.winners[0].score, 99);

  const gw15 = computePlayerOfTheWeek(players, 15);
  assert.equal(gw15.winners[0].player.playerName, 'Player A');
  assert.equal(gw15.winners[0].score, 92);
});

test('normalizeExcelPlayerPosition handles English and Arabic position variants', () => {
  assert.equal(normalizeExcelPlayerPosition('GK'), 'GKP');
  assert.equal(normalizeExcelPlayerPosition('حارس مرمى'), 'GKP');
  assert.equal(normalizeExcelPlayerPosition('def'), 'DEF');
  assert.equal(normalizeExcelPlayerPosition('مدافع'), 'DEF');
  assert.equal(normalizeExcelPlayerPosition('midfielder'), 'MID');
  assert.equal(normalizeExcelPlayerPosition('وسط'), 'MID');
  assert.equal(normalizeExcelPlayerPosition('ST'), 'FWD');
  assert.equal(normalizeExcelPlayerPosition('مهاجم'), 'FWD');
  assert.equal(normalizeExcelPlayerPosition('unknown'), null);
  assert.equal(normalizeExcelPlayerPosition(null), null);
});

test('buildCompetitionPlayerPhotoCandidates prioritizes local .png custom-players before team logo', () => {
  const candidates = buildCompetitionPlayerPhotoCandidates('Abdo Kh', 'BOLTON');
  assert.ok(candidates.length >= 2);
  assert.equal(candidates[0], `/custom-players/${encodeURIComponent('Abdo Kh')}.png`);
  assert.equal(candidates[1], `/custom-players/${encodeURIComponent('abdo kh')}.png`);
  const logoCandidate = candidates[candidates.length - 1];
  assert.ok(logoCandidate.startsWith('/logos/'));
  for (const url of candidates.slice(0, -1)) {
    assert.ok(url.startsWith('/custom-players/') && url.endsWith('.png'));
  }
});

test('buildCompetitionBestEleven433 respects explicit Excel positions first', () => {
  const players: PlayerItem[] = [
    makePlayer({ id: 'gk1', teamName: 'BOLTON', playerName: 'GK One', playerId: '1', playerScore: 60, position: 'GKP' }),
    makePlayer({ id: 'gk2', teamName: 'BOLTON', playerName: 'GK Two', playerId: '2', playerScore: 55, position: 'حارس' }),
    makePlayer({ id: 'd1', teamName: 'BOLTON', playerName: 'DEF 1', playerId: '3', playerScore: 70, position: 'DEF' }),
    makePlayer({ id: 'd2', teamName: 'BOLTON', playerName: 'DEF 2', playerId: '4', playerScore: 68, position: 'مدافع' }),
    makePlayer({ id: 'd3', teamName: 'BOLTON', playerName: 'DEF 3', playerId: '5', playerScore: 66, position: 'DF' }),
    makePlayer({ id: 'd4', teamName: 'BOLTON', playerName: 'DEF 4', playerId: '6', playerScore: 64, position: 'defender' }),
    makePlayer({ id: 'd5', teamName: 'BOLTON', playerName: 'DEF 5', playerId: '7', playerScore: 50, position: 'DEF' }),
    makePlayer({ id: 'm1', teamName: 'BOLTON', playerName: 'MID 1', playerId: '8', playerScore: 80, position: 'MID' }),
    makePlayer({ id: 'm2', teamName: 'BOLTON', playerName: 'MID 2', playerId: '9', playerScore: 78, position: 'وسط' }),
    makePlayer({ id: 'm3', teamName: 'BOLTON', playerName: 'MID 3', playerId: '10', playerScore: 76, position: 'MF' }),
    makePlayer({ id: 'm4', teamName: 'BOLTON', playerName: 'MID 4', playerId: '11', playerScore: 40, position: 'MID' }),
    makePlayer({ id: 'f1', teamName: 'BOLTON', playerName: 'FWD 1', playerId: '12', playerScore: 95, position: 'FWD' }),
    makePlayer({ id: 'f2', teamName: 'BOLTON', playerName: 'FWD 2', playerId: '13', playerScore: 90, position: 'مهاجم' }),
    makePlayer({ id: 'f3', teamName: 'BOLTON', playerName: 'FWD 3', playerId: '14', playerScore: 85, position: 'ST' }),
  ];

  const xi = buildCompetitionBestEleven433(players, 15);
  assert.equal(xi.hasExplicitPositions, true);
  assert.equal(xi.gkp.length, 1);
  assert.equal(xi.def.length, 4);
  assert.equal(xi.mid.length, 3);
  assert.equal(xi.fwd.length, 3);
  assert.equal(xi.gkp[0].player.playerName, 'GK One');
  assert.deepEqual(xi.fwd.map((s) => s.player.playerName), ['FWD 1', 'FWD 2', 'FWD 3']);
  assert.equal(xi.totalPoints, 60 + 70 + 68 + 66 + 64 + 80 + 78 + 76 + 95 + 90 + 85);
});

test('buildCompetitionBestEleven433 fills 4-3-3 in FWD -> MID -> DEF -> GKP order when Excel has no position column', () => {
  const players: PlayerItem[] = Array.from({ length: 13 }, (_, idx) =>
    makePlayer({
      id: `p-${idx}`,
      teamName: 'BOLTON',
      playerName: `Player ${idx + 1}`,
      playerId: String(100 + idx),
      playerScore: 100 - idx,
    }),
  );

  const xi = buildCompetitionBestEleven433(players, 15);
  assert.equal(xi.hasExplicitPositions, false);
  assert.deepEqual(xi.fwd.map((s) => s.score), [100, 99, 98]);
  assert.deepEqual(xi.mid.map((s) => s.score), [97, 96, 95]);
  assert.deepEqual(xi.def.map((s) => s.score), [94, 93, 92, 91]);
  assert.deepEqual(xi.gkp.map((s) => s.score), [90]);
  assert.equal(xi.totalPoints, 100 + 99 + 98 + 97 + 96 + 95 + 94 + 93 + 92 + 91 + 90);
});
