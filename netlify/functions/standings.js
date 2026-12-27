import {
  CACHE_CONTROL_HEADER,
  CACHE_TTL_MS,
  cleanCellString,
  createTimedCache,
  fetchXlsxBufferCached,
  readSheetRowsByName,
  resolveConfiguredShareUrl,
} from '../lib/oneDrive.js';
import { hasKnownTeamLogo, resolveExactTeamLogoUrl } from '../lib/teamLogos.js';
import { DEFAULT_ONEDRIVE_SHARE_URL } from './matches.js';

export const STANDINGS_SHEET_NAME = 'Sheet2';

const GROUP_SORT_ORDER = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function parseNumericCell(value, fallback = 0) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  const cleaned = cleanCellString(value).replace(/,/g, '.');
  if (!cleaned || cleaned === '-') {
    return fallback;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function resolveStandingsColumnIndices(headerRow) {
  const defaults = {
    groupe: 0,
    rank: 1,
    team: 2,
    points: 3,
    total: 4,
  };

  if (!Array.isArray(headerRow) || headerRow.length === 0) {
    return defaults;
  }

  const normalized = headerRow.map((cell) => cleanCellString(cell).toLowerCase());
  const findIdx = (names, fallback) => {
    const idx = normalized.findIndex((header) => names.includes(header));
    return idx >= 0 ? idx : fallback;
  };

  return {
    groupe: findIdx(['groupe', 'group'], defaults.groupe),
    rank: findIdx(['rank', 'pos', 'position'], defaults.rank),
    team: findIdx(['team', 'club', 'name'], defaults.team),
    points: findIdx(['points', 'pts', 'point'], defaults.points),
    total: findIdx(['total', 'score', 'tot'], defaults.total),
  };
}

function compareGroupKeys(a, b) {
  const idxA = GROUP_SORT_ORDER.indexOf(a);
  const idxB = GROUP_SORT_ORDER.indexOf(b);
  if (idxA !== -1 && idxB !== -1) {
    return idxA - idxB;
  }
  if (idxA !== -1) {
    return -1;
  }
  if (idxB !== -1) {
    return 1;
  }
  return a.localeCompare(b);
}

/**
 * Parses Sheet2 rows with columns: groupe, rank, team, points, total.
 * Returns groups sorted a -> h, with rows sorted by rank ascending.
 *
 * @param {unknown[][]} rows
 */
export function parseExcelRowsToStandings(rows) {
  if (!Array.isArray(rows) || rows.length <= 1) {
    return [];
  }

  const cols = resolveStandingsColumnIndices(rows[0]);
  /** @type {Map<string, Array<{ groupe: string, rank: number, team: string, logoUrl?: string, points: number, total: number }>>} */
  const groupsMap = new Map();

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = Array.isArray(rows[rowIndex]) ? rows[rowIndex] : [];
    const rawGroup = cleanCellString(row[cols.groupe]).toLowerCase();
    const team = cleanCellString(row[cols.team]);

    if (!rawGroup || !team) {
      continue;
    }

    const rankRaw = parseNumericCell(row[cols.rank], NaN);
    const rank = Number.isFinite(rankRaw) && rankRaw > 0 ? Math.floor(rankRaw) : 99;
    const points = parseNumericCell(row[cols.points], 0);
    const total = parseNumericCell(row[cols.total], 0);

    const entry = {
      groupe: rawGroup,
      rank,
      team,
      ...(hasKnownTeamLogo(team) ? { logoUrl: resolveExactTeamLogoUrl(team) } : {}),
      points,
      total,
    };

    const existing = groupsMap.get(rawGroup);
    if (existing) {
      existing.push(entry);
    } else {
      groupsMap.set(rawGroup, [entry]);
    }
  }

  return Array.from(groupsMap.entries())
    .sort(([keyA], [keyB]) => compareGroupKeys(keyA, keyB))
    .map(([groupe, entries]) => ({
      groupe,
      label: groupe.toUpperCase(),
      entries: entries.sort((a, b) => a.rank - b.rank),
    }));
}

async function fetchAndParseOneDriveStandings() {
  const targetUrl = resolveConfiguredShareUrl(
    process.env.ONEDRIVE_EXCEL_URL,
    DEFAULT_ONEDRIVE_SHARE_URL,
  );
  const buffer = await fetchXlsxBufferCached(targetUrl, CACHE_TTL_MS);
  const rows = readSheetRowsByName(buffer, STANDINGS_SHEET_NAME);

  if (!rows) {
    return {
      sheetName: STANDINGS_SHEET_NAME,
      hasSheet: false,
      groups: [],
      updatedAt: new Date().toISOString(),
    };
  }

  const groups = parseExcelRowsToStandings(rows);

  return {
    sheetName: STANDINGS_SHEET_NAME,
    hasSheet: true,
    groups,
    updatedAt: new Date().toISOString(),
  };
}

const standingsCache = createTimedCache(CACHE_TTL_MS);

export function resetStandingsCacheForTests() {
  standingsCache.reset();
}

export async function getStandingsWithCache(
  nowMs = Date.now(),
  loader = fetchAndParseOneDriveStandings,
) {
  return standingsCache.get(nowMs, loader);
}

export async function handler() {
  try {
    const { payload, cacheState } = await getStandingsWithCache();
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': CACHE_CONTROL_HEADER,
        'X-Standings-Cache': cacheState,
      },
      body: JSON.stringify(payload),
    };
  } catch (error) {
    console.error('[standings]', error instanceof Error ? error.message : String(error));
    return {
      statusCode: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        error: 'Failed to load standings data from OneDrive Sheet2',
      }),
    };
  }
}
