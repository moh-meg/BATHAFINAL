import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOneDriveDownloadCandidates,
  CACHE_CONTROL_HEADER,
  DEFAULT_ONEDRIVE_SHARE_URL,
  encodeOneDriveShareId,
  getMatchesWithCache,
  isValidXlsxBuffer,
  parseCellScore,
  parseExcelRowsToMatches,
  resetMatchesCacheForTests,
  resolveOneDriveDownloadUrl,
} from '../netlify/functions/matches.js';

test('resolveOneDriveDownloadUrl and buildOneDriveDownloadCandidates produce SharePoint, shares API, and download=1 URLs', () => {
  const url = resolveOneDriveDownloadUrl(DEFAULT_ONEDRIVE_SHARE_URL);
  assert.equal(
    url,
    'https://onedrive.live.com/personal/13310541d7ff2949/_layouts/15/download.aspx?share=IQBdMUonvKKTR7DCRHnnSy6BAcCuuC3unPSI17-EBv0L5wI',
  );

  const mdUrl = resolveOneDriveDownloadUrl(
    `[${DEFAULT_ONEDRIVE_SHARE_URL}](${DEFAULT_ONEDRIVE_SHARE_URL})`,
  );
  assert.equal(mdUrl, url);

  const candidates = buildOneDriveDownloadCandidates(DEFAULT_ONEDRIVE_SHARE_URL);
  assert.equal(candidates.length, 3);
  assert.ok(candidates[1].startsWith('https://api.onedrive.com/v1.0/shares/u!'));
  assert.ok(candidates[2].includes('download=1'));
  assert.ok(encodeOneDriveShareId(DEFAULT_ONEDRIVE_SHARE_URL).startsWith('u!'));
});

test('isValidXlsxBuffer verifies PK zip magic signature and rejects HTML', () => {
  assert.equal(isValidXlsxBuffer(Buffer.from([0x50, 0x4b, 0x03, 0x04])), true);
  assert.equal(isValidXlsxBuffer(Buffer.from('<!doctype html>')), false);
  assert.equal(isValidXlsxBuffer(Buffer.from([0x50])), false);
});

test('parseCellScore preserves numeric 0 and rejects blank/dash', () => {
  assert.equal(parseCellScore(0), 0);
  assert.equal(parseCellScore('0'), 0);
  assert.equal(parseCellScore(2), 2);
  assert.equal(parseCellScore(''), null);
  assert.equal(parseCellScore(null), null);
  assert.equal(parseCellScore(undefined), null);
  assert.equal(parseCellScore('-'), null);
});

test('resolveOneDriveDownloadUrl rejects non-HTTPS and untrusted hosts', () => {
  assert.throws(() => resolveOneDriveDownloadUrl('http://1drv.ms/x/c/123/abc'));
  assert.throws(() => resolveOneDriveDownloadUrl('https://evil.example.com/file.xlsx'));
});

test('parseExcelRowsToMatches filters Column E (tour) to الدور التمهيدي, trims names, keeps 0 scores, and resolves exact logo URLs', () => {
  const rows = [
    ['team 1', 'score 1', 'score 2', 'team 2', 'tour'],
    ['BRISTOL ', 0, 0, 'SWANSEA CITY ', 'الدور التمهيدي'],
    [null, null, null, null, null],
    ['اولاد الزيبان ', 12, 10, 'بني مزاب ', 'دور المجموعات'],
    ['CARDIFF ', '', null, 'Liverpool ', '  الدور   التمهيدي  '],
    ['WATFORD ', 5, 3, 'MIDDLESBROUGH ', ''],
    ['اولاد زبانة', 49, 31, 'بني مزاب', 'FINAL!!'],
  ];

  const matches = parseExcelRowsToMatches(rows);
  assert.equal(matches.length, 2);

  assert.equal(matches[0].homeTeam.name, 'BRISTOL');
  assert.equal(matches[0].awayTeam.name, 'SWANSEA CITY');
  assert.equal(matches[0].homeScore, 0);
  assert.equal(matches[0].awayScore, 0);
  assert.equal(matches[0].stage, 'الدور التمهيدي');
  assert.equal(matches[0].homeTeam.logoUrl, '/logos/BRISTOL.PNG');
  assert.equal(matches[0].awayTeam.logoUrl, `/logos/${encodeURIComponent('SWANSEA CITY.png')}`);

  assert.equal(matches[1].homeTeam.name, 'CARDIFF');
  assert.equal(matches[1].awayTeam.name, 'Liverpool');
  assert.equal(matches[1].homeScore, null);
  assert.equal(matches[1].awayScore, null);
  assert.equal(matches[1].stage, 'الدور التمهيدي');
  assert.equal(matches[1].homeTeam.logoUrl, '/logos/CARDIFF.PNG');
  assert.equal(matches[1].awayTeam.logoUrl, '/logos/LIVERPOOL.png');
  assert.equal(matches[1].homeTotal, undefined);
  assert.equal(matches[1].awayTotal, undefined);
});

test('parseExcelRowsToMatches parses optional total1 and total2 columns and omits blanks or dashes', () => {
  const rows = [
    ['team 1', 'score 1', 'score 2', 'team 2', 'tour', 'total1', 'total2'],
    ['BRISTOL', 2, 1, 'SWANSEA CITY', 'الدور التمهيدي', 145, 0],
    ['CARDIFF', 3, 2, 'Liverpool', 'الدور التمهيدي', '', '-'],
    ['WATFORD', 1, 1, 'MIDDLESBROUGH', 'الدور التمهيدي', null, undefined],
  ];

  const matches = parseExcelRowsToMatches(rows);
  assert.equal(matches.length, 3);
  assert.equal(matches[0].homeTotal, 145);
  assert.equal(matches[0].awayTotal, 0);
  assert.equal('homeTotal' in matches[1], false);
  assert.equal('awayTotal' in matches[1], false);
  assert.equal('homeTotal' in matches[2], false);
  assert.equal('awayTotal' in matches[2], false);
});

test('getMatchesWithCache caches for 90s and coalesces concurrent requests', async () => {
  resetMatchesCacheForTests();
  let loaderCalls = 0;

  const loader = async () => {
    loaderCalls += 1;
    await new Promise((r) => setTimeout(r, 15));
    return { tournamentTitle: 'BATHA LEAGUE', matches: [], updatedAt: 'now' };
  };

  const t0 = 1_000_000;
  const [r1, r2, r3] = await Promise.all([
    getMatchesWithCache(t0, loader),
    getMatchesWithCache(t0, loader),
    getMatchesWithCache(t0, loader),
  ]);

  assert.equal(loaderCalls, 1);
  assert.equal(r1.cacheState, 'MISS');
  assert.equal(r2.cacheState, 'MISS');
  assert.equal(r3.cacheState, 'MISS');

  const hit = await getMatchesWithCache(Date.now() + 30_000, loader);
  assert.equal(hit.cacheState, 'HIT');
  assert.equal(loaderCalls, 1);

  assert.equal(
    CACHE_CONTROL_HEADER,
    'public, max-age=30, s-maxage=90, stale-while-revalidate=30',
  );
});
