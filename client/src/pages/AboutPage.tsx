import { SectionHeader } from '@/components/ui';

/** About Prayer Partner. */
export function AboutPage() {
  return (
    <>
      <SectionHeader
        title="About Prayer Partner"
        description="A focused app for prayer partners, lists, sessions, and daily reminders."
      />
      <div className="space-y-4">
        <p className="text-base leading-relaxed text-slate-700">
          Use <strong>Home</strong> for your streak and recent activity,{' '}
          <strong>Prayer Partners</strong> for individuals you pray for, and{' '}
          <strong>Prayer Lists</strong> to group partners and log list sessions.
        </p>
        <p className="text-base leading-relaxed text-slate-700">
          Sign in to sync your data across devices. Prayer Partner uses a
          separate database from our Bible app—accounts are per app.
        </p>
        <p className="text-base leading-relaxed text-slate-700">
          List sessions and partner sessions are tracked separately on detail
          pages; your home feed shows both with clear labels.
        </p>
      </div>
    </>
  );
}
