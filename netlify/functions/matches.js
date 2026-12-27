import {
  buildOneDriveDownloadCandidates as buildCandidates,
  CACHE_CONTROL_HEADER,
  CACHE_TTL_MS,
  cleanCellString,
  createTimedCache,
  encodeOneDriveShareId,
  fetchXlsxBufferCached,
  isValidXlsxBuffer,
  parseCellScore,
  readFirstSheetRows,
  resolveConfiguredShareUrl,
} from '../lib/oneDrive.js';

import { resolveExactTeamLogoUrl } from '../lib/teamLogos.js';

export const DEFAULT_ONEDRIVE_SHARE_URL =
  'https://1drv.ms/x/c/13310541d7ff2949/IQBdMUonvKKTR7DCRHnnSy6BAcCuuC3unPSI17-EBv0L5wI?e=bQg2Ua';

export const PRELIMINARY_ROUND_TOUR = 'الدور التمهيدي';

export {
  CACHE_CONTROL_HEADER,
  CACHE_TTL_MS,
  encodeOneDriveShareId,
  isValidXlsxBuffer,
  parseCellScore,
};

export function normalizeTourLabel(rawTour) {
  if (typeof rawTour !== 'string') {
    return '';
  }
  return rawTour
    .replace(/[\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isPreliminaryRoundTour(rawTour) {
  const normalized = normalizeTourLabel(rawTour);
  if (!normalized) {
    return false;
  }
  return normalized === PRELIMINARY_ROUND_TOUR;
}

export function buildOneDriveDownloadCandidates(inputUrl = DEFAULT_ONEDRIVE_SHARE_URL) {
  return buildCandidates(inputUrl);
}

export function resolveOneDriveDownloadUrl(inputUrl = DEFAULT_ONEDRIVE_SHARE_URL) {
  return buildCandidates(inputUrl)[0];
}

function buildTeamInfo(name, fallbackId) {
  const trimmed = name.trim();
  return {
    id: fallbackId,
    name: trimmed,
    shortName: trimmed,
    logoUrl: resolveExactTeamLogoUrl(trimmed),
    primaryColor: '#0038C7',
    secondaryColor: '#FFFFFF',
  };
}

function resolveMatchStage(rawStage) {
  const cleaned = normalizeTourLabel(rawStage);
  if (!cleaned) {
    return PRELIMINARY_ROUND_TOUR;
  }
  return cleaned;
}

function resolveAggregateTotalColumns(headerRow) {
  if (!Array.isArray(headerRow) || headerRow.length === 0) {
    return { homeTotalCol: -1, awayTotalCol: -1 };
  }
  const normalized = headerRow.map((cell) =>
    cleanCellString(cell).toLowerCase().replace(/\s+/g, ' '),
  );
  const homeTotalCol = normalized.findIndex((h) =>
    ['total1', 'total 1', 'total_1', 'agg1', 'aggregate1'].includes(h),
  );
  const awayTotalCol = normalized.findIndex((h) =>
    ['total2', 'total 2', 'total_2', 'agg2', 'aggregate2'].includes(h),
  );
  return { homeTotalCol, awayTotalCol };
}

export function parseOptionalAggregateTotal(value) {
  if (value === undefined || value === null) {
    return null;
  }
  const str = String(value).trim();
  if (!str || str === '-') {
    return null;
  }
  const num = Number(str.replace(/,/g, '.'));
  return Number.isFinite(num) ? num : null;
}

export function parseExcelRowsToMatches(rows) {
  if (!Array.isArray(rows) || rows.length <= 1) {
    return [];
  }

  const { homeTotalCol, awayTotalCol } = resolveAggregateTotalColumns(rows[0]);
  const matches = [];

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = Array.isArray(rows[rowIndex]) ? rows[rowIndex] : [];
    const homeName = cleanCellString(row[0]);
    const homeScore = parseCellScore(row[1]);
    const awayScore = parseCellScore(row[2]);
    const awayName = cleanCellString(row[3]);
    const tourCell = cleanCellString(row[4]);

    if (!homeName && !awayName && homeScore === null && awayScore === null) {
      continue;
    }
    if (!homeName || !awayName) {
      continue;
    }
    if (!isPreliminaryRoundTour(tourCell)) {
      continue;
    }

    const stage = resolveMatchStage(tourCell);
    const hasScores = homeScore !== null && awayScore !== null;
    const homeTotal = homeTotalCol >= 0 ? parseOptionalAggregateTotal(row[homeTotalCol]) : null;
    const awayTotal = awayTotalCol >= 0 ? parseOptionalAggregateTotal(row[awayTotalCol]) : null;

    matches.push({
      id: `match-${rowIndex}`,
      stage,
      homeTeam: buildTeamInfo(homeName, `home-${rowIndex}`),
      awayTeam: buildTeamInfo(awayName, `away-${rowIndex}`),
      homeScore,
      awayScore,
      ...(homeTotal !== null ? { homeTotal } : {}),
      ...(awayTotal !== null ? { awayTotal } : {}),
      status: hasScores ? 'finished' : 'upcoming',
    });
  }

  return matches;
}

async function fetchAndParseOneDriveMatches() {
  const targetUrl = resolveConfiguredShareUrl(
    process.env.ONEDRIVE_EXCEL_URL,
    DEFAULT_ONEDRIVE_SHARE_URL,
  );
  const buffer = await fetchXlsxBufferCached(targetUrl, CACHE_TTL_MS);
  const rows = readFirstSheetRows(buffer);
  const matches = parseExcelRowsToMatches(rows);

  return {
    tournamentTitle: 'BATHA LEAGUE',
    matches,
    updatedAt: new Date().toISOString(),
  };
}

const matchesCache = createTimedCache(CACHE_TTL_MS);

export function resetMatchesCacheForTests() {
  matchesCache.reset();
}

export async function getMatchesWithCache(
  nowMs = Date.now(),
  loader = fetchAndParseOneDriveMatches,
) {
  return matchesCache.get(nowMs, loader);
}

export async function handler() {
  try {
    const { payload, cacheState } = await getMatchesWithCache();
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': CACHE_CONTROL_HEADER,
        'X-Matches-Cache': cacheState,
      },
      body: JSON.stringify(payload),
    };
  } catch (error) {
    console.error('[matches]', error instanceof Error ? error.message : String(error));
    return {
      statusCode: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        error: 'Failed to load live match data from OneDrive',
      }),
    };
  }
}
