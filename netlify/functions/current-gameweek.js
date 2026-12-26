import { resolveCurrentFplEventWithCache } from '../lib/fpl.js';

export const CURRENT_GAMEWEEK_CACHE_CONTROL =
  'public, max-age=120, s-maxage=600, stale-while-revalidate=120';

export async function handler() {
  try {
    const result = await resolveCurrentFplEventWithCache();
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': CURRENT_GAMEWEEK_CACHE_CONTROL,
      },
      body: JSON.stringify(result),
    };
  } catch (error) {
    console.error('[current-gameweek]', error instanceof Error ? error.message : String(error));
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        error: 'Failed to resolve current FPL gameweek.',
      }),
    };
  }
}
