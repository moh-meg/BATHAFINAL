import {
  CACHE_CONTROL_HEADER,
  CACHE_TTL_MS,
  cleanCellString,
  createTimedCache,
  fetchXlsxBufferCached,
  readSheetRowsByName,
  resolveConfiguredShareUrl,
} from '../lib/oneDrive.js';
import {
  isAutoEventRequest,
  resolveCurrentFplEventWithCache,
  validateEventId,
} from '../lib/fpl.js';
import { DEFAULT_ONEDRIVE_SHARE_URL } from './matches.js';

export const VISIBILITY_SHEET_NAME = 'Sheet3';
const TEAM_OF_WEEK_LABEL = 'team of week';
const PLAYER_OF_WEEK_LABEL = 'player of week';

function normalizeSheet3Cell(value) {
  return cleanCellString(value).replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Reads Sheet3 visibility flags from Column A (label) and Column B (value).
 * Both `team of week` and `player of week` must equal `yes` (case-insensitive, trimmed).
 *
 * @param {unknown[][] | null | undefined} rows
 */
export function parseSheet3VisibilityGate(rows) {
  if (!Array.isArray(rows)) {
    return {
      hasSheet: false,
      teamOfWeekEnabled: false,
      playerOfWeekEnabled: false,
      isVisible: false,
    };
  }

  let teamOfWeekEnabled = false;
  let playerOfWeekEnabled = false;

  for (let i = 0; i < rows.length; i += 1) {
    const row = Array.isArray(rows[i]) ? rows[i] : [];
    const label = normalizeSheet3Cell(row[0]);
    const value = normalizeSheet3Cell(row[1]);

    if (label === TEAM_OF_WEEK_LABEL) {
      teamOfWeekEnabled = value === 'yes';
    } else if (label === PLAYER_OF_WEEK_LABEL) {
      playerOfWeekEnabled = value === 'yes';
    }
  }

  return {
    hasSheet: true,
    teamOfWeekEnabled,
    playerOfWeekEnabled,
    isVisible: teamOfWeekEnabled && playerOfWeekEnabled,
  };
}

async function fetchSheet3VisibilityFromOneDrive() {
  const targetUrl = resolveConfiguredShareUrl(
    process.env.ONEDRIVE_EXCEL_URL,
    DEFAULT_ONEDRIVE_SHARE_URL,
  );
  const buffer = await fetchXlsxBufferCached(targetUrl, CACHE_TTL_MS);
  const rows = readSheetRowsByName(buffer, VISIBILITY_SHEET_NAME);
  return parseSheet3VisibilityGate(rows);
}

const visibilityCache = createTimedCache(CACHE_TTL_MS);

export function resetTeamOfWeekCacheForTests() {
  visibilityCache.reset();
}

export async function getSheet3VisibilityWithCache(
  nowMs = Date.now(),
  loader = fetchSheet3VisibilityFromOneDrive,
) {
  return visibilityCache.get(nowMs, loader);
}

/**
 * Resolves only the Sheet3 visibility gate (`team of week` & `player of week` = `yes`).
 * Competition Best XI is built strictly from the players Excel file on the client—never
 * from external FPL TOTW endpoints.
 */
export async function resolveTeamOfWeekPayload(eventParam, deps = {}) {
  const nowMs = deps.nowMs ?? Date.now();
  const loadVisibility = deps.loadVisibility ?? (() => getSheet3VisibilityWithCache(nowMs));
  const resolveEvent = deps.resolveEvent ?? (() => resolveCurrentFplEventWithCache(nowMs));

  let gameweek;
  if (isAutoEventRequest(eventParam)) {
    const resolved = await resolveEvent();
    gameweek = resolved.gameweek;
  } else {
    gameweek = validateEventId(eventParam, null);
    if (!gameweek) {
      const resolved = await resolveEvent();
      gameweek = resolved.gameweek;
    }
  }

  let visibility;
  let cacheState = 'MISS';
  try {
    const visResult = await loadVisibility();
    visibility = visResult.payload;
    cacheState = visResult.cacheState;
  } catch (error) {
    console.error('[team-of-week][sheet3]', error instanceof Error ? error.message : String(error));
    visibility = {
      hasSheet: false,
      teamOfWeekEnabled: false,
      playerOfWeekEnabled: false,
      isVisible: false,
    };
  }

  return {
    cacheState,
    payload: {
      gameweek,
      event: gameweek,
      formation: '4-3-3',
      visibility,
      players: { gkp: [], def: [], mid: [], fwd: [] },
      totalPoints: 0,
      source: visibility.isVisible ? 'excel' : 'gated',
      updatedAt: new Date(nowMs).toISOString(),
    },
  };
}

export async function handler(event) {
  try {
    const query = event?.queryStringParameters || {};
    const { payload, cacheState } = await resolveTeamOfWeekPayload(query.event);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': CACHE_CONTROL_HEADER,
        'X-Team-Of-Week-Cache': cacheState,
      },
      body: JSON.stringify(payload),
    };
  } catch (error) {
    console.error('[team-of-week]', error instanceof Error ? error.message : String(error));
    return {
      statusCode: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        error: 'Failed to load Sheet3 visibility gate',
      }),
    };
  }
}
