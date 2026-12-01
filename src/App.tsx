import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ArabicFooter } from './components/ArabicFooter';
import { FplSquadModal } from './components/FplSquadModal';
import { HeroTitle } from './components/HeroTitle';
import { LeagueBrandBadge } from './components/LeagueBrandBadge';
import { MatchCard } from './components/MatchCard';
import { MatchCardSkeleton } from './components/MatchCardSkeleton';
import { PosterBackground } from './components/PosterBackground';
import { ReducedPlayersModal } from './components/ReducedPlayersModal';
import type {
  FplSquadData,
  MatchItem,
  MatchReducedPlayersComparison,
  PlayerItem,
  TeamCountsFetchResult,
  TeamPlayCounts,
  TeamPlayerBuckets,
} from './types/match';
import {
  DEFAULT_FPL_EVENT,
  fetchMatchesData,
  fetchPlayersData,
  fetchTeamCountsData,
  getTeamCountsForTeam,
  normalizeTeamKey,
  resolveMatchReducedPlayersData,
} from './utils/matchesService';

const AUTO_REFRESH_INTERVAL_MS = 60_000;

export default function App() {
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [players, setPlayers] = useState<PlayerItem[]>([]);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState<boolean>(false);
  const [teamCounts, setTeamCounts] = useState<Record<string, TeamPlayCounts>>({});
  const [teamPlayerBuckets, setTeamPlayerBuckets] = useState<Record<string, TeamPlayerBuckets>>({});
  const [isLoadingTeamCounts, setIsLoadingTeamCounts] = useState<boolean>(true);
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerItem | null>(null);
  const [selectedReducedMatch, setSelectedReducedMatch] = useState<MatchItem | null>(null);
  const [reducedComparison, setReducedComparison] = useState<MatchReducedPlayersComparison | null>(
    null,
  );
  const [isLoadingReducedPlayers, setIsLoadingReducedPlayers] = useState<boolean>(false);
  const hasLoadedPlayersRef = useRef(false);
  const playersRef = useRef<PlayerItem[]>([]);
  const loadedSquadsRef = useRef<Map<string, FplSquadData | null>>(new Map());
  const teamCountsSourceRef = useRef<TeamCountsFetchResult['source']>('empty');
  const reducedRequestSeqRef = useRef(0);

  const loadMatches = useCallback(async (isInitial: boolean) => {
    if (isInitial) {
      setIsLoading(true);
    }

    const result = await fetchMatchesData();
    setMatches(result.matches);

    if (isInitial) {
      setIsLoading(false);
    }
  }, []);

  const loadTeamCounts = useCallback(async (loadedPlayers: readonly PlayerItem[], showSpinner: boolean) => {
    if (showSpinner) {
      setIsLoadingTeamCounts(true);
    }
    const countsResult = await fetchTeamCountsData(loadedPlayers, DEFAULT_FPL_EVENT);
    teamCountsSourceRef.current = countsResult.source;
    setTeamCounts(countsResult.teams);
    if (countsResult.playerBuckets) {
      setTeamPlayerBuckets(countsResult.playerBuckets);
    }
    setIsLoadingTeamCounts(false);
  }, []);

  const loadPlayers = useCallback(
    async (showSpinner: boolean) => {
      if (showSpinner) {
        setIsLoadingPlayers(true);
      }

      const result = await fetchPlayersData();
      playersRef.current = result.players;
      setPlayers(result.players);
      hasLoadedPlayersRef.current = true;

      if (showSpinner) {
        setIsLoadingPlayers(false);
      }

      void loadTeamCounts(result.players, false);
    },
    [loadTeamCounts],
  );

  useEffect(() => {
    let active = true;

    const runInitialLoad = async () => {
      const [matchesResult, playersResult] = await Promise.all([
        fetchMatchesData(),
        fetchPlayersData(),
      ]);
      if (!active) {
        return;
      }
      setMatches(matchesResult.matches);
      setIsLoading(false);
      playersRef.current = playersResult.players;
      setPlayers(playersResult.players);
      hasLoadedPlayersRef.current = true;

      const countsResult = await fetchTeamCountsData(playersResult.players, DEFAULT_FPL_EVENT);
      if (!active) {
        return;
      }
      teamCountsSourceRef.current = countsResult.source;
      setTeamCounts(countsResult.teams);
      if (countsResult.playerBuckets) {
        setTeamPlayerBuckets(countsResult.playerBuckets);
      }
      setIsLoadingTeamCounts(false);
    };

    void runInitialLoad();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadMatches(false);
        void loadPlayers(false);
      }
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [loadMatches, loadPlayers]);

  const handleToggleMatch = useCallback(
    (matchId: string) => {
      setSelectedPlayer(null);
      setExpandedMatchId((prev) => {
        const nextId = prev === matchId ? null : matchId;
        if (nextId !== null && !hasLoadedPlayersRef.current && !isLoadingPlayers) {
          void loadPlayers(true);
        }
        return nextId;
      });
    },
    [isLoadingPlayers, loadPlayers],
  );

  const handleSelectPlayer = useCallback((player: PlayerItem) => {
    setSelectedPlayer(player);
  }, []);

  const handleCloseSquadModal = useCallback(() => {
    setSelectedPlayer(null);
  }, []);

  const handleOpenReducedPlayers = useCallback(
    (match: MatchItem) => {
      const reqId = reducedRequestSeqRef.current + 1;
      reducedRequestSeqRef.current = reqId;
      setSelectedReducedMatch(match);
      setReducedComparison(null);
      setIsLoadingReducedPlayers(true);

      void resolveMatchReducedPlayersData({
        match,
        players: playersRef.current,
        event: DEFAULT_FPL_EVENT,
        existingSquadsByEntryId: loadedSquadsRef.current,
        existingTeamCounts: teamCounts,
        existingPlayerBuckets: teamPlayerBuckets,
        teamCountsSource: teamCountsSourceRef.current,
      })
        .then((res) => {
          if (reducedRequestSeqRef.current !== reqId) {
            return;
          }

          if (res.players.length > 0 && playersRef.current.length === 0) {
            playersRef.current = [...res.players];
            setPlayers([...res.players]);
            hasLoadedPlayersRef.current = true;
          }

          if (res.resolvedRealSquadCount > 0) {
            for (const [entryId, squad] of res.squadsByEntryId.entries()) {
              if (squad) {
                loadedSquadsRef.current.set(entryId, squad);
              }
            }
            const homeKey = normalizeTeamKey(match.homeTeam.name);
            const awayKey = normalizeTeamKey(match.awayTeam.name);
            setTeamPlayerBuckets((prev) => ({
              ...prev,
              ...(homeKey ? { [homeKey]: res.homeBuckets } : {}),
              ...(awayKey ? { [awayKey]: res.awayBuckets } : {}),
            }));
            if (res.homeCounts || res.awayCounts) {
              setTeamCounts((prev) => ({
                ...prev,
                ...(homeKey && res.homeCounts ? { [homeKey]: res.homeCounts } : {}),
                ...(awayKey && res.awayCounts ? { [awayKey]: res.awayCounts } : {}),
              }));
            }
          }

          setReducedComparison(res.comparison);
          setIsLoadingReducedPlayers(false);
        })
        .catch(() => {
          if (reducedRequestSeqRef.current !== reqId) {
            return;
          }
          setReducedComparison({
            home: { live: [], upcoming: [] },
            away: { live: [], upcoming: [] },
          });
          setIsLoadingReducedPlayers(false);
        });
    },
    [teamCounts, teamPlayerBuckets],
  );

  const handleCloseReducedPlayers = useCallback(() => {
    reducedRequestSeqRef.current += 1;
    setSelectedReducedMatch(null);
    setReducedComparison(null);
    setIsLoadingReducedPlayers(false);
  }, []);

  const leagueLogoUrl =
    typeof import.meta.env.VITE_LEAGUE_LOGO_URL === 'string' &&
    import.meta.env.VITE_LEAGUE_LOGO_URL.trim()
      ? import.meta.env.VITE_LEAGUE_LOGO_URL.trim()
      : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden px-4 py-4 sm:px-8 sm:py-6 md:px-10 md:py-7">
        <PosterBackground />

        <div className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-1 flex-col">
          {/* Top-Left Branding */}
          <div className="flex w-full items-start justify-start">
            <LeagueBrandBadge logoUrl={leagueLogoUrl} />
          </div>

          {/* Centered Hero + Match Cards */}
          <main className="mx-auto flex w-full max-w-[850px] flex-1 flex-col items-center justify-center pb-4">
            <HeroTitle />

            <section
              aria-label="Match Results"
              aria-busy={isLoading}
              className="flex w-full flex-col gap-5 sm:gap-7 md:gap-8"
            >
              {isLoading ? (
                <>
                  <MatchCardSkeleton />
                  <MatchCardSkeleton />
                </>
              ) : (
                matches.map((match) => (
                  <MatchCard
                    key={match.id}
                    match={match}
                    players={players}
                    isLoadingPlayers={isLoadingPlayers}
                    homeCounts={getTeamCountsForTeam(teamCounts, match.homeTeam.name)}
                    awayCounts={getTeamCountsForTeam(teamCounts, match.awayTeam.name)}
                    isLoadingCounts={isLoadingTeamCounts}
                    isExpanded={expandedMatchId === match.id}
                    onToggle={() => handleToggleMatch(match.id)}
                    onOpenReducedPlayers={() => handleOpenReducedPlayers(match)}
                    selectedPlayerId={selectedPlayer?.id ?? null}
                    onSelectPlayer={handleSelectPlayer}
                  />
                ))
              )}
            </section>
          </main>

          {/* Centered Arabic Footer */}
          <ArabicFooter />
        </div>

        <FplSquadModal
          player={selectedPlayer}
          players={players}
          onClose={handleCloseSquadModal}
        />

        <ReducedPlayersModal
          match={selectedReducedMatch}
          comparison={reducedComparison}
          isLoading={isLoadingReducedPlayers}
          onClose={handleCloseReducedPlayers}
        />
      </div>
    </MotionConfig>
  );
}
