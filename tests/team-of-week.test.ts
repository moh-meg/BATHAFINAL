import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseSheet3VisibilityGate,
  resolveTeamOfWeekPayload,
} from '../netlify/functions/team-of-week.js';

test('parseSheet3VisibilityGate requires both team of week and player of week to equal yes (case-insensitive, trimmed)', () => {
  assert.deepEqual(parseSheet3VisibilityGate(null), {
    hasSheet: false,
    teamOfWeekEnabled: false,
    playerOfWeekEnabled: false,
    isVisible: false,
  });

  assert.deepEqual(
    parseSheet3VisibilityGate([
      ['Metric', 'Show'],
      ['  Team Of Week  ', ' YES '],
      ['PLAYER OF WEEK', 'yes'],
    ]),
    {
      hasSheet: true,
      teamOfWeekEnabled: true,
      playerOfWeekEnabled: true,
      isVisible: true,
    },
  );

  assert.equal(
    parseSheet3VisibilityGate([
      ['team of week', 'yes'],
      ['player of week', 'no'],
    ]).isVisible,
    false,
  );

  assert.equal(
    parseSheet3VisibilityGate([
      ['team of week', 'no'],
      ['player of week', 'yes'],
    ]).isVisible,
    false,
  );

  assert.equal(
    parseSheet3VisibilityGate([
      ['team of week', 'yes'],
      ['player of week', ''],
    ]).isVisible,
    false,
  );

  assert.equal(
    parseSheet3VisibilityGate([['team of week', 'yes']]).isVisible,
    false,
  );

  assert.equal(
    parseSheet3VisibilityGate([
      ['team of week', 'true'],
      ['player of week', 'yes'],
    ]).isVisible,
    false,
  );
});

test('resolveTeamOfWeekPayload returns gated source when Sheet3 gate is closed', async () => {
  const { payload } = await resolveTeamOfWeekPayload('15', {
    loadVisibility: async () => ({
      cacheState: 'MISS',
      payload: {
        hasSheet: true,
        teamOfWeekEnabled: true,
        playerOfWeekEnabled: false,
        isVisible: false,
      },
    }),
    resolveEvent: async () => ({ gameweek: 15 }),
  });

  assert.equal(payload.visibility.isVisible, false);
  assert.equal(payload.source, 'gated');
  assert.equal(payload.players.gkp.length, 0);
  assert.equal(payload.players.def.length, 0);
  assert.equal(payload.players.mid.length, 0);
  assert.equal(payload.players.fwd.length, 0);
  assert.equal(payload.totalPoints, 0);
});

test('resolveTeamOfWeekPayload returns excel source with empty FPL player lists when Sheet3 gate is open', async () => {
  const { payload } = await resolveTeamOfWeekPayload('15', {
    loadVisibility: async () => ({
      cacheState: 'HIT',
      payload: {
        hasSheet: true,
        teamOfWeekEnabled: true,
        playerOfWeekEnabled: true,
        isVisible: true,
      },
    }),
    resolveEvent: async () => ({ gameweek: 15 }),
  });

  assert.equal(payload.gameweek, 15);
  assert.equal(payload.formation, '4-3-3');
  assert.equal(payload.visibility.isVisible, true);
  assert.equal(payload.source, 'excel');
  assert.deepEqual(payload.players, { gkp: [], def: [], mid: [], fwd: [] });
  assert.equal(payload.totalPoints, 0);
});
