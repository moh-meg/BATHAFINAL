import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ArabicFooter } from './components/ArabicFooter';
import { FplSquadModal } from './components/FplSquadModal';
import { HeroTitle } from './components/HeroTitle';
import { LeagueBrandBadge } from './components/LeagueBrandBadge';
import { MatchCard } from './components/MatchCard';
import { MatchCardSkeleton } from './components/MatchCardSkeleton';
import { PlayerOfTheWeekView } from './components/PlayerOfTheWeekView';
import { PosterBackground } from './components/PosterBackground';
import { ReducedPlayersModal } from './components/ReducedPlayersModal';
import { StandingsView } from './components/StandingsView';
import { computePlayerOfTheWeek } from './utils/playerOfTheWeek';
import type {
  FplSquadData,
  MatchItem,
  MatchReducedPlayersComparison,
  PlayerItem,
  StandingGroup,
  StandingsFetchResult,
  TeamCountsFetchResult,
  TeamOfWeekFetchResult,
  TeamPlayCounts,
  TeamPlayerBuckets,
} from './types/match';
import {
  DEFAULT_FPL_EVENT,
  fetchCurrentGameweekData,
  fetchMatchesData,
  fetchPlayersData,
  fetchStandingsData,
  fetchTeamCountsData,
  fetchTeamOfWeekData,
  getTeamCountsForTeam,
  normalizeTeamKey,
  resolveMatchReducedPlayersData,
} from './utils/matchesService';

type ActiveViewTab = 'matches' | 'standings' | 'potw';

const AUTO_REFRESH_INTERVAL_MS = 60_000;

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveViewTab>('matches');
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [standingsGroups, setStandingsGroups] = useState<StandingGroup[]>([]);
  const [standingsHasSheet, setStandingsHasSheet] = useState<boolean>(false);
  const [standingsSource, setStandingsSource] = useState<StandingsFetchResult['source']>('empty');
  const [isLoadingStandings, setIsLoadingStandings] = useState<boolean>(true);
  const [players, setPlayers] = useState<PlayerItem[]>([]);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState<boolean>(false);
  const [activeGameweek, setActiveGameweek] = useState<number>(DEFAULT_FPL_EVENT);
  const [teamCounts, setTeamCounts] = useState<Record<string, TeamPlayCounts>>({});
  const [teamPlayerBuckets, setTeamPlayerBuckets] = useState<Record<string, TeamPlayerBuckets>>({});
  const [isLoadingTeamCounts, setIsLoadingTeamCounts] = useState<boolean>(true);
  const [teamOfWeek, setTeamOfWeek] = useState<TeamOfWeekFetchResult | null>(null);
  const [isLoadingTeamOfWeek, setIsLoadingTeamOfWeek] = useState<boolean>(true);
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerItem | null>(null);
  const [selectedReducedMatch, setSelectedReducedMatch] = useState<MatchItem | null>(null);
  const [reducedComparison, setReducedComparison] = useState<MatchReducedPlayersComparison | null>(
    null,
  );
  const [isLoadingReducedPlayers, setIsLoadingReducedPlayers] = useState<boolean>(false);
  const hasLoadedPlayersRef = useRef(false);
  const playersRef = useRef<PlayerItem[]>([]);
  const activeGameweekRef = useRef<number>(DEFAULT_FPL_EVENT);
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

  const loadStandings = useCallback(async (isInitial: boolean) => {
    if (isInitial) {
      setIsLoadingStandings(true);
    }

    const result = await fetchStandingsData();
    setStandingsGroups(result.groups);
    setStandingsHasSheet(result.hasSheet);
    setStandingsSource(result.source);

    if (isInitial) {
      setIsLoadingStandings(false);
    }
  }, []);

  const loadTeamOfWeek = useCallback(
    async (isInitial: boolean, targetEvent?: number | null) => {
      if (isInitial) {
        setIsLoadingTeamOfWeek(true);
      }

      const result = await fetchTeamOfWeekData(targetEvent ?? null);
      setTeamOfWeek(result);

      if (isInitial) {
        setIsLoadingTeamOfWeek(false);
      }
    },
    [],
  );

  const loadTeamCounts = useCallback(
    async (loadedPlayers: readonly PlayerItem[], showSpinner: boolean, targetEvent?: number | null) => {
      if (showSpinner) {
        setIsLoadingTeamCounts(true);
      }
      const countsResult = await fetchTeamCountsData(loadedPlayers, targetEvent ?? null);
      const resolvedGw = countsResult.gameweek ?? countsResult.event;
      if (
        typeof resolvedGw === 'number' &&
        Number.isInteger(resolvedGw) &&
        resolvedGw >= 1 &&
        resolvedGw <= 38 &&
        resolvedGw !== activeGameweekRef.current
      ) {
        activeGameweekRef.current = resolvedGw;
        setActiveGameweek(resolvedGw);
      }
      teamCountsSourceRef.current = countsResult.source;
      setTeamCounts(countsResult.teams);
      if (countsResult.playerBuckets) {
        setTeamPlayerBuckets(countsResult.playerBuckets);
      }
      setIsLoadingTeamCounts(false);
    },
    [],
  );

  const loadPlayers = useCallback(
    async (showSpinner: boolean) => {
      if (showSpinner) {
        setIsLoadingPlayers(true);
      }

      const [result, gwResult] = await Promise.all([
        fetchPlayersData(),
        fetchCurrentGameweekData(),
      ]);
      activeGameweekRef.current = gwResult.gameweek;
      setActiveGameweek(gwResult.gameweek);
      playersRef.current = result.players;
      setPlayers(result.players);
      hasLoadedPlayersRef.current = true;

      if (showSpinner) {
        setIsLoadingPlayers(false);
      }

      void loadTeamCounts(
        result.players,
        false,
        gwResult.source === 'fallback' ? null : gwResult.gameweek,
      );
    },
    [loadTeamCounts],
  );

  useEffect(() => {
    let active = true;

    const runInitialLoad = async () => {
      const [matchesResult, playersResult, standingsResult, gwResult, totwResult] =
        await Promise.all([
          fetchMatchesData(),
          fetchPlayersData(),
          fetchStandingsData(),
          fetchCurrentGameweekData(),
          fetchTeamOfWeekData(null),
        ]);
      if (!active) {
        return;
      }
      activeGameweekRef.current = gwResult.gameweek;
      setActiveGameweek(gwResult.gameweek);
      setMatches(matchesResult.matches);
      setIsLoading(false);
      setStandingsGroups(standingsResult.groups);
      setStandingsHasSheet(standingsResult.hasSheet);
      setStandingsSource(standingsResult.source);
      setIsLoadingStandings(false);
      setTeamOfWeek(totwResult);
      setIsLoadingTeamOfWeek(false);
      playersRef.current = playersResult.players;
      setPlayers(playersResult.players);
      hasLoadedPlayersRef.current = true;

      const countsResult = await fetchTeamCountsData(
        playersResult.players,
        gwResult.source === 'fallback' ? null : gwResult.gameweek,
      );
      if (!active) {
        return;
      }
      const resolvedGw = countsResult.gameweek ?? countsResult.event;
      if (
        typeof resolvedGw === 'number' &&
        Number.isInteger(resolvedGw) &&
        resolvedGw >= 1 &&
        resolvedGw <= 38 &&
        resolvedGw !== activeGameweekRef.current
      ) {
        activeGameweekRef.current = resolvedGw;
        setActiveGameweek(resolvedGw);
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
        void loadStandings(false);
        void loadPlayers(false);
        void loadTeamOfWeek(false, activeGameweekRef.current);
      }
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [loadMatches, loadPlayers, loadStandings, loadTeamOfWeek]);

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
        event: activeGameweekRef.current,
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

          if (import.meta.env.DEV && res.debugSummary) {
            const { event, home, away } = res.debugSummary;
            console.debug(`[reduced-players][GW${event}] ${home.teamName} vs ${away.teamName}`, {
              home: {
                members: `${home.resolvedMembers}/${home.memberCount}`,
                raw: home.rawSlots,
                weighted: home.weightedBuckets,
                counts: home.teamCounts,
                badges: home.reducedBadges,
              },
              away: {
                members: `${away.resolvedMembers}/${away.memberCount}`,
                raw: away.rawSlots,
                weighted: away.weightedBuckets,
                counts: away.teamCounts,
                badges: away.reducedBadges,
              },
            });
            if (home.mismatchWarning || away.mismatchWarning) {
              console.warn('[reduced-players][mismatch]', {
                home: home.mismatchWarning,
                away: away.mismatchWarning,
              });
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

  const playerOfTheWeek = useMemo(
    () => computePlayerOfTheWeek(players, activeGameweek, 10),
    [players, activeGameweek],
  );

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

          {/* Centered Hero + Toggle + Match Cards / Group Standings */}
          <main
            className={`mx-auto flex w-full flex-1 flex-col items-center justify-start pb-4 ${
              activeTab === 'standings' ? 'max-w-[1040px]' : 'max-w-[850px]'
            }`}
          >
            <HeroTitle />

            {/* Matches / Standings / Player of the Week Toggle */}
            <div
              role="tablist"
              dir="rtl"
              aria-label="أقسام البطولة"
              data-testid="view-toggle"
              className="mb-5 sm:mb-7 inline-flex items-center gap-1 rounded-lg bg-[#08153E] p-1 shadow-[0_8px_24px_rgba(0,18,74,0.38)] ring-1 ring-white/20"
            >
              <button
                type="button"
                role="tab"
                id="tab-matches"
                aria-selected={activeTab === 'matches'}
                aria-controls="panel-matches"
                data-testid="tab-matches"
                onClick={() => setActiveTab('matches')}
                className={`min-h-[44px] cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 sm:px-6 text-xs sm:text-base font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD60A] ${
                  activeTab === 'matches'
                    ? 'bg-[#FFD60A] text-[#0B1B4D] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                نتائج المباريات
              </button>
              <button
                type="button"
                role="tab"
                id="tab-standings"
                aria-selected={activeTab === 'standings'}
                aria-controls="panel-standings"
                data-testid="tab-standings"
                onClick={() => setActiveTab('standings')}
                className={`min-h-[44px] cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 sm:px-6 text-xs sm:text-base font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD60A] ${
                  activeTab === 'standings'
                    ? 'bg-[#FFD60A] text-[#0B1B4D] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                الترتيب
              </button>
              <button
                type="button"
                role="tab"
                id="tab-potw"
                aria-selected={activeTab === 'potw'}
                aria-controls="panel-potw"
                data-testid="tab-potw"
                onClick={() => setActiveTab('potw')}
                className={`min-h-[44px] cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 sm:px-6 text-xs sm:text-base font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD60A] ${
                  activeTab === 'potw'
                    ? 'bg-[#FFD60A] text-[#0B1B4D] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                لاعب الأسبوع
              </button>
            </div>

            {activeTab === 'matches' ? (
              <section
                id="panel-matches"
                role="tabpanel"
                aria-labelledby="tab-matches"
                aria-busy={isLoading}
                className="flex w-full flex-col gap-5 sm:gap-7 md:gap-8"
              >
                {isLoading ? (
                  <>
                    <MatchCardSkeleton />
                    <MatchCardSkeleton />
                  </>
                ) : matches.length === 0 ? (
                  <div
                    dir="rtl"
                    data-testid="matches-empty"
                    className="mx-auto w-full max-w-[640px] overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]"
                  >
                    <div className="flex h-10 items-center justify-center bg-[#FF3B30] px-4">
                      <h2 className="font-poster-arabic text-stroke-stage text-base sm:text-lg font-black">
                        الدور التمهيدي
                      </h2>
                    </div>
                    <p className="px-6 py-8 text-center text-sm sm:text-base font-bold text-[#334155]">
                      لا توجد مباريات مسجلة في الدور التمهيدي حالياً.
                    </p>
                  </div>
                ) : (
                  matches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      players={players}
                      activeGameweek={activeGameweek}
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
            ) : activeTab === 'standings' ? (
              <div
                id="panel-standings"
                role="tabpanel"
                aria-labelledby="tab-standings"
                className="w-full"
              >
                <StandingsView
                  groups={standingsGroups}
                  isLoading={isLoadingStandings}
                  hasSheet={standingsHasSheet}
                  source={standingsSource}
                  onRetry={() => void loadStandings(true)}
                />
              </div>
            ) : (
              <div
                id="panel-potw"
                role="tabpanel"
                aria-labelledby="tab-potw"
                className="w-full"
              >
                <PlayerOfTheWeekView
                  summary={playerOfTheWeek}
                  players={players}
                  activeGameweek={activeGameweek}
                  visibility={teamOfWeek?.visibility ?? null}
                  isLoading={
                    isLoadingTeamOfWeek ||
                    isLoadingPlayers ||
                    (!hasLoadedPlayersRef.current && players.length === 0)
                  }
                  onSelectPlayer={handleSelectPlayer}
                />
              </div>
            )}
          </main>

          {/* Centered Arabic Footer */}
          <ArabicFooter />
        </div>

        <FplSquadModal
          player={selectedPlayer}
          players={players}
          activeGameweek={activeGameweek}
          onGameweekResolved={(gw) => {
            if (gw !== activeGameweekRef.current) {
              activeGameweekRef.current = gw;
              setActiveGameweek(gw);
            }
          }}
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
