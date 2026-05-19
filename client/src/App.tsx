import { NavLinkButton } from '@/components/app/NavLinkButton';
import { BrandLockup } from '@/components/app/BrandLockup';
import { MenuHeader } from '@/components/app/MenuHeader';
import { useToast } from '@/components/app/toast-context';
import {
  Button,
  EmptyState,
  Input,
  ModalShell,
  SettingHelpModal,
} from '@/components/ui';
import { LandingPage } from '@/pages/LandingPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { trackEvent } from '@/lib/telemetry';
import type {
  AuthFailureReason,
  AuthRedirectOutcome,
  AuthSocialProvider,
} from '@shared/auth-contracts';
import {
  logout as logoutAuth,
  readAuthMe,
  redirectToLogin,
  updateAuthProfile,
} from '@/features/auth/auth-api';
import { useAppDispatch, useAppState } from '@/state';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';

const HomePage = lazy(async () => ({
  default: (await import('@/pages/HomePage')).HomePage,
}));
const AboutPage = lazy(async () => ({
  default: (await import('@/pages/AboutPage')).AboutPage,
}));
const PrayerPartnersPage = lazy(async () => ({
  default: (await import('@/pages/PrayerPartnersPage')).PrayerPartnersPage,
}));
const PrayerPartnerDetailPage = lazy(async () => ({
  default: (await import('@/pages/PrayerPartnerDetailPage'))
    .PrayerPartnerDetailPage,
}));
const PrayerListsPage = lazy(async () => ({
  default: (await import('@/pages/PrayerListsPage')).PrayerListsPage,
}));
const PrayerListDetailPage = lazy(async () => ({
  default: (await import('@/pages/PrayerListDetailPage')).PrayerListDetailPage,
}));
const AdminPage = lazy(async () => ({
  default: (await import('@/pages/AdminPage')).AdminPage,
}));

function RequireAuth({
  authSession,
  children,
}: {
  authSession: { userId: string } | null;
  children: ReactNode;
}) {
  if (!authSession) {
    return (
      <EmptyState
        title="Sign in required"
        description="Sign in to use Prayer Partner."
      />
    );
  }
  return children;
}

/** Prayer Partner app shell and routes. */
export default function App() {
  const { showToast } = useToast();
  const state = useAppState();
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [isTextSizeModalOpen, setIsTextSizeModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [previewTextScale, setPreviewTextScale] = useState<
    'sm' | 'md' | 'lg' | 'xl'
  >('md');
  const [initialTextScale, setInitialTextScale] = useState<
    'sm' | 'md' | 'lg' | 'xl'
  >('md');
  const [initialHighContrast, setInitialHighContrast] = useState(false);
  const [initialDarkMode, setInitialDarkMode] = useState(false);
  const [settingsHelp, setSettingsHelp] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const [authSession, setAuthSession] = useState<{
    userId: string;
    role: 'user' | 'admin';
    displayName: string | null;
    avatarUrl: string | null;
  } | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [enabledSocialProviders, setEnabledSocialProviders] = useState<
    AuthSocialProvider[]
  >(['google']);

  const textScaleClassName =
    state.textScale === 'xl'
      ? 'app-text-scale-xl'
      : state.textScale === 'lg'
        ? 'app-text-scale-lg'
        : state.textScale === 'md'
          ? 'app-text-scale-md'
          : 'app-text-scale-sm';
  const contrastClassName = state.highContrast
    ? 'app-high-contrast bg-white text-black'
    : state.darkMode
      ? 'app-dark-mode bg-slate-950 text-slate-100'
      : 'bg-sky-50 text-slate-900';
  const navClassName = state.highContrast
    ? 'bg-white text-black border-slate-300'
    : state.darkMode
      ? 'bg-slate-900/95 text-slate-100 border-slate-700'
      : 'bg-sky-50/95 text-slate-900 border-sky-100';
  const textSizeLabel =
    state.textScale === 'xl'
      ? 'XL'
      : state.textScale === 'lg'
        ? 'Large'
        : state.textScale === 'md'
          ? 'Medium'
          : 'Small';
  const currentRouteIntent = `${location.pathname}${location.search}${location.hash}`;
  const shouldShowLanding = !isAuthLoading && !authSession;

  const openDisplaySettingsModal = useCallback(() => {
    setInitialTextScale(state.textScale);
    setInitialHighContrast(state.highContrast);
    setInitialDarkMode(state.darkMode);
    setPreviewTextScale(state.textScale);
    setIsTextSizeModalOpen(true);
  }, [state.darkMode, state.highContrast, state.textScale]);

  const cancelDisplaySettingsModal = useCallback(() => {
    dispatch({ type: 'textScale/set', payload: initialTextScale });
    dispatch({ type: 'highContrast/set', payload: initialHighContrast });
    dispatch({ type: 'darkMode/set', payload: initialDarkMode });
    setIsTextSizeModalOpen(false);
  }, [dispatch, initialDarkMode, initialHighContrast, initialTextScale]);

  useEffect(() => {
    let isCancelled = false;
    readAuthMe()
      .then((payload) => {
        if (!isCancelled) {
          setEnabledSocialProviders(payload.enabledSocialProviders);
          setAuthSession(
            payload.isAuthenticated && payload.userId && payload.role
              ? {
                  userId: payload.userId,
                  role: payload.role,
                  displayName: payload.displayName,
                  avatarUrl: payload.avatarUrl,
                }
              : null,
          );
        }
      })
      .catch(() => {
        if (!isCancelled) setAuthSession(null);
      })
      .finally(() => {
        if (!isCancelled) setIsAuthLoading(false);
      });
    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const authOutcome = url.searchParams.get(
      'auth',
    ) as AuthRedirectOutcome | null;
    if (!authOutcome) return;

    if (authOutcome === 'success') {
      const nextPath = url.searchParams.get('next');
      readAuthMe()
        .then((payload) => {
          setEnabledSocialProviders(payload.enabledSocialProviders);
          setAuthSession(
            payload.isAuthenticated && payload.userId && payload.role
              ? {
                  userId: payload.userId,
                  role: payload.role,
                  displayName: payload.displayName,
                  avatarUrl: payload.avatarUrl,
                }
              : null,
          );
          if (
            payload.isAuthenticated &&
            nextPath &&
            nextPath.startsWith('/') &&
            !nextPath.startsWith('//')
          ) {
            navigate(nextPath, { replace: true });
          }
          showToast({
            title: 'Signed in',
            description: 'Welcome to Prayer Partner.',
            variant: 'success',
          });
        })
        .catch(() => {
          showToast({
            title: 'Sign-in incomplete',
            description: 'We could not confirm your session. Please try again.',
            variant: 'error',
          });
        });
    } else {
      const reason = url.searchParams.get('reason') as AuthFailureReason | null;
      const callbackMessage = url.searchParams.get('message');
      const description =
        callbackMessage ||
        (reason === 'provider_rejected'
          ? 'Sign-in was cancelled at the provider.'
          : reason === 'invalid_state'
            ? 'Sign-in session expired. Please try again.'
            : 'We could not complete sign-in. Please try again.');
      showToast({ title: 'Sign-in failed', description, variant: 'error' });
    }

    url.searchParams.delete('auth');
    url.searchParams.delete('reason');
    url.searchParams.delete('message');
    url.searchParams.delete('next');
    window.history.replaceState({}, '', url.toString());
  }, [navigate, showToast]);

  const startSocialLogin = useCallback(
    (provider: AuthSocialProvider, next?: string) => {
      trackEvent('auth_login_click', { provider, next: next ?? '/' });
      setIsMobileMenuOpen(false);
      setIsLoginModalOpen(false);
      redirectToLogin(provider, next);
    },
    [],
  );

  const handleProfileSave = useCallback(
    async (payload: {
      displayName: string | null;
      avatarUrl: string | null;
    }) => {
      const updated = await updateAuthProfile(payload);
      setAuthSession((prev) =>
        prev
          ? {
              ...prev,
              displayName: updated.displayName,
              avatarUrl: updated.avatarUrl,
              role: updated.role,
            }
          : prev,
      );
      showToast({
        title: 'Profile updated',
        description: 'Your profile changes were saved.',
        variant: 'success',
      });
    },
    [showToast],
  );

  const handleLogout = useCallback(async () => {
    try {
      await logoutAuth();
      setAuthSession(null);
      showToast({ title: 'Signed out', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Could not sign out',
        description:
          err instanceof Error ? err.message : 'Please try signing out again.',
        variant: 'error',
      });
    }
  }, [showToast]);

  useEffect(() => {
    function handleEscapeClose(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (isTextSizeModalOpen) {
        cancelDisplaySettingsModal();
        return;
      }
      if (isLoginModalOpen) setIsLoginModalOpen(false);
      if (isMobileMenuOpen) setIsMobileMenuOpen(false);
    }
    window.addEventListener('keydown', handleEscapeClose);
    return () => window.removeEventListener('keydown', handleEscapeClose);
  }, [
    cancelDisplaySettingsModal,
    isLoginModalOpen,
    isMobileMenuOpen,
    isTextSizeModalOpen,
  ]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const body = document.body;
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    return () => {
      body.style.overflow = previousOverflow;
    };
  }, [isMobileMenuOpen]);

  const navLinks = (
    <>
      <NavLinkButton
        to="/"
        className="justify-start text-base font-semibold"
        onClick={() => setIsMobileMenuOpen(false)}>
        Home
      </NavLinkButton>
      <NavLinkButton
        to="/prayer-partners"
        className="justify-start text-base font-semibold"
        onClick={() => setIsMobileMenuOpen(false)}>
        Prayer Partners
      </NavLinkButton>
      <NavLinkButton
        to="/prayer-lists"
        className="justify-start text-base font-semibold"
        onClick={() => setIsMobileMenuOpen(false)}>
        Prayer Lists
      </NavLinkButton>
      <NavLinkButton
        to="/about"
        className="justify-start text-base font-semibold"
        onClick={() => setIsMobileMenuOpen(false)}>
        About
      </NavLinkButton>
      {authSession ? (
        <NavLinkButton
          to="/profile"
          className="justify-start text-base font-semibold"
          onClick={() => setIsMobileMenuOpen(false)}>
          Profile
        </NavLinkButton>
      ) : null}
      {authSession?.role === 'admin' ? (
        <NavLinkButton
          to="/admin"
          className="justify-start text-base font-semibold"
          onClick={() => setIsMobileMenuOpen(false)}>
          Admin
        </NavLinkButton>
      ) : null}
    </>
  );

  return (
    <div className={`min-h-screen w-full ${contrastClassName} ${textScaleClassName}`}>
      <main className="mx-auto w-full min-w-0 max-w-[1400px] px-6 py-10">
        {isMobileMenuOpen && (
          <>
            <button
              type="button"
              aria-label="Close navigation menu overlay"
              className="fixed inset-0 z-[70] bg-black/35"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <aside
              id="overlay-main-menu"
              className="fixed inset-y-0 left-0 z-[80] flex h-screen w-[22rem] max-w-[88vw] flex-col overflow-hidden border-r border-slate-200 bg-white p-4 shadow-lg">
              <MenuHeader onClose={() => setIsMobileMenuOpen(false)} />
              <div
                ref={menuScrollContainerRef}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))] pr-1">
                <section className="mb-4">
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Navigation
                  </h2>
                  <div className="grid grid-cols-1 gap-2">{navLinks}</div>
                </section>
                <section className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Account
                  </h2>
                  <Button
                    variant="ghost"
                    className="min-h-11 w-full justify-start border border-slate-300 bg-white px-3 py-2 text-left text-base font-semibold text-slate-800"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      if (authSession) void handleLogout();
                      else setIsLoginModalOpen(true);
                    }}
                    disabled={isAuthLoading}>
                    {isAuthLoading
                      ? 'Checking login…'
                      : authSession
                        ? 'Sign out'
                        : 'Sign in'}
                  </Button>
                </section>
                <section>
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Display
                  </h2>
                  <Button
                    variant="ghost"
                    className="flex min-h-11 w-full items-center justify-between border border-slate-300 bg-white px-3 py-2 text-left text-base font-semibold text-slate-800"
                    onClick={openDisplaySettingsModal}>
                    <span>Display settings</span>
                    <span className="text-base font-medium text-slate-600">
                      {textSizeLabel}
                    </span>
                  </Button>
                </section>
              </div>
            </aside>
          </>
        )}

        <header
          className={`sticky top-0 z-40 mb-6 -mx-6 border-b px-6 py-3 backdrop-blur ${navClassName}`}>
          <nav className="flex items-center justify-between gap-3">
            <BrandLockup context="header" compact />
            <Button
              variant="ghost"
              className="inline-flex min-h-11 items-center gap-2 px-3 text-base font-semibold"
              aria-expanded={isMobileMenuOpen}
              aria-controls="overlay-main-menu"
              onClick={() => setIsMobileMenuOpen((open) => !open)}>
              {isMobileMenuOpen ? 'Close' : 'Menu'}
            </Button>
          </nav>
        </header>

        {isTextSizeModalOpen && (
          <ModalShell
            title="Display settings"
            titleId="text-size-modal-title"
            onClose={cancelDisplaySettingsModal}>
            <label className="mt-3 flex items-center gap-2 text-base font-medium">
              <Input
                className="size-5"
                type="checkbox"
                checked={state.darkMode}
                onChange={(event) =>
                  dispatch({
                    type: 'darkMode/set',
                    payload: event.target.checked,
                  })
                }
              />
              Dark mode
            </label>
            <label className="mt-3 flex items-center gap-2 text-base font-medium">
              <Input
                className="size-5"
                type="checkbox"
                checked={state.highContrast}
                onChange={(event) =>
                  dispatch({
                    type: 'highContrast/set',
                    payload: event.target.checked,
                  })
                }
              />
              High contrast
            </label>
            <p className="mt-4 text-base font-semibold">Text size</p>
            <div className="mt-3 grid grid-cols-1 gap-2">
              {(
                [
                  ['sm', 'Small'],
                  ['md', 'Medium'],
                  ['lg', 'Large'],
                  ['xl', 'XL'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`min-h-12 rounded-md border px-3 py-2 text-left text-base font-medium ${
                    previewTextScale === value
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                      : 'border-slate-300 bg-white text-slate-800'
                  }`}
                  onClick={() => {
                    setPreviewTextScale(value);
                    dispatch({ type: 'textScale/set', payload: value });
                  }}>
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={cancelDisplaySettingsModal}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setIsTextSizeModalOpen(false)}>
                Apply
              </Button>
            </div>
          </ModalShell>
        )}

        <SettingHelpModal
          help={settingsHelp}
          titleId="settings-help-modal-title"
          onClose={() => setSettingsHelp(null)}
        />

        {isLoginModalOpen && (
          <ModalShell
            title="Prayer Partner"
            titleId="login-modal-title"
            onClose={() => setIsLoginModalOpen(false)}
            panelClassName="max-w-md">
            <p className="mt-2 text-sm text-slate-600">
              Sign in to sync your prayer partners, lists, and sessions.
            </p>
            <Button
              variant="ghost"
              className="mt-4 min-h-11 w-full justify-start border border-slate-300"
              onClick={() => startSocialLogin('google', currentRouteIntent)}>
              Continue with Google
            </Button>
            {enabledSocialProviders.includes('facebook') ? (
              <Button
                variant="ghost"
                className="mt-2 min-h-11 w-full justify-start border border-slate-300"
                onClick={() => startSocialLogin('facebook', currentRouteIntent)}>
                Continue with Facebook
              </Button>
            ) : null}
          </ModalShell>
        )}

        <Suspense
          fallback={
            <p className="text-sm text-slate-600">Loading page…</p>
          }>
          <Routes>
            {shouldShowLanding ? (
              <Route
                path="*"
                element={
                  <LandingPage
                    onLoginWithGoogle={() =>
                      startSocialLogin('google', currentRouteIntent)
                    }
                  />
                }
              />
            ) : (
              <>
                <Route
                  path="/"
                  element={
                    <RequireAuth authSession={authSession}>
                      <HomePage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/prayer-partners"
                  element={
                    <RequireAuth authSession={authSession}>
                      <PrayerPartnersPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/prayer-partners/:partnerId"
                  element={
                    <RequireAuth authSession={authSession}>
                      <PrayerPartnerDetailPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/prayer-lists"
                  element={
                    <RequireAuth authSession={authSession}>
                      <PrayerListsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/prayer-lists/:listId"
                  element={
                    <RequireAuth authSession={authSession}>
                      <PrayerListDetailPage />
                    </RequireAuth>
                  }
                />
                <Route path="/about" element={<AboutPage />} />
                <Route
                  path="/profile"
                  element={
                    <RequireAuth authSession={authSession}>
                      <ProfilePage
                        initialDisplayName={authSession?.displayName ?? null}
                        initialAvatarUrl={authSession?.avatarUrl ?? null}
                        onSave={handleProfileSave}
                      />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    authSession?.role === 'admin' ? (
                      <AdminPage authUserId={authSession.userId} />
                    ) : (
                      <EmptyState
                        title="Admin access required"
                        description="This page is only available to administrators."
                      />
                    )
                  }
                />
                <Route
                  path="*"
                  element={
                    <EmptyState
                      title="Page not found"
                      description="The route you requested does not exist."
                      actions={
                        <NavLinkButton
                          to="/"
                          className="bg-indigo-600 text-white hover:bg-indigo-500">
                          Go home
                        </NavLinkButton>
                      }
                    />
                  }
                />
              </>
            )}
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
