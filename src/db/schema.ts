import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const profiles = sqliteTable(
  "profiles",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    displayName: text("display_name"),
    contactsJson: text("contacts_json").notNull(),
    note: text("note"),

    // About the user ("self")
    selfAge: integer("self_age").notNull(),
    selfBdayMd: text("self_bday_md").notNull(), // "MM-DD"
    selfSign: text("self_sign").notNull(),
    selfCity: text("self_city").notNull(),
    selfCountry: text("self_country").notNull(),
    selfCountryCode: text("self_country_code").notNull(),
    selfLat: real("self_lat").notNull(),
    selfLon: real("self_lon").notNull(),
    selfJoinedYm: text("self_joined_ym"), // "YYYY-MM" optional
    selfListens: text("self_listens"), // optional

    // About their twin (from Wrapped card)
    twinAge: integer("twin_age").notNull(),
    twinSign: text("twin_sign").notNull(),
    twinCity: text("twin_city").notNull(),
    twinCountry: text("twin_country").notNull(),
    twinCountryCode: text("twin_country_code").notNull(),
    twinLat: real("twin_lat").notNull(),
    twinLon: real("twin_lon").notNull(),
    twinJoinedYm: text("twin_joined_ym"),
    twinListens: text("twin_listens"),

    // Secret handshake ("How you're connected")
    handshakeKey: text("handshake_key"),
    artistsJson: text("artists_json"),

    source: text("source").notNull().default("manual"), // "link" | "ocr" | "manual"
    editTokenHash: text("edit_token_hash").notNull().unique(),
    notifyEmail: text("notify_email"),
    pushSubJson: text("push_sub_json"),
    publicPoster: integer("public_poster", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("idx_profiles_handshake").on(t.handshakeKey),
    index("idx_profiles_twin_sign_age").on(t.twinSign, t.twinAge),
    index("idx_profiles_self_sign_age").on(t.selfSign, t.selfAge),
    index("idx_profiles_country").on(t.selfCountryCode),
    index("idx_profiles_public").on(t.publicPoster, t.createdAt),
  ]
);

export const confirmations = sqliteTable(
  "confirmations",
  {
    id: text("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    candidateId: text("candidate_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    confirmedAt: integer("confirmed_at").notNull(),
  },
  (t) => [
    uniqueIndex("uq_confirmations_pair").on(t.profileId, t.candidateId),
    index("idx_confirmations_candidate").on(t.candidateId),
  ]
);

export const geocache = sqliteTable("geocache", {
  query: text("query").primaryKey(),
  resultsJson: text("results_json").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const reports = sqliteTable("reports", {
  id: text("id").primaryKey(),
  targetProfileId: text("target_profile_id").notNull(),
  reason: text("reason").notNull(),
  createdAt: integer("created_at").notNull(),
});

export type ProfileRow = typeof profiles.$inferSelect;
export type NewProfileRow = typeof profiles.$inferInsert;
