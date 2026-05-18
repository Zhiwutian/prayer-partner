import { Router } from 'express';
import { requireAdminSession } from '@server/lib/admin-session-middleware.js';
import {
  getAuthCallback,
  getAuthLogin,
  getAuthLogout,
  getAuthMe,
  patchAuthMe,
  postAuthLogout,
} from '@server/controllers/auth/auth-controller.js';
import {
  getAdminAuthEvents,
  getAdminUsers,
  patchAdminUserRole,
} from '@server/controllers/admin/admin-controller.js';
import {
  readHealth,
  readReady,
} from '@server/controllers/health/health-controller.js';
import { readHello } from '@server/controllers/system/hello-controller.js';
import {
  deletePrayerList,
  deletePrayerListMember,
  deletePrayerPartner,
  deletePrayerPartnerNote,
  getPrayerListById,
  getPrayerListMembers,
  getPrayerLists,
  getPrayerInsights,
  getPrayerListSessions,
  getPrayerPartnerById,
  getPrayerPartnerNotes,
  getPrayerPartnerSessions,
  getPrayerPartners,
  getPrayerRecentSessions,
  patchPrayerList,
  patchPrayerListMembersReorder,
  patchPrayerPartner,
  patchPrayerPartnerNote,
  patchPrayerReminderSettings,
  postPrayerList,
  postPrayerListMember,
  postPrayerListSession,
  postPrayerPartner,
  postPrayerPartnerNote,
  postPrayerPartnerSession,
} from '@server/controllers/prayer/prayer-controller.js';

const apiRouter = Router();

apiRouter.get('/hello', readHello);
apiRouter.get('/health', readHealth);
apiRouter.get('/ready', readReady);
apiRouter.get('/auth/login', getAuthLogin);
apiRouter.get('/auth/callback', getAuthCallback);
apiRouter.get('/auth/logout', getAuthLogout);
apiRouter.post('/auth/logout', postAuthLogout);
apiRouter.get('/auth/me', getAuthMe);
apiRouter.patch('/auth/me', patchAuthMe);
apiRouter.get('/admin/users', requireAdminSession, getAdminUsers);
apiRouter.patch(
  '/admin/users/:userId/role',
  requireAdminSession,
  patchAdminUserRole,
);
apiRouter.get('/admin/auth-events', requireAdminSession, getAdminAuthEvents);
apiRouter.get('/prayer/insights', getPrayerInsights);
apiRouter.get('/prayer/sessions/recent', getPrayerRecentSessions);
apiRouter.patch('/prayer/settings', patchPrayerReminderSettings);
apiRouter.get('/prayer-partners', getPrayerPartners);
apiRouter.get('/prayer-partners/:id', getPrayerPartnerById);
apiRouter.post('/prayer-partners', postPrayerPartner);
apiRouter.patch('/prayer-partners/:id', patchPrayerPartner);
apiRouter.delete('/prayer-partners/:id', deletePrayerPartner);
apiRouter.get('/prayer-partners/:partnerId/notes', getPrayerPartnerNotes);
apiRouter.post('/prayer-partners/:partnerId/notes', postPrayerPartnerNote);
apiRouter.patch(
  '/prayer-partners/:partnerId/notes/:noteId',
  patchPrayerPartnerNote,
);
apiRouter.delete(
  '/prayer-partners/:partnerId/notes/:noteId',
  deletePrayerPartnerNote,
);
apiRouter.get(
  '/prayer-partners/:partnerId/sessions',
  getPrayerPartnerSessions,
);
apiRouter.post(
  '/prayer-partners/:partnerId/sessions',
  postPrayerPartnerSession,
);
apiRouter.get('/prayer-lists', getPrayerLists);
apiRouter.get('/prayer-lists/:listId', getPrayerListById);
apiRouter.post('/prayer-lists', postPrayerList);
apiRouter.patch('/prayer-lists/:listId', patchPrayerList);
apiRouter.delete('/prayer-lists/:listId', deletePrayerList);
apiRouter.get('/prayer-lists/:listId/members', getPrayerListMembers);
apiRouter.post('/prayer-lists/:listId/members', postPrayerListMember);
apiRouter.delete(
  '/prayer-lists/:listId/members/:partnerId',
  deletePrayerListMember,
);
apiRouter.patch(
  '/prayer-lists/:listId/members/reorder',
  patchPrayerListMembersReorder,
);
apiRouter.get('/prayer-lists/:listId/sessions', getPrayerListSessions);
apiRouter.post('/prayer-lists/:listId/sessions', postPrayerListSession);

export default apiRouter;
