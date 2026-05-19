import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToastProvider } from '@/components/app/ToastProvider';
import { beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import App from './App';
import { AppStateProvider } from '@/state';
import { MemoryRouter } from 'react-router-dom';
import { server } from '@/test/server';

function renderApp(initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('App', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('shows landing when signed out', async () => {
    renderApp();
    expect(
      await screen.findByRole('heading', { name: /prayer partner/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /continue with google/i }),
    ).toBeInTheDocument();
  });

  it('renders home when signed in', async () => {
    server.use(
      http.get('/api/auth/me', () =>
        HttpResponse.json({
          data: {
            isAuthenticated: true,
            userId: 'user-msw-test-1',
            role: 'user',
            displayName: 'MSW Test User',
            avatarUrl: null,
            enabledSocialProviders: ['google'],
          },
        }),
      ),
      http.get('/api/prayer/insights', () =>
        HttpResponse.json({
          data: {
            streak: {
              currentDays: 2,
              longestDays: 5,
              lastPrayedDate: '2025-01-01',
            },
            reminder: {
              enabled: false,
              hour: null,
              minute: null,
              timezone: null,
            },
          },
        }),
      ),
      http.get('/api/prayer/sessions/recent', () =>
        HttpResponse.json({ data: [] }),
      ),
    );
    renderApp(['/']);
    expect(
      await screen.findByRole('heading', { name: /^home$/i }),
    ).toBeInTheDocument();
  });

  it('renders prayer partners hub when signed in', async () => {
    server.use(
      http.get('/api/auth/me', () =>
        HttpResponse.json({
          data: {
            isAuthenticated: true,
            userId: 'user-msw-test-1',
            role: 'user',
            displayName: 'MSW Test User',
            avatarUrl: null,
            enabledSocialProviders: ['google'],
          },
        }),
      ),
      http.get('/api/prayer/insights', () =>
        HttpResponse.json({
          data: {
            streak: {
              currentDays: 0,
              longestDays: 0,
              lastPrayedDate: null,
            },
            reminder: {
              enabled: false,
              hour: null,
              minute: null,
              timezone: null,
            },
          },
        }),
      ),
    );
    renderApp(['/prayer-partners']);
    expect(
      await screen.findByRole('heading', { name: 'Prayer Partners' }),
    ).toBeInTheDocument();
  });

  it('opens menu sign-in from landing via menu when signed out', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole('heading', { name: /prayer partner/i });
    await user.click(screen.getByRole('button', { name: /menu/i }));
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(
      await screen.findByRole('dialog', { name: 'Prayer Partner' }),
    ).toBeInTheDocument();
  });
});
