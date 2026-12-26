import {
  FPL_SQUAD_CACHE_CONTROL,
  FplUpstreamError,
  getFplSquadWithCache,
  isAutoEventRequest,
  resolveCurrentFplEventWithCache,
  validateEntryId,
  validateEventId,
} from '../lib/fpl.js';
import { getPlayersWithCache, resolvePlayerScoreForEvent } from './players.js';

/**
 * @param {string | number} entryId
 * @param {Array<{ playerId?: string | number, playerScore?: number | null, scoresByEvent?: Record<number, number> }>} [players]
 * @param {number | null | undefined} [eventId]
 * @returns {number}
 */
export function resolveExcelPointsForEntry(entryId, players = [], eventId = null) {
  const targetId = String(entryId ?? '').trim();
  if (!targetId || !Array.isArray(players)) {
    return 0;
  }
  const matched = players.find(
    (item) => item && String(item.playerId ?? '').trim() === targetId,
  );
  if (!matched) {
    return 0;
  }
  const resolved = resolvePlayerScoreForEvent(matched, eventId);
  return typeof resolved === 'number' && Number.isFinite(resolved) ? resolved : 0;
}

export async function handler(event) {
  const query = event?.queryStringParameters || {};
  const entryId = validateEntryId(query.entryId);

  if (!entryId) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        errorCode: 'INVALID_ENTRY_ID',
        error: 'Invalid or missing FPL manager ID.',
      }),
    };
  }

  let eventId;
  if (isAutoEventRequest(query.event)) {
    const resolved = await resolveCurrentFplEventWithCache();
    eventId = resolved.gameweek;
  } else {
    eventId = validateEventId(query.event, null);
  }
  if (!eventId) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        errorCode: 'INVALID_EVENT',
        error: 'Invalid FPL gameweek.',
      }),
    };
  }

  try {
    const [{ payload, cacheState }, playersResult] = await Promise.all([
      getFplSquadWithCache(entryId, eventId),
      getPlayersWithCache().catch(() => null),
    ]);
    const excelPlayers = playersResult?.payload?.players ?? [];
    const excelEventPoints = resolveExcelPointsForEntry(entryId, excelPlayers, eventId);
    const responsePayload = {
      ...payload,
      event: eventId,
      gameweek: eventId,
      eventPoints: excelEventPoints,
    };

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': FPL_SQUAD_CACHE_CONTROL,
        'X-FPL-Squad-Cache': cacheState,
      },
      body: JSON.stringify(responsePayload),
    };
  } catch (error) {
    const statusCode = error instanceof FplUpstreamError ? error.statusCode : 502;
    const errorCode = error instanceof FplUpstreamError ? error.errorCode : 'UPSTREAM_UNAVAILABLE';
    const message =
      error instanceof Error ? error.message : 'Failed to load Fantasy Premier League squad.';

    console.error('[fpl-squad]', errorCode, message);

    return {
      statusCode,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        errorCode,
        error: message,
      }),
    };
  }
}
