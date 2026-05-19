type Props = {
  onLoginWithGoogle: () => void;
};

/** Unauthenticated entry: sign in to use Prayer Partner. */
export function LandingPage({ onLoginWithGoogle }: Props) {
  return (
    <section className="mx-auto mt-8 max-w-2xl rounded-xl border border-slate-200 bg-white/90 p-6 shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Prayer Partner</h1>
      <p className="mt-3 text-base text-slate-700">
        Track prayer partners and lists, log prayer sessions, and keep daily
        reminders—all in one place. Sign in with the same account provider you
        use for our other apps.
      </p>
      <div className="mt-6">
        <button
          type="button"
          className="min-h-12 w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 sm:w-auto"
          onClick={onLoginWithGoogle}>
          Continue with Google
        </button>
      </div>
    </section>
  );
}
