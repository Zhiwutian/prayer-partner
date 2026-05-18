CREATE EXTENSION IF NOT EXISTS "pgcrypto";
--> statement-breakpoint
CREATE TABLE "users" (
  "userId" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "role" text DEFAULT 'user' NOT NULL,
  "displayName" text,
  "avatarUrl" text,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "users_role_check" CHECK ("role" in ('user', 'admin')),
  CONSTRAINT "users_display_name_length_check" CHECK ("displayName" is null or char_length("displayName") <= 120),
  CONSTRAINT "users_avatar_url_length_check" CHECK ("avatarUrl" is null or char_length("avatarUrl") <= 2048)
);
--> statement-breakpoint
CREATE TABLE "auth_accounts" (
  "authAccountId" serial PRIMARY KEY NOT NULL,
  "userId" uuid NOT NULL,
  "provider" text NOT NULL,
  "providerSubject" text NOT NULL,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "auth_accounts_provider_subject_unique" UNIQUE("provider", "providerSubject")
);
--> statement-breakpoint
ALTER TABLE "auth_accounts"
ADD CONSTRAINT "auth_accounts_userId_users_userId_fk"
FOREIGN KEY ("userId") REFERENCES "public"."users"("userId")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "auth_accounts_user_idx" ON "auth_accounts" ("userId");
--> statement-breakpoint
CREATE TABLE "auth_audit_events" (
  "authAuditEventId" serial PRIMARY KEY NOT NULL,
  "userId" uuid,
  "provider" text NOT NULL,
  "eventType" text NOT NULL,
  "outcome" text NOT NULL,
  "reason" text,
  "message" text,
  "ip" text,
  "userAgent" text,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "auth_audit_events_event_type_check"
    CHECK ("eventType" in ('login_start', 'callback_success', 'callback_failure', 'logout', 'admin_role_change')),
  CONSTRAINT "auth_audit_events_outcome_check"
    CHECK ("outcome" in ('success', 'failure'))
);
--> statement-breakpoint
ALTER TABLE "auth_audit_events"
ADD CONSTRAINT "auth_audit_events_userId_users_userId_fk"
FOREIGN KEY ("userId") REFERENCES "public"."users"("userId")
ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "auth_audit_events_created_at_idx" ON "auth_audit_events" ("createdAt");
--> statement-breakpoint
CREATE INDEX "auth_audit_events_user_idx" ON "auth_audit_events" ("userId");
--> statement-breakpoint
CREATE INDEX "auth_audit_events_type_idx" ON "auth_audit_events" ("eventType");
--> statement-breakpoint
CREATE TABLE "prayer_partners" (
  "partnerId" serial PRIMARY KEY NOT NULL,
  "ownerUserId" uuid NOT NULL,
  "name" text NOT NULL,
  "prayerFocus" text NOT NULL,
  "imageUrl" text,
  "isArchived" boolean DEFAULT false NOT NULL,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "prayer_partners_name_length_check" CHECK (char_length("name") <= 120),
  CONSTRAINT "prayer_partners_prayer_focus_length_check" CHECK (char_length("prayerFocus") <= 4000),
  CONSTRAINT "prayer_partners_image_url_length_check" CHECK ("imageUrl" is null or char_length("imageUrl") <= 2048)
);
--> statement-breakpoint
ALTER TABLE "prayer_partners"
ADD CONSTRAINT "prayer_partners_ownerUserId_users_userId_fk"
FOREIGN KEY ("ownerUserId") REFERENCES "public"."users"("userId")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "prayer_partners_owner_user_idx" ON "prayer_partners" ("ownerUserId");
--> statement-breakpoint
CREATE INDEX "prayer_partners_owner_archived_created_idx"
ON "prayer_partners" ("ownerUserId", "isArchived", "createdAt", "partnerId");
--> statement-breakpoint
CREATE TABLE "prayer_lists" (
  "listId" serial PRIMARY KEY NOT NULL,
  "ownerUserId" uuid NOT NULL,
  "name" text NOT NULL,
  "description" text,
  "isArchived" boolean DEFAULT false NOT NULL,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "prayer_lists_name_length_check" CHECK (char_length("name") <= 120),
  CONSTRAINT "prayer_lists_description_length_check" CHECK ("description" is null or char_length("description") <= 2000)
);
--> statement-breakpoint
ALTER TABLE "prayer_lists"
ADD CONSTRAINT "prayer_lists_ownerUserId_users_userId_fk"
FOREIGN KEY ("ownerUserId") REFERENCES "public"."users"("userId")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "prayer_lists_owner_user_idx" ON "prayer_lists" ("ownerUserId");
--> statement-breakpoint
CREATE INDEX "prayer_lists_owner_archived_created_idx"
ON "prayer_lists" ("ownerUserId", "isArchived", "createdAt", "listId");
--> statement-breakpoint
CREATE TABLE "prayer_list_members" (
  "prayerListMemberId" serial PRIMARY KEY NOT NULL,
  "listId" integer NOT NULL,
  "partnerId" integer NOT NULL,
  "position" integer NOT NULL,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "prayer_list_members_position_positive_check" CHECK ("position" > 0),
  CONSTRAINT "prayer_list_members_list_partner_unique" UNIQUE("listId", "partnerId"),
  CONSTRAINT "prayer_list_members_list_position_unique" UNIQUE("listId", "position")
);
--> statement-breakpoint
ALTER TABLE "prayer_list_members"
ADD CONSTRAINT "prayer_list_members_listId_prayer_lists_listId_fk"
FOREIGN KEY ("listId") REFERENCES "public"."prayer_lists"("listId")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "prayer_list_members"
ADD CONSTRAINT "prayer_list_members_partnerId_prayer_partners_partnerId_fk"
FOREIGN KEY ("partnerId") REFERENCES "public"."prayer_partners"("partnerId")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "prayer_list_members_list_idx" ON "prayer_list_members" ("listId");
--> statement-breakpoint
CREATE INDEX "prayer_list_members_partner_idx" ON "prayer_list_members" ("partnerId");
--> statement-breakpoint
CREATE TABLE "prayer_sessions" (
  "prayerSessionId" serial PRIMARY KEY NOT NULL,
  "ownerUserId" uuid NOT NULL,
  "listId" integer,
  "partnerId" integer,
  "listNameSnapshot" text NOT NULL,
  "note" text,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "prayer_sessions_list_name_snapshot_length_check" CHECK (char_length("listNameSnapshot") <= 120),
  CONSTRAINT "prayer_sessions_note_length_check" CHECK ("note" is null or char_length("note") <= 4000),
  CONSTRAINT "prayer_sessions_list_or_partner_xor_check" CHECK (
    (("listId" is not null)::int + ("partnerId" is not null)::int) = 1
  )
);
--> statement-breakpoint
ALTER TABLE "prayer_sessions"
ADD CONSTRAINT "prayer_sessions_ownerUserId_users_userId_fk"
FOREIGN KEY ("ownerUserId") REFERENCES "public"."users"("userId")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "prayer_sessions"
ADD CONSTRAINT "prayer_sessions_listId_prayer_lists_listId_fk"
FOREIGN KEY ("listId") REFERENCES "public"."prayer_lists"("listId")
ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "prayer_sessions"
ADD CONSTRAINT "prayer_sessions_partnerId_prayer_partners_partnerId_fk"
FOREIGN KEY ("partnerId") REFERENCES "public"."prayer_partners"("partnerId")
ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "prayer_sessions_owner_created_idx"
ON "prayer_sessions" ("ownerUserId", "createdAt", "prayerSessionId");
--> statement-breakpoint
CREATE INDEX "prayer_sessions_list_created_idx"
ON "prayer_sessions" ("listId", "createdAt", "prayerSessionId");
--> statement-breakpoint
CREATE INDEX "prayer_sessions_partner_created_idx"
ON "prayer_sessions" ("partnerId", "createdAt", "prayerSessionId");
--> statement-breakpoint
CREATE TABLE "prayer_partner_notes" (
  "prayerPartnerNoteId" serial PRIMARY KEY NOT NULL,
  "ownerUserId" uuid NOT NULL,
  "partnerId" integer,
  "partnerNameSnapshot" text NOT NULL,
  "note" text NOT NULL,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "prayer_partner_notes_partner_name_snapshot_length_check" CHECK (char_length("partnerNameSnapshot") <= 120),
  CONSTRAINT "prayer_partner_notes_note_length_check" CHECK (char_length("note") <= 4000)
);
--> statement-breakpoint
ALTER TABLE "prayer_partner_notes"
ADD CONSTRAINT "prayer_partner_notes_ownerUserId_users_userId_fk"
FOREIGN KEY ("ownerUserId") REFERENCES "public"."users"("userId")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "prayer_partner_notes"
ADD CONSTRAINT "prayer_partner_notes_partnerId_prayer_partners_partnerId_fk"
FOREIGN KEY ("partnerId") REFERENCES "public"."prayer_partners"("partnerId")
ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "prayer_partner_notes_owner_created_idx"
ON "prayer_partner_notes" ("ownerUserId", "createdAt", "prayerPartnerNoteId");
--> statement-breakpoint
CREATE INDEX "prayer_partner_notes_partner_created_idx"
ON "prayer_partner_notes" ("partnerId", "createdAt", "prayerPartnerNoteId");
--> statement-breakpoint
CREATE TABLE "user_prayer_settings" (
  "userId" uuid PRIMARY KEY NOT NULL,
  "reminderEnabled" boolean DEFAULT false NOT NULL,
  "reminderHour" integer,
  "reminderMinute" integer,
  "reminderTimezone" text,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "user_prayer_settings_reminder_hour_check"
    CHECK ("reminderHour" is null or ("reminderHour" >= 0 and "reminderHour" <= 23)),
  CONSTRAINT "user_prayer_settings_reminder_minute_check"
    CHECK ("reminderMinute" is null or ("reminderMinute" >= 0 and "reminderMinute" <= 59)),
  CONSTRAINT "user_prayer_settings_reminder_timezone_length_check"
    CHECK ("reminderTimezone" is null or char_length("reminderTimezone") <= 64),
  CONSTRAINT "user_prayer_settings_reminder_enabled_requires_schedule_check"
    CHECK (
      not "reminderEnabled"
      or (
        "reminderHour" is not null
        and "reminderMinute" is not null
        and "reminderTimezone" is not null
      )
    )
);
--> statement-breakpoint
ALTER TABLE "user_prayer_settings"
ADD CONSTRAINT "user_prayer_settings_userId_users_userId_fk"
FOREIGN KEY ("userId") REFERENCES "public"."users"("userId")
ON DELETE cascade ON UPDATE no action;
