import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { RecentPrayerSession } from '@shared/prayer-contracts';
import { Button, Card, SectionHeader } from '@/components/ui';
import { PrayerHubInsightsBar } from '@/features/prayer/PrayerHubInsightsBar';
import { readRecentPrayerSessions } from '@/features/prayer/prayer-sessions-api';
import { usePrayerPageInsights } from '@/features/prayer/use-prayer-page-insights';

export function HomePage() {
  const {
    insights,
    insightsLoading,
    insightsError,
    setInsights,
  } = usePrayerPageInsights();
  const [recent, setRecent] = useState<RecentPrayerSession[]>([]);
  const [recentError, setRecentError] = useState('');
  const [isRecentLoading, setIsRecentLoading] = useState(true);

  const loadRecent = useCallback(async () => {
    setIsRecentLoading(true);
    setRecentError('');
    try {
      const rows = await readRecentPrayerSessions(15);
      setRecent(rows);
    } catch (err) {
      setRecent([]);
      setRecentError(
        err instanceof Error ? err.message : 'Could not load recent activity.',
      );
    } finally {
      setIsRecentLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  return (
    <>
      <SectionHeader
        title="Home"
        description="Your prayer streak, recent sessions, and quick links to partners and lists."
      />
      <PrayerHubInsightsBar
        insights={insights}
        isLoading={insightsLoading}
        loadError={insightsError}
        onInsightsUpdated={setInsights}
        onOpenFilters={() => {}}
        activeFilterCount={0}
      />
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link to="/prayer-partners">
          <Card className="border p-4 transition hover:border-indigo-300">
            <p className="text-base font-semibold text-slate-900">
              Prayer partners
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Manage people you pray for and log partner-only sessions.
            </p>
          </Card>
        </Link>
        <Link to="/prayer-lists">
          <Card className="border p-4 transition hover:border-indigo-300">
            <p className="text-base font-semibold text-slate-900">
              Prayer lists
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Group partners and log list prayer sessions.
            </p>
          </Card>
        </Link>
      </div>
      <Card className="border p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-800">
            Recent prayer activity
          </h2>
          <Button variant="ghost" onClick={() => void loadRecent()}>
            Refresh
          </Button>
        </div>
        {isRecentLoading ? (
          <p className="text-sm text-slate-600">Loading recent sessions…</p>
        ) : recentError ? (
          <p className="text-sm text-red-700">{recentError}</p>
        ) : recent.length === 0 ? (
          <p className="text-sm text-slate-600">
            No sessions yet. Pray from a partner or list to see activity here.
          </p>
        ) : (
          <ul className="space-y-2">
            {recent.map((session) => (
              <li
                key={session.prayerSessionId}
                className="rounded-md border border-slate-200 px-3 py-2">
                <p className="text-sm font-medium text-slate-900">
                  {session.label}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(session.createdAt).toLocaleString()}
                </p>
                {session.note ? (
                  <p className="mt-1 text-sm text-slate-700">{session.note}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
