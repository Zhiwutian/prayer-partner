import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const users = pgTable(
  'users',
  {
    userId: uuid('userId').defaultRandom().primaryKey(),
    role: text('role').notNull().default('user'),
    displayName: text('displayName'),
    avatarUrl: text('avatarUrl'),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    usersRoleCheck: check(
      'users_role_check',
      sql`${table.role} in ('user', 'admin')`,
    ),
    usersDisplayNameLengthCheck: check(
      'users_display_name_length_check',
      sql`${table.displayName} is null or char_length(${table.displayName}) <= 120`,
    ),
    usersAvatarUrlLengthCheck: check(
      'users_avatar_url_length_check',
      sql`${table.avatarUrl} is null or char_length(${table.avatarUrl}) <= 2048`,
    ),
  }),
);

export const authAccounts = pgTable(
  'auth_accounts',
  {
    authAccountId: serial('authAccountId').primaryKey(),
    userId: uuid('userId')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    providerSubject: text('providerSubject').notNull(),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    authAccountsProviderSubjectUnique: uniqueIndex(
      'auth_accounts_provider_subject_unique',
    ).on(table.provider, table.providerSubject),
    authAccountsUserIdx: index('auth_accounts_user_idx').on(table.userId),
  }),
);

export const authAuditEvents = pgTable(
  'auth_audit_events',
  {
    authAuditEventId: serial('authAuditEventId').primaryKey(),
    userId: uuid('userId').references(() => users.userId, {
      onDelete: 'set null',
    }),
    provider: text('provider').notNull(),
    eventType: text('eventType').notNull(),
    outcome: text('outcome').notNull(),
    reason: text('reason'),
    message: text('message'),
    ip: text('ip'),
    userAgent: text('userAgent'),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    authAuditEventsCreatedAtIdx: index('auth_audit_events_created_at_idx').on(
      table.createdAt,
    ),
    authAuditEventsUserIdx: index('auth_audit_events_user_idx').on(
      table.userId,
    ),
    authAuditEventsTypeIdx: index('auth_audit_events_type_idx').on(
      table.eventType,
    ),
    authAuditEventsEventTypeCheck: check(
      'auth_audit_events_event_type_check',
      sql`${table.eventType} in (
        'login_start',
        'callback_success',
        'callback_failure',
        'logout',
        'admin_role_change'
      )`,
    ),
    authAuditEventsOutcomeCheck: check(
      'auth_audit_events_outcome_check',
      sql`${table.outcome} in ('success', 'failure')`,
    ),
  }),
);

export const prayerPartners = pgTable(
  'prayer_partners',
  {
    partnerId: serial('partnerId').primaryKey(),
    ownerUserId: uuid('ownerUserId')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    prayerFocus: text('prayerFocus').notNull(),
    imageUrl: text('imageUrl'),
    isArchived: boolean('isArchived').notNull().default(false),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    prayerPartnersOwnerUserIdx: index('prayer_partners_owner_user_idx').on(
      table.ownerUserId,
    ),
    prayerPartnersOwnerArchivedCreatedIdx: index(
      'prayer_partners_owner_archived_created_idx',
    ).on(table.ownerUserId, table.isArchived, table.createdAt, table.partnerId),
    prayerPartnersNameLengthCheck: check(
      'prayer_partners_name_length_check',
      sql`char_length(${table.name}) <= 120`,
    ),
    prayerPartnersPrayerFocusLengthCheck: check(
      'prayer_partners_prayer_focus_length_check',
      sql`char_length(${table.prayerFocus}) <= 4000`,
    ),
    prayerPartnersImageUrlLengthCheck: check(
      'prayer_partners_image_url_length_check',
      sql`${table.imageUrl} is null or char_length(${table.imageUrl}) <= 2048`,
    ),
  }),
);

export const prayerLists = pgTable(
  'prayer_lists',
  {
    listId: serial('listId').primaryKey(),
    ownerUserId: uuid('ownerUserId')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    isArchived: boolean('isArchived').notNull().default(false),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    prayerListsOwnerUserIdx: index('prayer_lists_owner_user_idx').on(
      table.ownerUserId,
    ),
    prayerListsOwnerArchivedCreatedIdx: index(
      'prayer_lists_owner_archived_created_idx',
    ).on(table.ownerUserId, table.isArchived, table.createdAt, table.listId),
    prayerListsNameLengthCheck: check(
      'prayer_lists_name_length_check',
      sql`char_length(${table.name}) <= 120`,
    ),
    prayerListsDescriptionLengthCheck: check(
      'prayer_lists_description_length_check',
      sql`${table.description} is null or char_length(${table.description}) <= 2000`,
    ),
  }),
);

export const prayerListMembers = pgTable(
  'prayer_list_members',
  {
    prayerListMemberId: serial('prayerListMemberId').primaryKey(),
    listId: integer('listId')
      .notNull()
      .references(() => prayerLists.listId, { onDelete: 'cascade' }),
    partnerId: integer('partnerId')
      .notNull()
      .references(() => prayerPartners.partnerId, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    prayerListMembersListIdx: index('prayer_list_members_list_idx').on(
      table.listId,
    ),
    prayerListMembersPartnerIdx: index('prayer_list_members_partner_idx').on(
      table.partnerId,
    ),
    prayerListMembersListPartnerUnique: uniqueIndex(
      'prayer_list_members_list_partner_unique',
    ).on(table.listId, table.partnerId),
    prayerListMembersListPositionUnique: uniqueIndex(
      'prayer_list_members_list_position_unique',
    ).on(table.listId, table.position),
    prayerListMembersPositionPositiveCheck: check(
      'prayer_list_members_position_positive_check',
      sql`${table.position} > 0`,
    ),
  }),
);

export const prayerSessions = pgTable(
  'prayer_sessions',
  {
    prayerSessionId: serial('prayerSessionId').primaryKey(),
    ownerUserId: uuid('ownerUserId')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    listId: integer('listId').references(() => prayerLists.listId, {
      onDelete: 'set null',
    }),
    partnerId: integer('partnerId').references(() => prayerPartners.partnerId, {
      onDelete: 'set null',
    }),
    listNameSnapshot: text('listNameSnapshot').notNull(),
    note: text('note'),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    prayerSessionsOwnerCreatedIdx: index(
      'prayer_sessions_owner_created_idx',
    ).on(table.ownerUserId, table.createdAt, table.prayerSessionId),
    prayerSessionsListCreatedIdx: index('prayer_sessions_list_created_idx').on(
      table.listId,
      table.createdAt,
      table.prayerSessionId,
    ),
    prayerSessionsPartnerCreatedIdx: index(
      'prayer_sessions_partner_created_idx',
    ).on(table.partnerId, table.createdAt, table.prayerSessionId),
    prayerSessionsListNameSnapshotLengthCheck: check(
      'prayer_sessions_list_name_snapshot_length_check',
      sql`char_length(${table.listNameSnapshot}) <= 120`,
    ),
    prayerSessionsNoteLengthCheck: check(
      'prayer_sessions_note_length_check',
      sql`${table.note} is null or char_length(${table.note}) <= 4000`,
    ),
    prayerSessionsListOrPartnerXorCheck: check(
      'prayer_sessions_list_or_partner_xor_check',
      sql`(
        (${table.listId} is not null)::int +
        (${table.partnerId} is not null)::int
      ) = 1`,
    ),
  }),
);

export const prayerPartnerNotes = pgTable(
  'prayer_partner_notes',
  {
    prayerPartnerNoteId: serial('prayerPartnerNoteId').primaryKey(),
    ownerUserId: uuid('ownerUserId')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    partnerId: integer('partnerId').references(() => prayerPartners.partnerId, {
      onDelete: 'set null',
    }),
    partnerNameSnapshot: text('partnerNameSnapshot').notNull(),
    note: text('note').notNull(),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    prayerPartnerNotesOwnerCreatedIdx: index(
      'prayer_partner_notes_owner_created_idx',
    ).on(table.ownerUserId, table.createdAt, table.prayerPartnerNoteId),
    prayerPartnerNotesPartnerCreatedIdx: index(
      'prayer_partner_notes_partner_created_idx',
    ).on(table.partnerId, table.createdAt, table.prayerPartnerNoteId),
    prayerPartnerNotesPartnerNameSnapshotLengthCheck: check(
      'prayer_partner_notes_partner_name_snapshot_length_check',
      sql`char_length(${table.partnerNameSnapshot}) <= 120`,
    ),
    prayerPartnerNotesNoteLengthCheck: check(
      'prayer_partner_notes_note_length_check',
      sql`char_length(${table.note}) <= 4000`,
    ),
  }),
);

export const userPrayerSettings = pgTable(
  'user_prayer_settings',
  {
    userId: uuid('userId')
      .primaryKey()
      .references(() => users.userId, { onDelete: 'cascade' }),
    reminderEnabled: boolean('reminderEnabled').notNull().default(false),
    reminderHour: integer('reminderHour'),
    reminderMinute: integer('reminderMinute'),
    reminderTimezone: text('reminderTimezone'),
    createdAt: timestamp('createdAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userPrayerSettingsReminderHourCheck: check(
      'user_prayer_settings_reminder_hour_check',
      sql`${table.reminderHour} is null or (${table.reminderHour} >= 0 and ${table.reminderHour} <= 23)`,
    ),
    userPrayerSettingsReminderMinuteCheck: check(
      'user_prayer_settings_reminder_minute_check',
      sql`${table.reminderMinute} is null or (${table.reminderMinute} >= 0 and ${table.reminderMinute} <= 59)`,
    ),
    userPrayerSettingsReminderTimezoneLengthCheck: check(
      'user_prayer_settings_reminder_timezone_length_check',
      sql`${table.reminderTimezone} is null or char_length(${table.reminderTimezone}) <= 64`,
    ),
    userPrayerSettingsReminderEnabledRequiresScheduleCheck: check(
      'user_prayer_settings_reminder_enabled_requires_schedule_check',
      sql`not ${table.reminderEnabled} or (${table.reminderHour} is not null and ${table.reminderMinute} is not null and ${table.reminderTimezone} is not null)`,
    ),
  }),
);
