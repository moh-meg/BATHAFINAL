import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  DEFAULT_FPL_EVENT,
  DEFAULT_MATCHES,
  accumulateSquadPlayerBucketsClient,
  aggregateTeamCountsFromSquads,
  aggregateTeamPlayerBucketsFromSquads,
  applyExcelPointsToSquad,
  assembleFplSquadClient,
  buildFplBootstrapLookupClient,
  buildFplLivePointsMapClient,
  buildFplLiveStatsMapClient,
  buildFplPlayerPhotoCandidates,
  buildFplTeamCodeMapClient,
  buildFplTeamShortMapClient,
  buildTeamBadgeUrls,
  buildTeamFixtureLookupClient,
  computeReducedPlayersBetweenTeams,
  computeSquadPlayCounts,
  fetchFplSquadData,
  fetchMatchesData,
  fetchPlayersData,
  fetchStandingsData,
  fetchTeamCountsData,
  formatMatchScore,
  formatMatchStatusLabel,
  formatPlayerScore,
  getClubKitColors,
  getNextHeadshotCandidateIndex,
  getPlayerFallbackInitials,
  getPlayersForTeam,
  getTeamCountsForTeam,
  getTeamPlayerBucketsForTeam,
  hasPkZipSignature,
  isArabicText,
  isPreliminaryRoundTour,
  isValidFplEntryId,
  normalizeMatchesResponse,
  normalizeStandingsResponse,
  normalizeTeamCountsResponse,
  normalizeTeamPlayerBucketsResponse,
  parsePlayersWorkbookRows,
  parseStandingsWorkbookRows,
  parseWorkbookRows,
  resetFplClientCachesForTests,
  resolveBucketPlayerIdentityClient,
  resolveExcelManagerPoints,
  resolveMatchReducedPlayersData,
  sumSquadPlayCountsList,
  resolveFplPlayerPhotoUrl,
  resolvePlayerHeadshotCandidates,
  resolveTeamLogoUrl,
} from './matchesService';

test('resolveTeamLogoUrl encodes Arabic team names and resolves exact case-insensitive English logo filenames', () => {
  assert.equal(
    resolveTeamLogoUrl('  اولاد الدليل  '),
    `/logos/${encodeURIComponent('اولاد الدليل.png')}`,
  );
  assert.equal(
    resolveTeamLogoUrl('بني مزاب'),
    `/logos/${encodeURIComponent('بني مزاب.png')}`,
  );
  assert.equal(resolveTeamLogoUrl('BRISTOL '), '/logos/BRISTOL.PNG');
  assert.equal(resolveTeamLogoUrl('Liverpool'), '/logos/LIVERPOOL.png');
  assert.equal(resolveTeamLogoUrl('WEST HAM'), `/logos/${encodeURIComponent('west ham.png')}`);
});

test('formatMatchScore formats numeric scores including 0 and defaults upcoming matches to dash', () => {
  assert.equal(formatMatchScore(2, 1), '2 - 1');
  assert.equal(formatMatchScore(0, 0), '0 - 0');
  assert.equal(formatMatchScore(2, 0), '2 - 0');
  assert.equal(formatMatchScore(null, null), '-');
  assert.equal(formatMatchScore(2, null), '-');
  assert.equal(formatMatchScore(undefined, 1), '-');
});

test('DEFAULT_MATCHES include /logos/ asset paths and FINAL!! / 3RD PLACE MATCH headers', () => {
  assert.equal(DEFAULT_MATCHES[0].stage, 'FINAL!!');
  assert.equal(DEFAULT_MATCHES[1].stage, '3RD PLACE MATCH');
  for (const match of DEFAULT_MATCHES) {
    assert.ok(match.homeTeam.logoUrl?.startsWith('/logos/'));
    assert.ok(match.awayTeam.logoUrl?.startsWith('/logos/'));
  }
});

test('formatMatchStatusLabel formats live, finished, and upcoming states cleanly', () => {
  const base = DEFAULT_MATCHES[0];
  assert.equal(formatMatchStatusLabel(base), 'À VENIR');
  assert.equal(formatMatchStatusLabel({ ...base, kickoffTime: '20:00' }), '20:00');
  assert.equal(
    formatMatchStatusLabel({ ...base, status: 'live', kickoffTime: "68'" }),
    "EN DIRECT · 68'",
  );
  assert.equal(formatMatchStatusLabel({ ...base, status: 'finished' }), 'TERMINÉ');
});

test('normalizeMatchesResponse accepts both array and { matches } payloads and preserves stage labels', () => {
  const samplePayload = {
    matches: [
      {
        id: 'qf-1',
        stage: 'الدور التمهيدي',
        homeTeam: { id: 'a', name: 'BRISTOL', shortName: 'BRS' },
        awayTeam: { id: 'b', name: 'SWANSEA CITY', shortName: 'SWA' },
        homeScore: 0,
        awayScore: 2,
        status: 'finished',
      },
    ],
  };

  const normalized = normalizeMatchesResponse(samplePayload);
  assert.ok(normalized);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].stage, 'الدور التمهيدي');
  assert.equal(normalized[0].homeScore, 0);
  assert.equal(normalized[0].awayScore, 2);

  assert.deepEqual(normalizeMatchesResponse({ matches: [] }), []);
  assert.equal(normalizeMatchesResponse('invalid'), null);
});

test('parseWorkbookRows filters strictly to الدور التمهيدي (Column E tour) and handles real Excel buffers', () => {
  const rows = [
    ['team 1', 'score 1', 'score 2', 'team 2', 'tour'],
    ['BRISTOL ', 2, 0, 'SWANSEA CITY', 'الدور التمهيدي'],
    ['CARDIFF ', 1, 1, 'Liverpool', 'دور المجموعات'],
    ['WATFORD ', 0, 0, 'MIDDLESBROUGH', '  الدور التمهيدي '],
    ['BOLTON ', 3, 2, 'WEST HAM', ''],
  ];
  const parsed = parseWorkbookRows(rows);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].homeTeam.name, 'BRISTOL');
  assert.equal(parsed[0].stage, 'الدور التمهيدي');
  assert.equal(parsed[0].homeTeam.logoUrl, '/logos/BRISTOL.PNG');
  assert.equal(parsed[1].homeTeam.name, 'WATFORD');
  assert.equal(parsed[1].homeTeam.logoUrl, '/logos/Watford.png');
  assert.equal(formatMatchScore(parsed[0].homeScore, parsed[0].awayScore), '2 - 0');
  assert.equal(isPreliminaryRoundTour('الدور التمهيدي'), true);
  assert.equal(isPreliminaryRoundTour('دور المجموعات'), false);

  assert.equal(hasPkZipSignature(new Uint8Array([0x50, 0x4b, 0x03, 0x04])), true);
  assert.equal(hasPkZipSignature(new Uint8Array([0x3c, 0x21, 0x64, 0x6f])), false);
});

test('fetchMatchesData falls back to browser OneDrive .xlsx when Netlify endpoint returns 404, then DEFAULT_MATCHES on failure', async () => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['team 1', 'score 1', 'score 2', 'team 2', 'tour'],
    ['اولاد زبانة ', 0, 0, 'اولاد الدليل', 'الدور التمهيدي'],
    ['بني مزاب ', 1, 2, 'اولاد الزيبان', 'ربع النهائي'],
  ]);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const xlsxUint8 = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

  const excelFallbackResult = await fetchMatchesData(
    ['/.netlify/functions/matches'],
    async (url) => {
      if (url === '/.netlify/functions/matches') {
        return { ok: false };
      }
      return {
        ok: true,
        headers: { get: () => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
        arrayBuffer: async () => xlsxUint8,
      };
    },
    ['https://onedrive.live.com/mock.xlsx'],
  );

  assert.equal(excelFallbackResult.source, 'api');
  assert.equal(excelFallbackResult.matches.length, 1);
  assert.equal(excelFallbackResult.matches[0].homeScore, 0);
  assert.equal(excelFallbackResult.matches[0].awayScore, 0);
  assert.equal(excelFallbackResult.matches[0].stage, 'الدور التمهيدي');

  const fallbackResult = await fetchMatchesData(
    ['/broken'],
    async () => {
      throw new Error('Network unreachable');
    },
    [],
  );
  assert.equal(fallbackResult.source, 'fallback');
  assert.equal(fallbackResult.matches.length, DEFAULT_MATCHES.length);
});

test('parsePlayersWorkbookRows, getPlayersForTeam, formatPlayerScore, and isArabicText handle player data cleanly', () => {
  const rows = [
    ['team ', 'player name', 'id', 'points'],
    ['اولاد زبانة ', 'عفيف', 4347009, 0],
    ['اولاد زبانة ', 'DR27 (cap) ', 2249544, '49'],
    [null, null, null, null],
    ['اولاد الدليل', 'Hassan Team', 60990, null],
  ];

  const players = parsePlayersWorkbookRows(rows);
  assert.equal(players.length, 3);
  assert.equal(formatPlayerScore(players[0].playerScore), '0');
  assert.equal(formatPlayerScore(players[2].playerScore), '-');
  assert.equal(isArabicText(players[0].playerName), true);
  assert.equal(isArabicText(players[1].playerName), false);

  const zabanaPlayers = getPlayersForTeam(players, 'اولاد زبانة');
  assert.equal(zabanaPlayers.length, 2);
});

test('fetchPlayersData falls back to browser OneDrive .xlsx when /api/players returns 404', async () => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['team ', 'player name', 'id', 'points'],
    ['بني مزاب ', 'walid sabeur (cap) ', 233289, '32'],
  ]);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const xlsxUint8 = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

  const result = await fetchPlayersData(
    ['/api/players'],
    async (url) => {
      if (url === '/api/players') {
        return { ok: false };
      }
      return {
        ok: true,
        headers: { get: () => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
        arrayBuffer: async () => xlsxUint8,
      };
    },
    ['https://onedrive.live.com/mock-players.xlsx'],
  );

  assert.equal(result.source, 'api');
  assert.equal(result.players.length, 1);
  assert.equal(result.players[0].teamName, 'بني مزاب');
  assert.equal(result.players[0].playerScore, 32);
});

test('isValidFplEntryId, buildFplPlayerPhotoCandidates, and assembleFplSquadClient map FPL data and points cleanly', () => {
  assert.equal(isValidFplEntryId('2249544'), '2249544');
  assert.equal(isValidFplEntryId('-'), null);
  assert.equal(isValidFplEntryId('abc'), null);

  assert.equal(
    resolveFplPlayerPhotoUrl(223094, '223094.jpg', {
      fullName: 'Erling Haaland',
      webName: 'Haaland',
      firstName: 'Erling',
      secondName: 'Haaland',
      teamName: 'Man City',
      teamCode: 43,
    }),
    '/custom-players/Haaland.png',
  );
  assert.deepEqual(
    buildFplPlayerPhotoCandidates(null, '654321.jpg', {
      fullName: 'New Signing',
      webName: 'Signing',
      firstName: 'New',
      secondName: 'Signing',
      teamName: 'Arsenal',
      teamCode: 3,
    }),
    [
      '/custom-players/Signing.png',
      '/custom-players/signing.png',
      'https://resources.premierleague.com/premierleague/photos/players/250x250/p654321.png',
      '/.netlify/functions/player-photo?code=654321&name=New%20Signing&webName=Signing&firstName=New&secondName=Signing&team=Arsenal&teamCode=3',
    ],
  );
  assert.deepEqual(
    buildFplPlayerPhotoCandidates(223094, '223094.jpg', {
      fullName: 'Erling Haaland',
      webName: 'Haaland',
      firstName: 'Erling',
      secondName: 'Haaland',
      teamName: 'Man City',
      teamCode: 43,
    }),
    [
      '/custom-players/Haaland.png',
      '/custom-players/haaland.png',
      'https://resources.premierleague.com/premierleague/photos/players/250x250/p223094.png',
      '/.netlify/functions/player-photo?code=223094&name=Erling%20Haaland&webName=Haaland&firstName=Erling&secondName=Haaland&team=Man%20City&teamCode=43',
    ],
  );
  // Diacritic/accent-normalized web_name generates exact, lowercase, normalized, normalized-lowercase .png only
  const dedicCandidates = buildFplPlayerPhotoCandidates(12345, null, {
    webName: 'Dedić',
    firstName: 'Amar',
    secondName: 'Dedić',
  });
  assert.equal(dedicCandidates[0], '/custom-players/Dedi%C4%87.png');
  assert.ok(dedicCandidates.includes('/custom-players/Dedic.png'));
  assert.ok(dedicCandidates.includes('/custom-players/dedic.png'));
  assert.equal(dedicCandidates.some((c) => /\.(jpg|jpeg|webp)$/i.test(c)), false);
  assert.ok(
    dedicCandidates.indexOf('/custom-players/dedic.png') <
      dedicCandidates.indexOf('https://resources.premierleague.com/premierleague/photos/players/250x250/p12345.png'),
  );
  assert.equal(
    resolveFplPlayerPhotoUrl(' p223094_cut.webp ', ''),
    'https://resources.premierleague.com/premierleague/photos/players/250x250/p223094.png',
  );

  const lookup = buildFplBootstrapLookupClient({
    teams: [{ id: 1, code: 3, short_name: 'ARS', name: 'Arsenal' }],
    elements: [
      { id: 10, code: 223094, photo: '223094.jpg', first_name: 'David', second_name: 'Raya', web_name: 'Raya', element_type: 1, team: 1, team_code: 3 },
      { id: 20, code: 223340, photo: '223340.jpg', first_name: 'Bukayo', second_name: 'Saka', web_name: 'Saka', element_type: 3, team: 1 },
      { id: 99, code: null, photo: '', first_name: 'Jamie', second_name: 'Gittens', web_name: 'NoCode', element_type: 3, team: 1 },
    ],
  });

  const liveMap = buildFplLivePointsMapClient({
    elements: [
      { id: 10, stats: { total_points: 7 } },
      { id: 20, stats: { total_points: 0 } },
    ],
  });

  // Header points strictly from Excel (32), while player card points come from FPL livePointsMap (7 * 2 = 14)
  const squad = assembleFplSquadClient(
    '2249544',
    DEFAULT_FPL_EVENT,
    {
      entry_history: { points: 55, total_points: 600 },
      picks: [
        { element: 20, position: 12, multiplier: 0, is_captain: false, is_vice_captain: true },
        { element: 99, position: 13, multiplier: 0, is_captain: false, is_vice_captain: false },
        { element: 10, position: 1, multiplier: 2, is_captain: true, is_vice_captain: false },
      ],
    },
    lookup,
    liveMap,
    32,
  );

  assert.ok(squad);
  assert.equal(DEFAULT_FPL_EVENT, 15);
  assert.equal(squad.event, 15);
  assert.equal(squad.eventPoints, 32);
  assert.equal(squad.startingXI.length, 1);
  assert.equal(squad.bench.length, 2);
  assert.equal(squad.startingXI[0].code, 223094);
  assert.equal(squad.startingXI[0].photoUrl, '/custom-players/Raya.png');
  assert.equal(squad.startingXI[0].firstName, 'David');
  assert.equal(squad.startingXI[0].secondName, 'Raya');
  assert.equal(squad.startingXI[0].fullName, 'David Raya');
  assert.equal(squad.startingXI[0].teamName, 'Arsenal');
  assert.equal(squad.startingXI[0].teamCode, 3);
  assert.equal(squad.startingXI[0].isCaptain, true);
  assert.equal(squad.startingXI[0].points, 14);
  assert.equal(squad.bench[0].isViceCaptain, true);
  assert.equal(squad.bench[0].points, 0);
  assert.equal(squad.bench[1].elementId, 99);
  assert.equal(squad.bench[1].code, null);
  assert.equal(squad.bench[1].first_name, 'Jamie');
  assert.equal(squad.bench[1].second_name, 'Gittens');
  assert.equal(squad.bench[1].points, 0);
  assert.equal(
    squad.bench[1].photoUrl,
    '/custom-players/NoCode.png',
  );
  assert.deepEqual(squad.bench[1].photoUrls, [
    '/custom-players/NoCode.png',
    '/custom-players/nocode.png',
    '/.netlify/functions/player-photo?name=Jamie%20Gittens&webName=NoCode&firstName=Jamie&secondName=Gittens&team=Arsenal&teamCode=3',
  ]);
});

test('resolvePlayerHeadshotCandidates, getNextHeadshotCandidateIndex, getPlayerFallbackInitials, and getClubKitColors work cleanly', () => {
  const candidates = resolvePlayerHeadshotCandidates({
    photoUrls: [
      'https://resources.premierleague.com/premierleague/photos/players/250x250/p223094.png',
      '/custom-players/Haaland.jpg',
      '/custom-players/Haaland.png',
    ],
    photoUrl: 'https://resources.premierleague.com/premierleague/photos/players/250x250/p223094.png',
    code: 223094,
    fullName: 'Erling Haaland',
    webName: 'Haaland',
    firstName: 'Erling',
    secondName: 'Haaland',
    teamName: 'Man City',
    teamCode: 43,
  });

  assert.equal(candidates[0], '/custom-players/Haaland.png');
  assert.equal(candidates.some((c) => c.endsWith('.jpg')), false);
  assert.ok(
    candidates.indexOf('/custom-players/haaland.png') <
      candidates.indexOf('https://resources.premierleague.com/premierleague/photos/players/250x250/p223094.png'),
  );
  assert.equal(
    candidates[candidates.length - 1],
    '/.netlify/functions/player-photo?code=223094&name=Erling%20Haaland&webName=Haaland&firstName=Erling&secondName=Haaland&team=Man%20City&teamCode=43',
  );

  let idx = 0;
  idx = getNextHeadshotCandidateIndex(idx, candidates.length);
  assert.equal(idx, 1);
  idx = candidates.length - 1;
  idx = getNextHeadshotCandidateIndex(idx, candidates.length);
  assert.equal(idx, candidates.length);
  // Calling past the end stays clamped at candidates.length (exhausted -> Step 5 club shirt + initials)
  idx = getNextHeadshotCandidateIndex(idx, candidates.length);
  assert.equal(idx, candidates.length);
  assert.equal(getNextHeadshotCandidateIndex(0, 0), 0);

  // Step 5: uppercase first letter of first_name + uppercase first letter of second_name
  assert.equal(
    getPlayerFallbackInitials({
      firstName: 'Jamie',
      secondName: 'Gittens',
      webName: 'Gittens',
    }),
    'JG',
  );
  assert.equal(
    getPlayerFallbackInitials({
      firstName: 'joško',
      secondName: 'gvardiol',
      webName: 'Gvardiol',
    }),
    'JG',
  );
  // Falls back to web_name initials when either name part is unavailable
  assert.equal(
    getPlayerFallbackInitials({
      firstName: '',
      secondName: '',
      webName: 'De Cuyper',
    }),
    'DC',
  );
  assert.equal(
    getPlayerFallbackInitials({
      firstName: 'Johan',
      secondName: '',
      webName: 'Manzambi',
    }),
    'MA',
  );

  assert.equal(getClubKitColors('CHE', 'Chelsea', 8).primary, '#034694');
  assert.equal(getClubKitColors('', 'Brighton & Hove Albion', 36).primary, '#0057B8');
  assert.equal(getClubKitColors('', '', 3).primary, '#EF0107');
});

test('resolveExcelManagerPoints and applyExcelPointsToSquad strictly use Excel data and default missing values to 0', () => {
  const players = [
    { id: 'p1', teamName: 'اولاد زبانة', playerName: 'DR27 (cap)', playerId: '2249544', playerScore: 0 },
    { id: 'p2', teamName: 'بني مزاب', playerName: 'walid sabeur (cap)', playerId: '233289', playerScore: 44 },
    { id: 'p3', teamName: 'اولاد الدليل', playerName: 'Hassan Team', playerId: '60990', playerScore: null },
  ];

  assert.equal(resolveExcelManagerPoints({ entryId: '2249544', players }), 0);
  assert.equal(resolveExcelManagerPoints({ entryId: '233289', players }), 44);
  assert.equal(resolveExcelManagerPoints({ entryId: '60990', players }), 0);
  assert.equal(resolveExcelManagerPoints({ entryId: '999999', players }), 0);
  assert.equal(
    resolveExcelManagerPoints({
      entryId: 'unknown',
      selectedPlayer: { id: 'p2', teamName: 'بني مزاب', playerName: 'walid sabeur (cap)', playerId: '233289', playerScore: 44 },
      players,
    }),
    44,
  );
});

test('fetchFplSquadData calls /event/15/picks/ and /event/15/live/ for player cards while header points stay strictly from Excel', async () => {
  resetFplClientCachesForTests();

  const invalid = await fetchFplSquadData('-');
  assert.equal(invalid.source, 'error');
  assert.equal(invalid.errorCode, 'INVALID_ENTRY_ID');

  let calledLiveEndpoint = false;
  const directResult = await fetchFplSquadData(
    '2249544',
    DEFAULT_FPL_EVENT,
    ['/api/fpl-squad'],
    async (url) => {
      if (url.startsWith('/api/fpl-squad')) {
        return {
          ok: false,
          status: 404,
          headers: { get: () => 'text/html' },
          text: async () => '<html>404</html>',
        };
      }
      if (url.includes('/entry/2249544/event/15/picks/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          text: async () =>
            JSON.stringify({
              entry_history: { points: 49, total_points: 630 },
              picks: [
                { element: 10, position: 1, multiplier: 1, is_captain: false, is_vice_captain: false },
                { element: 20, position: 10, multiplier: 2, is_captain: true, is_vice_captain: false },
              ],
            }),
        };
      }
      if (url.includes('/bootstrap-static/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          text: async () =>
            JSON.stringify({
              teams: [{ id: 1, short_name: 'ARS' }],
              elements: [
                { id: 10, code: 223094, photo: '223094.jpg', web_name: 'Raya', element_type: 1, team: 1 },
                { id: 20, code: 223340, photo: '223340.jpg', web_name: 'Saka', element_type: 3, team: 1 },
              ],
            }),
        };
      }
      if (url.includes('/event/15/live/')) {
        calledLiveEndpoint = true;
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          text: async () =>
            JSON.stringify({
              elements: [
                { id: 10, stats: { total_points: 6 } },
                { id: 20, stats: { total_points: 9 } },
              ],
            }),
        };
      }
      return { ok: false, status: 404 };
    },
    true,
    {
      selectedPlayer: {
        id: 'player-dr27',
        teamName: 'اولاد زبانة',
        playerName: 'DR27 (cap)',
        playerId: '2249544',
        playerScore: 0,
      },
    },
  );

  assert.equal(calledLiveEndpoint, true);
  assert.equal(directResult.source, 'direct');
  assert.ok(directResult.squad);
  assert.equal(directResult.squad.event, 15);
  // Header points strictly reflect Excel (0), NOT FPL entry_history.points (49)
  assert.equal(directResult.squad.eventPoints, 0);
  // Individual player cards use FPL event/15/live/ points
  assert.equal(directResult.squad.startingXI.length, 2);
  assert.equal(directResult.squad.startingXI[0].points, 6);
  assert.equal(directResult.squad.startingXI[1].webName, 'Saka');
  assert.equal(directResult.squad.startingXI[1].isCaptain, true);
  assert.equal(directResult.squad.startingXI[1].points, 18);
});

test('fetchFplSquadData falls back to entry 122 preview squad for GW15 with Excel header points and FPL live player points', async () => {
  resetFplClientCachesForTests();

  const previewResult = await fetchFplSquadData(
    '2249544',
    DEFAULT_FPL_EVENT,
    ['/.netlify/functions/fpl-squad'],
    async () => {
      throw new TypeError('Failed to fetch');
    },
    true,
    {
      selectedPlayer: {
        id: 'player-dr27',
        teamName: 'اولاد زبانة',
        playerName: 'DR27 (cap)',
        playerId: '2249544',
        playerScore: 27,
      },
    },
  );

  assert.equal(previewResult.source, 'preview-fallback');
  assert.ok(previewResult.previewNotice?.includes('الجولة 15'));
  assert.ok(previewResult.squad);
  assert.equal(previewResult.squad.event, 15);
  assert.equal(previewResult.squad.eventPoints, 27);
  assert.equal(previewResult.squad.startingXI.length, 11);
  assert.equal(previewResult.squad.bench.length, 4);
  const captain = previewResult.squad.startingXI.find((p) => p.elementId === 411);
  const zeroStarter = previewResult.squad.startingXI.find((p) => p.elementId === 366);
  const palmer = previewResult.squad.startingXI.find((p) => p.elementId === 15);
  const vice = previewResult.squad.startingXI.find((p) => p.elementId === 154);
  const rogers = previewResult.squad.bench.find((p) => p.elementId === 346);
  const watkins = previewResult.squad.bench.find((p) => p.elementId === 304);
  assert.equal(captain?.isCaptain, true);
  assert.equal(captain?.multiplier, 2);
  assert.equal(captain?.points, 12);
  assert.equal(captain?.hasStarted, true);
  assert.equal(captain?.fixtureStatus, 'live');
  assert.equal(zeroStarter?.points, 0);
  assert.equal(zeroStarter?.hasStarted, false);
  assert.equal(zeroStarter?.fixtureStatus, 'upcoming');
  assert.equal(zeroStarter?.opponentDisplay, 'AVL (H)');
  assert.equal(zeroStarter?.opponentShortName, 'AVL');
  assert.equal(zeroStarter?.opponentTeamCode, 7);
  assert.equal(palmer?.hasStarted, false);
  assert.equal(palmer?.opponentDisplay, 'AVL (H)');
  assert.equal(rogers?.hasStarted, false);
  assert.equal(rogers?.opponentDisplay, 'CHE (A)');
  assert.equal(rogers?.opponentShortName, 'CHE');
  assert.equal(rogers?.opponentTeamCode, 8);
  assert.equal(watkins?.hasStarted, false);
  assert.equal(watkins?.opponentDisplay, 'CHE (A)');
  assert.equal(vice?.isViceCaptain, true);
  assert.equal(vice?.hasStarted, true);
  assert.equal(vice?.fixtureStatus, 'finished');
  assert.deepEqual(
    previewResult.squad.bench.map((p) => p.elementId),
    [497, 31, 346, 304],
  );
  assert.equal(previewResult.squad.pointsOnBench, 8);
  const previewCounts = computeSquadPlayCounts(previewResult.squad);
  assert.deepEqual(previewCounts, {
    played: 6,
    playing: 4,
    remaining: 2,
    total: 12,
    isBenchBoost: false,
    isTripleCaptain: false,
  });
  const withMissingExcel = applyExcelPointsToSquad(previewResult.squad, { players: [] });
  assert.equal(withMissingExcel.eventPoints, 0);
  assert.equal(withMissingExcel.startingXI.find((p) => p.elementId === 411)?.points, 12);
});

test('fetchFplSquadData resolves GW15 opponents with (H)/(A) + badge codes for unplayed players and points for started/played players', async () => {
  resetFplClientCachesForTests();

  const rawBootstrap = {
    teams: [
      { id: 1, code: 3, short_name: 'ARS', name: 'Arsenal' },
      { id: 7, code: 8, short_name: 'CHE', name: 'Chelsea' },
      { id: 12, code: 14, short_name: 'LIV', name: 'Liverpool' },
      { id: 19, code: 21, short_name: 'WHU', name: 'West Ham' },
    ],
    elements: [
      { id: 10, code: 154561, web_name: 'Raya', element_type: 1, team: 1 },
      { id: 20, code: 244851, web_name: 'Palmer', element_type: 3, team: 7 },
      { id: 30, code: 118748, web_name: 'M.Salah', element_type: 3, team: 12 },
      { id: 40, code: 223340, web_name: 'Bowen', element_type: 3, team: 19 },
    ],
  };

  const result = await fetchFplSquadData(
    '2249544',
    DEFAULT_FPL_EVENT,
    ['/api/fpl-squad'],
    async (url) => {
      if (url.startsWith('/api/fpl-squad')) {
        return { ok: false, status: 404 };
      }
      if (url.includes('/entry/2249544/event/15/picks/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          text: async () =>
            JSON.stringify({
              picks: [
                { element: 10, position: 1, multiplier: 1, is_captain: false, is_vice_captain: false },
                { element: 20, position: 2, multiplier: 1, is_captain: false, is_vice_captain: false },
                { element: 30, position: 3, multiplier: 1, is_captain: false, is_vice_captain: false },
                { element: 40, position: 12, multiplier: 0, is_captain: false, is_vice_captain: false },
              ],
            }),
        };
      }
      if (url.includes('/bootstrap-static/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          text: async () => JSON.stringify(rawBootstrap),
        };
      }
      if (url.includes('/event/15/live/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          text: async () =>
            JSON.stringify({
              elements: [
                { id: 10, stats: { total_points: 0, minutes: 0 } },
                { id: 20, stats: { total_points: 0, minutes: 0 } },
                { id: 30, stats: { total_points: 8, minutes: 90 } },
                { id: 40, stats: { total_points: 0, minutes: 0 } },
              ],
            }),
        };
      }
      if (url.includes('/fixtures/?event=15')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          text: async () =>
            JSON.stringify([
              // Kickoff in past (started & live even with 0 minutes)
              { team_h: 1, team_a: 12, started: false, finished: false, kickoff_time: '2020-11-22T15:00:00Z' },
              // Future fixture, unstarted
              { team_h: 12, team_a: 7, started: false, finished: false, kickoff_time: '2099-11-29T16:30:00Z' },
            ]),
        };
      }
      return { ok: false, status: 404 };
    },
    false,
    {
      selectedPlayer: {
        id: 'p1',
        teamName: 'اولاد زبانة',
        playerName: 'DR27 (cap)',
        playerId: '2249544',
        playerScore: 49,
      },
    },
  );

  assert.equal(result.source, 'direct');
  assert.ok(result.squad);
  assert.equal(result.squad.eventPoints, 49);
  // Raya (ARS): past kickoff_time -> hasStarted=true, shows 0 pts
  assert.equal(result.squad.startingXI[0].hasStarted, true);
  assert.equal(result.squad.startingXI[0].fixtureStatus, 'live');
  assert.equal(result.squad.startingXI[0].points, 0);
  // Palmer (CHE away @ LIV): future kickoff_time & 0 mins -> hasStarted=false, shows 'LIV (A)' with LIV code 14
  assert.equal(result.squad.startingXI[1].hasStarted, false);
  assert.equal(result.squad.startingXI[1].fixtureStatus, 'upcoming');
  assert.equal(result.squad.startingXI[1].opponentDisplay, 'LIV (A)');
  assert.equal(result.squad.startingXI[1].opponentTeamCode, 14);
  assert.deepEqual(buildTeamBadgeUrls(14), [
    'https://resources.premierleague.com/premierleague/badges/70/t14.png',
    'https://resources.premierleague.com/premierleague/badges/t14.png',
  ]);
  // Salah (LIV): minutes=90 > 0 -> hasStarted=true, shows 8 pts
  assert.equal(result.squad.startingXI[2].hasStarted, true);
  assert.equal(result.squad.startingXI[2].points, 8);
  // Bowen (WHU): no GW15 fixture -> hasStarted=false, shows 'BGW'
  assert.equal(result.squad.bench[0].hasStarted, false);
  assert.equal(result.squad.bench[0].opponentDisplay, 'BGW');

  const teamsMap = buildFplTeamShortMapClient(rawBootstrap);
  const teamCodesMap = buildFplTeamCodeMapClient(rawBootstrap);
  const liveStats = buildFplLiveStatsMapClient({ elements: [{ id: 10, stats: { total_points: 6, minutes: 90 } }] });
  assert.equal(liveStats.get(10)?.minutes, 90);
  assert.equal(teamsMap.get(7), 'CHE');
  assert.equal(teamCodesMap.get(7), 8);
  const dgwLookup = buildTeamFixtureLookupClient(
    [
      { team_h: 1, team_a: 7, started: true, finished: true, kickoff_time: '2020-01-01T00:00:00Z' },
      { team_h: 12, team_a: 1, started: false, kickoff_time: '2099-01-01T00:00:00Z' },
    ],
    teamsMap,
    Date.parse('2026-01-01T00:00:00Z'),
    teamCodesMap,
  );
  assert.equal(dgwLookup?.get(1)?.started, true);
  assert.equal(dgwLookup?.get(1)?.finished, false);
  assert.equal(dgwLookup?.get(1)?.fixtureStatus, 'live');
  assert.equal(dgwLookup?.get(1)?.opponentDisplay, 'CHE (H), LIV (A)');
});

test('computeSquadPlayCounts accounts for captain, Triple Captain (3xc -> 13), and Bench Boost (bboost -> 16/17)', () => {
  const makePlayer = (
    position: number,
    fixtureStatus: 'finished' | 'live' | 'upcoming',
    options: { isCaptain?: boolean; multiplier?: number } = {},
  ) => ({
    elementId: position,
    code: null,
    webName: `P${position}`,
    elementType: position === 1 || position === 12 ? 1 : 3,
    positionLabel: 'MID' as const,
    teamShortName: 'ARS',
    photoUrl: '',
    position,
    multiplier: options.multiplier ?? (position <= 11 ? 1 : 0),
    isCaptain: Boolean(options.isCaptain),
    isViceCaptain: false,
    fixtureStatus,
    hasStarted: fixtureStatus !== 'upcoming',
    points: 0,
  });

  const baseXI = [
    makePlayer(1, 'finished'),
    makePlayer(2, 'finished'),
    makePlayer(3, 'finished'),
    makePlayer(4, 'finished'),
    makePlayer(5, 'finished'),
    makePlayer(6, 'live'),
    makePlayer(7, 'live'),
    makePlayer(8, 'upcoming'),
    makePlayer(9, 'upcoming'),
    makePlayer(10, 'upcoming'),
    makePlayer(11, 'live', { isCaptain: true, multiplier: 2 }),
  ];
  const baseBench = [
    makePlayer(12, 'finished'),
    makePlayer(13, 'live'),
    makePlayer(14, 'upcoming'),
    makePlayer(15, 'upcoming'),
  ];

  // 1. Standard squad (no chip): 11 starters + 1 extra captain = 12
  assert.deepEqual(
    computeSquadPlayCounts({
      entryId: '1',
      event: 15,
      activeChip: null,
      eventPoints: 0,
      totalPoints: null,
      pointsOnBench: null,
      rank: null,
      startingXI: baseXI,
      bench: baseBench,
      updatedAt: '',
    }),
    { played: 5, playing: 4, remaining: 3, total: 12, isBenchBoost: false, isTripleCaptain: false },
  );

  // 2. Triple Captain (3xc): 11 starters + 2 extra captain = 13
  assert.deepEqual(
    computeSquadPlayCounts({
      entryId: '1',
      event: 15,
      activeChip: '3xc',
      eventPoints: 0,
      totalPoints: null,
      pointsOnBench: null,
      rank: null,
      startingXI: baseXI.map((p) => (p.isCaptain ? { ...p, multiplier: 3 } : p)),
      bench: baseBench,
      updatedAt: '',
    }),
    { played: 5, playing: 5, remaining: 3, total: 13, isBenchBoost: false, isTripleCaptain: true },
  );

  // 3. Bench Boost (bboost): 11 starters + 4 bench + 1 extra captain = 16
  assert.deepEqual(
    computeSquadPlayCounts({
      entryId: '1',
      event: 15,
      activeChip: 'bboost',
      eventPoints: 0,
      totalPoints: null,
      pointsOnBench: null,
      rank: null,
      startingXI: baseXI,
      bench: baseBench,
      updatedAt: '',
    }),
    { played: 6, playing: 5, remaining: 5, total: 16, isBenchBoost: true, isTripleCaptain: false },
  );

  // 4. Bench Boost + 3x multiplier edge case -> 17
  assert.deepEqual(
    computeSquadPlayCounts({
      entryId: '1',
      event: 15,
      activeChip: 'bb',
      eventPoints: 0,
      totalPoints: null,
      pointsOnBench: null,
      rank: null,
      startingXI: baseXI.map((p) => (p.isCaptain ? { ...p, multiplier: 3 } : p)),
      bench: baseBench,
      updatedAt: '',
    }),
    { played: 6, playing: 6, remaining: 5, total: 17, isBenchBoost: true, isTripleCaptain: false },
  );
});

test('aggregateTeamCountsFromSquads and fetchTeamCountsData aggregate counts per team cleanly', async () => {
  const players = [
    { id: 'p1', teamName: 'اولاد زبانة', playerName: 'Mgr 1', playerId: '1001', playerScore: 10 },
    { id: 'p2', teamName: 'اولاد زبانة', playerName: 'Mgr 2', playerId: '1002', playerScore: 12 },
    { id: 'p3', teamName: 'اولاد الدليل', playerName: 'Mgr 3', playerId: '2001', playerScore: 15 },
  ];

  // 1. Endpoint response path
  const apiResult = await fetchTeamCountsData(
    players,
    DEFAULT_FPL_EVENT,
    ['/.netlify/functions/team-counts'],
    async (url) => {
      assert.equal(url, '/.netlify/functions/team-counts?event=15');
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        text: async () =>
          JSON.stringify({
            event: 15,
            teams: {
              'اولاد زبانة': { total: 25, played: 11, playing: 7, remaining: 7 },
              'اولاد الدليل': { total: 16, played: 10, playing: 2, remaining: 4 },
            },
          }),
      };
    },
    false,
  );
  assert.equal(apiResult.source, 'api');
  assert.deepEqual(getTeamCountsForTeam(apiResult.teams, ' اولاد زبانة '), {
    total: 25,
    played: 11,
    playing: 7,
    remaining: 7,
  });
  assert.deepEqual(getTeamCountsForTeam(apiResult.teams, 'اولاد الدليل'), {
    total: 16,
    played: 10,
    playing: 2,
    remaining: 4,
  });
  assert.equal(normalizeTeamCountsResponse({ invalid: true }), null);

  // 2. Preview fallback sums across all team members equally (1x each: 2x for 2 members, 1x for 1 member)
  const fallbackResult = await fetchTeamCountsData(
    players,
    DEFAULT_FPL_EVENT,
    ['/.netlify/functions/team-counts'],
    async () => {
      throw new TypeError('Blocked');
    },
    true,
  );
  assert.equal(fallbackResult.source, 'preview-fallback');
  // 2 members on اولاد زبانة -> member[0]*1 + member[1]*1 = 2 * { played: 6, playing: 4, remaining: 2, total: 12 }
  assert.deepEqual(getTeamCountsForTeam(fallbackResult.teams, 'اولاد زبانة'), {
    total: 24,
    played: 12,
    playing: 8,
    remaining: 4,
  });
  // 1 member on اولاد الدليل -> member[0]*1 = 1 * { played: 6, playing: 4, remaining: 2, total: 12 }
  assert.deepEqual(getTeamCountsForTeam(fallbackResult.teams, 'اولاد الدليل'), {
    total: 12,
    played: 6,
    playing: 4,
    remaining: 2,
  });

  // 3. Direct pure helper sanity
  assert.deepEqual(
    sumSquadPlayCountsList([
      { played: 5, playing: 4, remaining: 3, total: 12, isBenchBoost: false, isTripleCaptain: false },
      { played: 6, playing: 5, remaining: 5, total: 16, isBenchBoost: true, isTripleCaptain: false },
    ]),
    { total: 28, played: 11, playing: 9, remaining: 8 },
  );
  const emptyAgg = aggregateTeamCountsFromSquads(players, new Map());
  assert.deepEqual(emptyAgg['اولاد زبانة'], { total: 0, played: 0, playing: 0, remaining: 0 });
});

test('computeReducedPlayersBetweenTeams and playerBuckets helpers reduce live and upcoming buckets accurately', async () => {
  const reduced = computeReducedPlayersBetweenTeams(
    {
      live: [
        { elementId: 411, webName: 'Haaland', count: 6 },
        { elementId: 154, webName: 'Saka', count: 3 },
        { elementId: 249, webName: 'Isak', count: 2 },
      ],
      upcoming: [
        { elementId: 15, webName: 'Palmer', count: 1 },
        { elementId: 304, webName: 'Watkins', count: 5 },
      ],
    },
    {
      live: [
        { elementId: 411, webName: 'Haaland', count: 4 },
        { elementId: 154, webName: 'Saka', count: 3 },
        { elementId: 40, webName: 'B.Fernandes', count: 3 },
      ],
      upcoming: [
        { elementId: 15, webName: 'Palmer', count: 4 },
        { elementId: 304, webName: 'Watkins', count: 5 },
      ],
    },
  );

  // Live: Haaland 6 vs 4 -> Home Haaland *2; Saka 3 vs 3 -> omitted; Isak 2 vs 0 -> Home Isak *2; B.Fernandes 0 vs 3 -> Away B.Fernandes *3
  assert.deepEqual(
    reduced.home.live.map((e) => e.displayLabel),
    ['Haaland *2', 'Isak *2'],
  );
  assert.deepEqual(
    reduced.away.live.map((e) => e.displayLabel),
    ['B.Fernandes *3'],
  );

  // Upcoming: Palmer 1 vs 4 -> Away Palmer *3; Watkins 5 vs 5 -> omitted
  assert.deepEqual(reduced.home.upcoming, []);
  assert.deepEqual(
    reduced.away.upcoming.map((e) => e.displayLabel),
    ['Palmer *3'],
  );

  // Client squad bucket aggregation respects BB, TC, captain 2x, and index === 0 team-captain 2x
  const makePlayer = (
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

  const squadsByEntry = new Map([
    [
      '101',
      {
        entryId: '101',
        event: 15,
        activeChip: 'bboost',
        eventPoints: 0,
        totalPoints: null,
        pointsOnBench: null,
        rank: null,
        startingXI: [
          makePlayer(1, 'Raya', 1, 'finished'),
          makePlayer(411, 'Haaland', 2, 'live', true, 2),
        ],
        bench: [makePlayer(346, 'Rogers', 12, 'upcoming')],
        updatedAt: '',
      },
    ],
  ]);

  const directAcc = accumulateSquadPlayerBucketsClient(squadsByEntry.get('101')!, 2);
  assert.equal(directAcc.liveMap.get('411')?.count, 4);
  assert.equal(directAcc.upcomingMap.get('346')?.count, 2);

  const teamBuckets = aggregateTeamPlayerBucketsFromSquads(
    [{ id: 'p1', teamName: 'اولاد زبانة', playerName: 'Cap', playerId: '101', playerScore: 10 }],
    squadsByEntry,
  );
  assert.deepEqual(getTeamPlayerBucketsForTeam(teamBuckets, ' اولاد زبانة '), {
    live: [{ elementId: 411, webName: 'Haaland', count: 2 }],
    upcoming: [{ elementId: 346, webName: 'Rogers', count: 1 }],
  });

  // normalizeTeamPlayerBucketsResponse & fetchTeamCountsData propagate playerBuckets
  const normalized = normalizeTeamPlayerBucketsResponse({
    playerBuckets: {
      'اولاد زبانة': {
        live: [{ elementId: 411, webName: 'Haaland', count: 6 }],
        upcoming: [{ elementId: 15, webName: 'Palmer', count: 2 }],
      },
    },
  });
  assert.deepEqual(normalized?.['اولاد زبانة'], {
    live: [{ elementId: 411, webName: 'Haaland', count: 6 }],
    upcoming: [{ elementId: 15, webName: 'Palmer', count: 2 }],
  });

  const apiResult = await fetchTeamCountsData(
    [{ id: 'p1', teamName: 'اولاد زبانة', playerName: 'Cap', playerId: '101', playerScore: 10 }],
    15,
    ['/.netlify/functions/team-counts'],
    async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () =>
        JSON.stringify({
          event: 15,
          teams: { 'اولاد زبانة': { total: 24, played: 10, playing: 8, remaining: 6 } },
          playerBuckets: {
            'اولاد زبانة': {
              live: [{ elementId: 411, webName: 'Haaland', count: 6 }],
              upcoming: [{ elementId: 15, webName: 'Palmer', count: 2 }],
            },
          },
        }),
    }),
    false,
  );
  assert.equal(apiResult.source, 'api');
  assert.equal(apiResult.playerBuckets?.['اولاد زبانة'].live[0].count, 6);
});

test('resolveBucketPlayerIdentityClient and resolveMatchReducedPlayersData resolve missing member squads and normalize identities', async () => {
  resetFplClientCachesForTests();

  assert.deepEqual(resolveBucketPlayerIdentityClient({ element: 411, code: 223094, web_name: 'Haaland' }), {
    key: '411',
    elementId: 411,
    code: 223094,
    webName: 'Haaland',
  });
  assert.deepEqual(resolveBucketPlayerIdentityClient({ code: 223094, web_name: 'Haaland' }), {
    key: 'code:223094',
    elementId: 0,
    code: 223094,
    webName: 'Haaland',
  });
  assert.deepEqual(resolveBucketPlayerIdentityClient({ web_name: 'Gvardiol' }).key, 'name:gvardiol');
  assert.deepEqual(resolveBucketPlayerIdentityClient({ web_name: 'Gvardiól' }).key, 'name:gvardiol');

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

  const alreadyLoadedHome0 = {
    entryId: '1001',
    event: 15,
    activeChip: null,
    eventPoints: 10,
    totalPoints: null,
    pointsOnBench: null,
    rank: null,
    startingXI: [
      mkPlayer(411, 'Haaland', 1, 'live', true, 2),
      mkPlayer(15, 'Palmer', 2, 'upcoming'),
    ],
    bench: [mkPlayer(304, 'Watkins', 12, 'upcoming')],
    updatedAt: '',
  };

  const fetchedAway0 = {
    entryId: '2001',
    event: 15,
    activeChip: 'bboost',
    eventPoints: 15,
    totalPoints: null,
    pointsOnBench: null,
    rank: null,
    startingXI: [
      mkPlayer(411, 'Haaland', 1, 'live'),
      mkPlayer(154, 'Saka', 2, 'live'),
    ],
    bench: [mkPlayer(15, 'Palmer', 12, 'upcoming')],
    updatedAt: '',
  };

  const fetchedUrls: string[] = [];
  const resolved = await resolveMatchReducedPlayersData({
    match: {
      id: 'semi-1',
      stage: 'FINAL!!',
      homeTeam: { id: 't1', name: 'اولاد زبانة', shortName: 'ZBN', primaryColor: '#FF3B30', secondaryColor: '#FFFFFF' },
      awayTeam: { id: 't2', name: 'اولاد الدليل', shortName: 'DLL', primaryColor: '#0038C7', secondaryColor: '#FFFFFF' },
      homeScore: 10,
      awayScore: 15,
      status: 'live',
    },
    players: [
      { id: 'p1', teamName: 'اولاد زبانة', playerName: 'Cap A', playerId: '1001', playerScore: 10 },
      { id: 'p2', teamName: 'اولاد الدليل', playerName: 'Cap B', playerId: '2001', playerScore: 15 },
    ],
    event: 15,
    existingSquadsByEntryId: new Map([['1001', alreadyLoadedHome0]]),
    // Simulate stale server team-counts with empty playerBuckets
    existingTeamCounts: {
      'اولاد زبانة': { total: 4, played: 0, playing: 4, remaining: 2 },
      'اولاد الدليل': { total: 6, played: 0, playing: 4, remaining: 2 },
    },
    existingPlayerBuckets: {},
    teamCountsSource: 'api',
    fplSquadEndpoints: ['/.netlify/functions/fpl-squad'],
    fetcher: async (url) => {
      fetchedUrls.push(url);
      if (url.includes('entryId=2001')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          text: async () => JSON.stringify(fetchedAway0),
        };
      }
      return { ok: false, status: 404 };
    },
    enablePreviewFallback: false,
  });

  // Should NOT refetch already-loaded 1001, ONLY fetch missing 2001
  assert.deepEqual(fetchedUrls, ['/.netlify/functions/fpl-squad?entryId=2001&event=15']);
  assert.equal(resolved.resolvedRealSquadCount, 2);
  // Home (1001, 1x): Haaland = 2 (C), Palmer = 1 (Watkins ignored, no BB)
  // Away (2001, 1x + BB): Haaland = 1, Saka = 1, Palmer (BB bench) = 1
  // Net reduced: Live Home Haaland *1, Away Saka *1; Upcoming Palmer 1 vs 1 -> cancelled out (0)
  assert.deepEqual(
    resolved.comparison.home.live.map((e) => e.displayLabel),
    ['Haaland *1'],
  );
  assert.deepEqual(
    resolved.comparison.away.live.map((e) => e.displayLabel),
    ['Saka *1'],
  );
  assert.deepEqual(resolved.comparison.home.upcoming, []);
  assert.deepEqual(resolved.comparison.away.upcoming, []);
});

test('reduced players calculation sums full effective weights (4 + 2 + 1 = 7) across occurrences before subtracting opposing team', () => {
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
    elementType: 4,
    positionLabel: 'FWD' as const,
    teamShortName: 'MCI',
    photoUrl: '',
    position,
    multiplier,
    isCaptain,
    isViceCaptain: false,
    fixtureStatus,
    hasStarted: fixtureStatus !== 'upcoming',
    points: 0,
  });

  // Home team (every member weighted 1x):
  // - Member 0 (1x) captains Haaland (2x) => 2
  // - Member 1 (1x) captains Haaland (2x) => 2
  // - Member 2 (1x) has Haaland on BB bench (1x) => 1
  // Total Home Haaland weight = 2 + 2 + 1 = 5
  // Away team:
  // - Member 0 (1x) has Haaland regular starter (1x) => 1
  // Net Reduced: Home Haaland *4
  const squadsByEntry = new Map([
    [
      '101',
      {
        entryId: '101',
        event: DEFAULT_FPL_EVENT,
        activeChip: null,
        eventPoints: 0,
        totalPoints: null,
        pointsOnBench: null,
        rank: null,
        startingXI: [mkPlayer(411, 'Haaland', 1, 'live', true, 2)],
        bench: [],
        updatedAt: '',
      },
    ],
    [
      '102',
      {
        entryId: '102',
        event: DEFAULT_FPL_EVENT,
        activeChip: null,
        eventPoints: 0,
        totalPoints: null,
        pointsOnBench: null,
        rank: null,
        startingXI: [mkPlayer(411, 'Haaland', 1, 'live', true, 2)],
        bench: [],
        updatedAt: '',
      },
    ],
    [
      '103',
      {
        entryId: '103',
        event: DEFAULT_FPL_EVENT,
        activeChip: 'bboost',
        eventPoints: 0,
        totalPoints: null,
        pointsOnBench: null,
        rank: null,
        startingXI: [],
        bench: [mkPlayer(411, 'Haaland', 12, 'live', false, 1)],
        updatedAt: '',
      },
    ],
    [
      '201',
      {
        entryId: '201',
        event: DEFAULT_FPL_EVENT,
        activeChip: null,
        eventPoints: 0,
        totalPoints: null,
        pointsOnBench: null,
        rank: null,
        startingXI: [mkPlayer(411, 'Haaland', 1, 'live', false, 1)],
        bench: [],
        updatedAt: '',
      },
    ],
  ]);

  const buckets = aggregateTeamPlayerBucketsFromSquads(
    [
      { id: 'h1', teamName: 'اولاد زبانة', playerName: 'H1', playerId: '101', playerScore: 0 },
      { id: 'h2', teamName: 'اولاد زبانة', playerName: 'H2', playerId: '102', playerScore: 0 },
      { id: 'h3', teamName: 'اولاد زبانة', playerName: 'H3', playerId: '103', playerScore: 0 },
      { id: 'a1', teamName: 'اولاد الدليل', playerName: 'A1', playerId: '201', playerScore: 0 },
    ],
    squadsByEntry,
  );

  assert.equal(getTeamPlayerBucketsForTeam(buckets, 'اولاد زبانة')?.live[0].count, 5);
  assert.equal(getTeamPlayerBucketsForTeam(buckets, 'اولاد الدليل')?.live[0].count, 1);

  const comparison = computeReducedPlayersBetweenTeams(
    getTeamPlayerBucketsForTeam(buckets, 'اولاد زبانة'),
    getTeamPlayerBucketsForTeam(buckets, 'اولاد الدليل'),
  );
  assert.deepEqual(
    comparison.home.live.map((e) => e.displayLabel),
    ['Haaland *4'],
  );
  assert.deepEqual(comparison.away.live, []);
});

test('resolveMatchReducedPlayersData preserves TC 3x, promoted VC, and BB bench with equal 1x member weight from fpl-squad responses', async () => {
  resetFplClientCachesForTests();

  const mkApiPlayer = (
    elementId: number,
    webName: string,
    position: number,
    fixtureStatus: 'finished' | 'live' | 'upcoming',
    options: { isCaptain?: boolean; isViceCaptain?: boolean; multiplier?: number } = {},
  ) => ({
    elementId,
    code: null,
    webName,
    elementType: 4,
    positionLabel: 'FWD',
    teamShortName: 'MCI',
    photoUrl: '',
    position,
    multiplier: options.multiplier ?? (position <= 11 ? 1 : 0),
    isCaptain: Boolean(options.isCaptain),
    isViceCaptain: Boolean(options.isViceCaptain),
    fixtureStatus,
    hasStarted: fixtureStatus !== 'upcoming',
    minutes: fixtureStatus === 'upcoming' ? 0 : 45,
    points: 0,
  });

  // Home[0] (index 0 -> 2x): TC 3xc on Haaland (3 * 2 = 6 live), Palmer upcoming starter (1 * 2 = 2), Saka bench (ignored, no BB)
  const h0Payload = {
    entryId: '301',
    event: 15,
    activeChip: '3xc',
    eventPoints: 0,
    startingXI: [
      mkApiPlayer(411, 'Haaland', 1, 'live', { isCaptain: true, multiplier: 3 }),
      mkApiPlayer(15, 'Palmer', 2, 'upcoming'),
    ],
    bench: [mkApiPlayer(154, 'Saka', 12, 'upcoming')],
  };

  // Home[1] (index 1 -> 1x): BB + promoted VC on Palmer (2 * 1 = 2 upcoming), Captain Salah 0 (0), Bench Haaland (1 * 1 = 1 live)
  const h1Payload = {
    entryId: '302',
    event: 15,
    activeChip: 'bboost',
    eventPoints: 0,
    startingXI: [
      mkApiPlayer(100, 'Salah', 1, 'upcoming', { isCaptain: true, multiplier: 0 }),
      mkApiPlayer(15, 'Palmer', 2, 'upcoming', { isViceCaptain: true, multiplier: 2 }),
    ],
    bench: [mkApiPlayer(411, 'Haaland', 12, 'live', { multiplier: 1 })],
  };

  // Away[0] (index 0 -> 2x): Haaland normal starter (1 * 2 = 2 live), Palmer normal starter (1 * 2 = 2 upcoming)
  const a0Payload = {
    entryId: '401',
    event: 15,
    activeChip: null,
    eventPoints: 0,
    startingXI: [
      mkApiPlayer(411, 'Haaland', 1, 'live'),
      mkApiPlayer(15, 'Palmer', 2, 'upcoming'),
    ],
    bench: [],
  };

  const payloads = new Map<string, unknown>([
    ['301', h0Payload],
    ['302', h1Payload],
    ['401', a0Payload],
  ]);

  const resolved = await resolveMatchReducedPlayersData({
    match: {
      id: 'semi-tc',
      stage: 'FINAL!!',
      homeTeam: { id: 't1', name: 'اولاد زبانة', shortName: 'ZBN', primaryColor: '#FF3B30', secondaryColor: '#FFFFFF' },
      awayTeam: { id: 't2', name: 'اولاد الدليل', shortName: 'DLL', primaryColor: '#0038C7', secondaryColor: '#FFFFFF' },
      homeScore: 10,
      awayScore: 15,
      status: 'live',
    },
    players: [
      { id: 'p1', teamName: 'اولاد زبانة', playerName: 'H0', playerId: '301', playerScore: 10 },
      { id: 'p2', teamName: 'اولاد زبانة', playerName: 'H1', playerId: '302', playerScore: 5 },
      { id: 'p3', teamName: 'اولاد الدليل', playerName: 'A0', playerId: '401', playerScore: 15 },
    ],
    event: 15,
    fplSquadEndpoints: ['/.netlify/functions/fpl-squad'],
    fetcher: async (url) => {
      const id = new URL(url, 'http://localhost').searchParams.get('entryId') ?? '';
      const data = payloads.get(id);
      if (!data) return { ok: false, status: 404 };
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify(data),
      };
    },
    enablePreviewFallback: false,
  });

  // Home live: Haaland = 3 (TC) + 1 (BB bench) = 4; Away live: Haaland = 1 => Home Haaland *3
  assert.deepEqual(
    resolved.comparison.home.live.map((e) => e.displayLabel),
    ['Haaland *3'],
  );
  assert.deepEqual(resolved.comparison.away.live, []);
  // Home upcoming: Palmer = 1 + 2 (promoted VC) = 3 (Salah promoted out = 0, Saka non-BB bench ignored); Away upcoming: Palmer = 1 => Home Palmer *2
  assert.deepEqual(
    resolved.comparison.home.upcoming.map((e) => e.displayLabel),
    ['Palmer *2'],
  );
  assert.deepEqual(resolved.comparison.away.upcoming, []);
});

test('parseStandingsWorkbookRows, normalizeStandingsResponse, and fetchStandingsData handle Sheet2 groups a-h cleanly', async () => {
  const rows = [
    ['groupe', 'rank', 'team', 'points', 'total'],
    ['b', 2, 'دور تمهيدي 2', 3, 95],
    ['a', 2, 'BRISTOL', 4, 120],
    ['a', 1, 'دور تمهيدي 1', 6, 145],
    ['b', 1, 'Liverpool', 6, 150],
  ];
  const groups = parseStandingsWorkbookRows(rows);
  assert.deepEqual(
    groups.map((g) => g.groupe),
    ['a', 'b'],
  );
  assert.equal(groups[0].entries[0].team, 'دور تمهيدي 1');
  assert.equal(groups[0].entries[1].team, 'BRISTOL');
  assert.equal(groups[0].entries[1].logoUrl, '/logos/BRISTOL.PNG');
  assert.equal(groups[1].entries[0].logoUrl, '/logos/LIVERPOOL.png');

  const normalized = normalizeStandingsResponse({
    hasSheet: true,
    groups,
  });
  assert.ok(normalized?.hasSheet);
  assert.equal(normalized?.groups.length, 2);

  // API returning hasSheet: false degrades cleanly to empty state
  const missingSheet = await fetchStandingsData(
    ['/api/standings'],
    async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify({ hasSheet: false, groups: [] }),
    }),
    [],
  );
  assert.equal(missingSheet.source, 'empty');
  assert.equal(missingSheet.hasSheet, false);
  assert.deepEqual(missingSheet.groups, []);

  // Browser Excel fallback reads Sheet2 when API returns 404
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['team 1', 'score 1', 'score 2', 'team 2', 'tour']]), 'Sheet1');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Sheet2');
  const xlsxBuf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

  const fallbackResult = await fetchStandingsData(
    ['/api/standings'],
    async (url) => {
      if (url === '/api/standings') {
        return { ok: false, status: 404 };
      }
      return {
        ok: true,
        headers: { get: () => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
        arrayBuffer: async () => xlsxBuf,
      };
    },
    ['https://onedrive.live.com/mock.xlsx'],
  );
  assert.equal(fallbackResult.source, 'api');
  assert.equal(fallbackResult.hasSheet, true);
  assert.equal(fallbackResult.groups.length, 2);
});







