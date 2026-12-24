import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { StandingEntry, StandingGroup } from '../types/match';
import { isArabicText } from '../utils/matchesService';

interface StandingsViewProps {
  groups: readonly StandingGroup[];
  isLoading: boolean;
  hasSheet: boolean;
  source: 'api' | 'empty' | 'error';
  onRetry: () => void;
}

function StandingTeamCell({ entry }: { entry: StandingEntry }) {
  const [logoFailed, setLogoFailed] = useState(false);
  const logoSrc = entry.logoUrl?.trim() || '';
  const nameIsArabic = isArabicText(entry.team);

  useEffect(() => {
    setLogoFailed(false);
  }, [logoSrc]);

  return (
    <div className="flex min-w-0 items-center gap-2">
      {logoSrc && !logoFailed && (
        <img
          src={logoSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setLogoFailed(true)}
          className="h-6 w-6 shrink-0 object-contain"
        />
      )}
      <span
        dir={nameIsArabic ? 'rtl' : 'ltr'}
        className="truncate text-xs sm:text-sm font-extrabold text-[#0F172A]"
      >
        {entry.team}
      </span>
    </div>
  );
}

function StandingsSkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]"
    >
      <div className="h-9 animate-pulse bg-[#FF3B30]/75" />
      <div className="divide-y divide-[#D5DCEE] p-3">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="flex items-center justify-between gap-3 py-2.5">
            <div className="h-4 w-6 animate-pulse rounded bg-[#CBD5E1]" />
            <div className="h-4 flex-1 animate-pulse rounded bg-[#CBD5E1]" />
            <div className="h-4 w-10 animate-pulse rounded bg-[#CBD5E1]" />
            <div className="h-4 w-12 animate-pulse rounded bg-[#CBD5E1]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function StandingsView({
  groups,
  isLoading,
  hasSheet,
  source,
  onRetry,
}: StandingsViewProps) {
  if (isLoading) {
    return (
      <section
        dir="rtl"
        aria-label="الترتيب"
        aria-busy="true"
        data-testid="standings-loading"
        className="grid w-full grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2"
      >
        <StandingsSkeletonCard />
        <StandingsSkeletonCard />
        <StandingsSkeletonCard />
        <StandingsSkeletonCard />
      </section>
    );
  }

  if (groups.length === 0) {
    const isError = source === 'error';
    const titleText = isError
      ? 'تعذّر تحميل بيانات الترتيب'
      : !hasSheet
        ? 'بيانات الترتيب غير مضافة بعد'
        : 'لا توجد مجموعات مسجلة في الترتيب';
    const helperText = isError
      ? 'يرجى التحقق من الاتصال بملف Excel والمحاولة مجدداً.'
      : 'أضف الصفحة Sheet2 إلى ملف Excel بالأعمدة: groupe، rank، team، points، total لعرض ترتيب المجموعات.';

    return (
      <section
        dir="rtl"
        aria-label="الترتيب"
        data-testid="standings-empty"
        className="mx-auto w-full max-w-[640px] overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]"
      >
        <div className="flex h-10 items-center justify-center bg-[#FF3B30] px-4">
          <h2 className="font-poster-arabic text-stroke-stage text-base sm:text-lg font-black">
            ترتيب المجموعات
          </h2>
        </div>
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-8 text-center">
          <p className="text-base sm:text-lg font-extrabold text-[#0F172A]">{titleText}</p>
          <p className="max-w-md text-xs sm:text-sm font-semibold leading-relaxed text-[#475569]">
            {helperText}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-1 inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0038C7] px-5 py-2 text-sm font-extrabold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD60A]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      dir="rtl"
      aria-label="ترتيب المجموعات"
      data-testid="standings-grid"
      className="grid w-full grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2"
    >
      {groups.map((group) => (
        <article
          key={group.groupe}
          data-testid={`standing-group-${group.groupe}`}
          aria-label={`المجموعة ${group.label}`}
          className="overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]"
        >
          <div className="flex h-10 items-center justify-between bg-[#FF3B30] px-4">
            <h2 className="font-poster-arabic text-stroke-stage text-base sm:text-lg font-black">
              المجموعة {group.label}
            </h2>
            <span
              dir="ltr"
              className="text-xs font-black tracking-[0.08em] text-white/95 uppercase"
            >
              Group {group.label}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table dir="rtl" className="w-full border-collapse text-right">
              <thead>
                <tr className="border-b-2 border-[#0038C7] bg-[#0B1B4D] text-[11px] sm:text-xs font-extrabold text-white">
                  <th scope="col" className="w-[54px] px-2.5 py-2.5 text-center whitespace-nowrap">
                    المركز
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right whitespace-nowrap">
                    الفريق
                  </th>
                  <th scope="col" className="w-[68px] px-2.5 py-2.5 text-center whitespace-nowrap">
                    النقاط
                  </th>
                  <th scope="col" className="w-[76px] px-2.5 py-2.5 text-center whitespace-nowrap">
                    المجموع
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DCEE] bg-white/85">
                {group.entries.map((entry, idx) => {
                  const isAdvancing = entry.rank <= 2;
                  return (
                    <tr
                      key={`${group.groupe}-${entry.rank}-${entry.team}-${idx}`}
                      data-testid="standing-row"
                      className={`transition-colors hover:bg-[#EAF0FC] ${
                        idx % 2 === 1 ? 'bg-[#F5F7FC]' : 'bg-white'
                      }`}
                    >
                      <td className="px-2.5 py-2.5 text-center">
                        <span
                          className={`inline-flex h-6 min-w-6 items-center justify-center rounded px-1 text-xs font-black tabular-nums ${
                            isAdvancing
                              ? 'bg-[#0038C7]/12 text-[#0038C7]'
                              : 'text-[#334155]'
                          }`}
                        >
                          {entry.rank}
                        </span>
                      </td>
                      <td className="max-w-[180px] px-3 py-2.5 sm:max-w-none">
                        <StandingTeamCell entry={entry} />
                      </td>
                      <td className="px-2.5 py-2.5 text-center text-sm font-black text-[#0F172A] tabular-nums">
                        {entry.points}
                      </td>
                      <td className="px-2.5 py-2.5 text-center text-xs sm:text-sm font-bold text-[#334155] tabular-nums">
                        {entry.total}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      ))}
    </section>
  );
}
