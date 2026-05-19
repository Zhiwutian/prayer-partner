import type {
  CreatePrayerSessionRequest,
  PrayerSession,
  RecentPrayerSession,
} from '@shared/prayer-contracts';
import { fetchJson } from '@/lib';

export async function readRecentPrayerSessions(
  limit = 20,
): Promise<RecentPrayerSession[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  return fetchJson<RecentPrayerSession[]>(
    `/api/prayer/sessions/recent?${params.toString()}`,
  );
}

export async function readPartnerPrayerSessions(
  partnerId: number,
): Promise<PrayerSession[]> {
  return fetchJson<PrayerSession[]>(
    `/api/prayer-partners/${partnerId}/sessions`,
  );
}

export async function createPartnerPrayerSession(
  partnerId: number,
  payload: CreatePrayerSessionRequest,
): Promise<PrayerSession> {
  return fetchJson<PrayerSession>(
    `/api/prayer-partners/${partnerId}/sessions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}
