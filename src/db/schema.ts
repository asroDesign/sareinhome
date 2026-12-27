import { sql } from "drizzle-orm";
import {
  pgTable,
  date,
  serial,
  varchar,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
  doublePrecision,
  jsonb,
  index,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/pg-core";

// ─── Users ─────────────────────────────────────────────────────────
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 128 }).notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),
    email: varchar("email", { length: 160 }),
    role: varchar("role", { length: 24 }).notNull().default("user"), // user | agency | admin | host
    avatarUrl: text("avatar_url"),
    bio: text("bio"),
    walletBalance: bigint("wallet_balance", { mode: "number" }).notNull().default(0),
    isVerified: boolean("is_verified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_phone_uq").on(t.phone)]
);

// ─── Agencies ──────────────────────────────────────────────────────
export const agencies = pgTable(
  "agencies",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id").references(() => users.id),
    slug: varchar("slug", { length: 160 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    logoUrl: text("logo_url"),
    coverUrl: text("cover_url"),
    about: text("about"),
    phone: varchar("phone", { length: 32 }),
    address: text("address"),
    city: varchar("city", { length: 80 }),
    province: varchar("province", { length: 80 }),
    workingHours: varchar("working_hours", { length: 200 }),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    rating: doublePrecision("rating").notNull().default(0),
    reviewsCount: integer("reviews_count").notNull().default(0),
    listingsCount: integer("listings_count").notNull().default(0),
    social: jsonb("social").$type<Record<string, string>>(),
    // Subscription — required for posting
    subscriptionActive: boolean("subscription_active").notNull().default(false),
    subscriptionPackageId: integer("subscription_package_id"),
    subscriptionExpiresAt: timestamp("subscription_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("agencies_slug_uq").on(t.slug)]
);

// ─── Locations ─────────────────────────────────────────────────────
export const provinces = pgTable("provinces", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
});

export const cities = pgTable(
  "cities",
  {
    id: serial("id").primaryKey(),
    provinceId: integer("province_id").notNull().references(() => provinces.id),
    slug: varchar("slug", { length: 80 }).notNull(),
    name: varchar("name", { length: 80 }).notNull(),
  },
  (t) => [uniqueIndex("cities_slug_uq").on(t.slug)]
);

export const neighborhoods = pgTable(
  "neighborhoods",
  {
    id: serial("id").primaryKey(),
    cityId: integer("city_id").notNull().references(() => cities.id),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    avgPrice: bigint("avg_price", { mode: "number" }),
  },
  (t) => [index("neighborhood_city_idx").on(t.cityId)]
);

// ─── Categories ────────────────────────────────────────────────────
export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 80 }).notNull().unique(),
    name: varchar("name", { length: 120 }).notNull(),
    dealType: varchar("deal_type", { length: 24 }).notNull(), // sale | rent | mortgage | daily | preSale
    icon: varchar("icon", { length: 12 }),
    coverImage: text("cover_image"),
    description: text("description"),
    // Monetization
    isPaid: boolean("is_paid").notNull().default(false), // if true, personal users must pay/pick a package
    requiresPackage: boolean("requires_package").notNull().default(false), // if true, package is mandatory even for personal users
    freeListingPrice: bigint("free_listing_price", { mode: "number" }).notNull().default(0), // "pay-per-post" fallback fee in tomans (0 = free)
  }
);

// ─── Properties ────────────────────────────────────────────────────
export const properties = pgTable(
  "properties",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 200 }).notNull(),
    title: varchar("title", { length: 240 }).notNull(),
    description: text("description").notNull(),

    categoryId: integer("category_id").notNull().references(() => categories.id),
    userId: integer("user_id").references(() => users.id),
    agencyId: integer("agency_id").references(() => agencies.id),

    provinceId: integer("province_id").references(() => provinces.id),
    cityId: integer("city_id").notNull().references(() => cities.id),
    neighborhoodId: integer("neighborhood_id").references(() => neighborhoods.id),
    address: text("address"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),

    // Pricing (stored as tomans)
    price: bigint("price", { mode: "number" }),
    pricePerMeter: bigint("price_per_meter", { mode: "number" }),
    rentPrice: bigint("rent_price", { mode: "number" }),
    mortgagePrice: bigint("mortgage_price", { mode: "number" }),
    dailyPrice: bigint("daily_price", { mode: "number" }),

    // Specs
    area: integer("area"), // m2
    landArea: integer("land_area"),
    rooms: integer("rooms"),
    bathrooms: integer("bathrooms"),
    floor: integer("floor"),
    totalFloors: integer("total_floors"),
    yearBuilt: integer("year_built"),
    documentType: varchar("document_type", { length: 40 }),
    direction: varchar("direction", { length: 40 }),

    // Features (array of keys)
    features: jsonb("features").$type<string[]>().default([]),

    // Media
    coverImage: text("cover_image"),
    images: jsonb("images").$type<string[]>().default([]),
    videos: jsonb("videos").$type<string[]>().default([]),
    virtualTourUrl: text("virtual_tour_url"),
    floorPlanUrl: text("floor_plan_url"),
    threeDModelUrl: text("three_d_model_url"),
    brochureUrl: text("brochure_url"),
    cadFileUrl: text("cad_file_url"),

    // Smart pricing
    suggestedPrice: bigint("suggested_price", { mode: "number" }),
    suggestedPricePerMeter: bigint("suggested_price_per_meter", { mode: "number" }),
    manualPriceOverride: boolean("manual_price_override").notNull().default(false),

    // Per-property daily-rental commission rate (percent)
    bookingCommissionRate: integer("booking_commission_rate"),
    // Daily-rental options (visible on booking form)
    maxGuests: integer("max_guests"), // if null → no guest cap
    maxCars: integer("max_cars"), // if null or 0 → don't ask for car count
    askGuestCount: boolean("ask_guest_count").notNull().default(true),
    askCarCount: boolean("ask_car_count").notNull().default(false),

    // Flags
    isFeatured: boolean("is_featured").notNull().default(false),
    isUrgent: boolean("is_urgent").notNull().default(false),
    isVerified: boolean("is_verified").notNull().default(false),
    isLadder: boolean("is_ladder").notNull().default(false), // نردبان
    hasTour: boolean("has_tour").notNull().default(false),

    status: varchar("status", { length: 24 }).notNull().default("published"), // draft | pending | published | rejected | expired
    views: integer("views").notNull().default(0),
    favoritesCount: integer("favorites_count").notNull().default(0),

    metaTitle: varchar("meta_title", { length: 240 }),
    metaDescription: text("meta_description"),
    metaKeywords: text("meta_keywords"),

    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("properties_slug_uq").on(t.slug),
    index("properties_category_idx").on(t.categoryId),
    index("properties_city_idx").on(t.cityId),
    index("properties_status_idx").on(t.status),
    index("properties_user_idx").on(t.userId),
    index("properties_published_idx").on(t.publishedAt),
  ]
);

// ─── Packages ──────────────────────────────────────────────────────
export const packages = pgTable("packages", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  price: bigint("price", { mode: "number" }).notNull(),
  taxPercent: integer("tax_percent").notNull().default(9),
  discountPercent: integer("discount_percent").notNull().default(0),
  durationDays: integer("duration_days").notNull(),
  maxListings: integer("max_listings").notNull().default(1),
  maxImages: integer("max_images").notNull().default(5),
  maxVideos: integer("max_videos").notNull().default(0),
  allowVirtualTour: boolean("allow_virtual_tour").notNull().default(false),
  allow3dFile: boolean("allow_3d_file").notNull().default(false),
  allowFeatured: boolean("allow_featured").notNull().default(false),
  allowUrgent: boolean("allow_urgent").notNull().default(false),
  allowLadder: boolean("allow_ladder").notNull().default(false),
  allowColored: boolean("allow_colored").notNull().default(false),
  allowHomeFeature: boolean("allow_home_feature").notNull().default(false),
  allowSlider: boolean("allow_slider").notNull().default(false),
  priorityBoost: integer("priority_boost").notNull().default(0),
  maxCalls: integer("max_calls"),
  maxChats: integer("max_chats"),
  maxViews: integer("max_views"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Favorites ─────────────────────────────────────────────────────
export const favorites = pgTable(
  "favorites",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id),
    propertyId: integer("property_id").notNull().references(() => properties.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("fav_user_property_uq").on(t.userId, t.propertyId)]
);

// ─── Property views (one row per visitor per listing) ──────────────
// viewerKey is "u:<userId>" for signed-in users and "ip:<hash>" for guests.
export const propertyViews = pgTable(
  "property_views",
  {
    propertyId: integer("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
    viewerKey: varchar("viewer_key", { length: 80 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.propertyId, t.viewerKey] })]
);

// ─── Reviews ───────────────────────────────────────────────────────
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  agencyId: integer("agency_id").references(() => agencies.id),
  propertyId: integer("property_id").references(() => properties.id),
  bookingId: integer("booking_id"), // set for daily-rental reviews (from real guests)
  userId: integer("user_id"),
  authorName: varchar("author_name", { length: 120 }).notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  isVerified: boolean("is_verified").notNull().default(false), // verified guest review
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("reviews_property_idx").on(t.propertyId)]);

// ─── Faqs ──────────────────────────────────────────────────────────
export const faqs = pgTable("faqs", {
  id: serial("id").primaryKey(),
  question: varchar("question", { length: 300 }).notNull(),
  answer: text("answer").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

// ─── Contact Requests ──────────────────────────────────────────────
export const contactRequests = pgTable("contact_requests", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").references(() => properties.id),
  name: varchar("name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  message: text("message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Reports ───────────────────────────────────────────────────────
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => properties.id),
  reason: varchar("reason", { length: 80 }).notNull(),
  description: text("description"),
  status: varchar("status", { length: 24 }).notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Site Settings ─────────────────────────────────────────────────
export const settings = pgTable("settings", {
  key: varchar("key", { length: 80 }).primaryKey(),
  value: jsonb("value"),
});

// User uploads are kept in the database so uploaded URLs survive app releases and server restarts.
export const mediaAssets = pgTable("media_assets", {
  id: varchar("id", { length: 36 }).primaryKey(),
  mimeType: varchar("mime_type", { length: 80 }).notNull(),
  originalName: varchar("original_name", { length: 240 }).notNull(),
  dataBase64: text("data_base64").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  uploaderId: integer("uploader_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("media_assets_uploader_idx").on(t.uploaderId), index("media_assets_created_idx").on(t.createdAt)]);

// ─── Chat ─────────────────────────────────────────────────────────
export const chatConversations = pgTable(
  "chat_conversations",
  {
    id: serial("id").primaryKey(),
    propertyId: integer("property_id").references(() => properties.id),
    guestName: varchar("guest_name", { length: 120 }).notNull(),
    guestPhone: varchar("guest_phone", { length: 32 }).notNull(),
    ownerId: integer("owner_id").references(() => users.id),
    ownerName: varchar("owner_name", { length: 160 }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_conv_prop_idx").on(t.propertyId)]
);

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id").notNull().references(() => chatConversations.id),
    sender: varchar("sender", { length: 16 }).notNull(), // guest | owner
    body: text("body").notNull(),
    filtered: boolean("filtered").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_msg_conv_idx").on(t.conversationId)]
);

// ─── Discount Codes ────────────────────────────────────────────────
export const discountCodes = pgTable("discount_codes", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  kind: varchar("kind", { length: 10 }).notNull().default("percent"), // percent | fixed
  amount: integer("amount").notNull(),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").notNull().default(0),
  minPurchase: bigint("min_purchase", { mode: "number" }),
  maxDiscount: bigint("max_discount", { mode: "number" }),
  packageId: integer("package_id").references(() => packages.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Package Orders / Payments ─────────────────────────────────────
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  agencyId: integer("agency_id").references(() => agencies.id, { onDelete: "set null" }),
  packageId: integer("package_id").references(() => packages.id),
  propertyId: integer("property_id").references(() => properties.id),
  bookingId: integer("booking_id"),
  discountCodeId: integer("discount_code_id").references(() => discountCodes.id),
  amount: bigint("amount", { mode: "number" }).notNull(),
  discountAmount: bigint("discount_amount", { mode: "number" }).notNull().default(0),
  tax: bigint("tax", { mode: "number" }).notNull().default(0),
  finalAmount: bigint("final_amount", { mode: "number" }).notNull(),
  gateway: varchar("gateway", { length: 24 }).notNull().default("zarinpal"),
  gatewayAuthority: varchar("gateway_authority", { length: 80 }),
  gatewayRefId: varchar("gateway_ref_id", { length: 80 }),
  status: varchar("status", { length: 16 }).notNull().default("pending"), // pending | paid | failed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("orders_created_idx").on(t.createdAt)]);

// ─── Wallet Transactions ───────────────────────────────────────────
export const walletTx = pgTable("wallet_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  kind: varchar("kind", { length: 16 }).notNull(), // deposit | withdraw | booking | commission | refund
  amount: bigint("amount", { mode: "number" }).notNull(),
  balanceAfter: bigint("balance_after", { mode: "number" }).notNull(),
  description: text("description"),
  refId: varchar("ref_id", { length: 80 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("wallet_transactions_user_idx").on(t.userId)]);

// ─── Double-entry accounting ──────────────────────────────────────
export const financeAccounts = pgTable("finance_accounts", {
  level: varchar("level", { length: 16 }).notNull().default("general"),
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  type: varchar("type", { length: 16 }).notNull(), // asset | liability | equity | revenue | expense
  parentCode: varchar("parent_code", { length: 20 }),
  isSystem: boolean("is_system").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
});

export const financeEntries = pgTable("finance_entries", {
  documentDate: date("document_date").notNull().default(sql`(now() AT TIME ZONE 'Asia/Tehran')::date`),
  documentType: varchar("document_type", { length: 20 }).notNull().default("automatic"),
  idempotencyKey: varchar("idempotency_key", { length: 64 }).unique(),
  attachmentReference: varchar("attachment_reference", { length: 240 }),
  id: serial("id").primaryKey(),
  number: integer("number").notNull().unique(),
  description: text("description").notNull(),
  refType: varchar("ref_type", { length: 32 }),
  refId: integer("ref_id"),
  status: varchar("status", { length: 16 }).notNull().default("posted"),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("finance_entries_ref_uq").on(t.refType, t.refId),
  index("finance_entries_created_idx").on(t.createdAt),
]);

export const financeLines = pgTable("finance_lines", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id").notNull().references(() => financeEntries.id, { onDelete: "cascade" }),
  accountId: integer("account_id").notNull().references(() => financeAccounts.id),
  debit: bigint("debit", { mode: "number" }).notNull().default(0),
  credit: bigint("credit", { mode: "number" }).notNull().default(0),
  counterpartyUserId: integer("counterparty_user_id").references(() => users.id, { onDelete: "set null" }),
  description: text("description"),
}, (t) => [
  index("finance_lines_entry_idx").on(t.entryId),
  index("finance_lines_account_idx").on(t.accountId),
  index("finance_lines_party_idx").on(t.counterpartyUserId),
]);

// A host's available wallet amount is reserved while a payout is reviewed.
export const hostPayoutRequests = pgTable("host_payout_requests", {
  id: serial("id").primaryKey(),
  hostId: integer("host_id").notNull().references(() => users.id),
  amount: bigint("amount", { mode: "number" }).notNull(),
  iban: varchar("iban", { length: 34 }).notNull(),
  hostNote: text("host_note"),
  adminNote: text("admin_note"),
  trackingCode: varchar("tracking_code", { length: 100 }),
  status: varchar("status", { length: 16 }).notNull().default("pending"), // pending | paid | rejected | cancelled
  requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  paidAt: timestamp("paid_at", { withTimezone: true }),
}, (t) => [index("host_payout_requests_host_idx").on(t.hostId), index("host_payout_requests_status_idx").on(t.status)]);

// Host identity, settlement account, and per-host business terms.
export const hostProfiles = pgTable("host_profiles", {
  id: serial("id").primaryKey(),
  hostId: integer("host_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  entityType: varchar("entity_type", { length: 16 }).notNull().default("individual"), // individual | legal
  identityStatus: varchar("identity_status", { length: 20 }).notNull().default("incomplete"), // incomplete | submitted | verified | needs_info
  profile: jsonb("profile").$type<Record<string, string>>().notNull().default({}),
  accountHolder: varchar("account_holder", { length: 200 }),
  bankAccount: varchar("bank_account", { length: 40 }),
  iban: varchar("iban", { length: 34 }),
  commissionRate: integer("commission_rate"),
  payoutLimit: bigint("payout_limit", { mode: "number" }),
  activityBlocked: boolean("activity_blocked").notNull().default(true),
  blockReason: text("block_reason"),
  adminNote: text("admin_note"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("host_profiles_host_uq").on(t.hostId), index("host_profiles_status_idx").on(t.identityStatus)]);

export const hostDocuments = pgTable("host_documents", {
  id: serial("id").primaryKey(),
  hostId: integer("host_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 40 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("pending"), // requested | pending | approved | rejected
  required: boolean("required").notNull().default(false),
  blocksActivity: boolean("blocks_activity").notNull().default(false),
  requestNote: text("request_note"),
  reviewNote: text("review_note"),
  fileName: varchar("file_name", { length: 240 }),
  mimeType: varchar("mime_type", { length: 100 }),
  fileData: text("file_data"), // base64-encoded document, served only through an authenticated route
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewedBy: integer("reviewed_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("host_documents_host_idx").on(t.hostId), index("host_documents_status_idx").on(t.status)]);

// ─── Bookings ──────────────────────────────────────────────────────
export const bookings = pgTable(
  "bookings",
  {
    id: serial("id").primaryKey(),
    reservationCode: varchar("reservation_code", { length: 32 }),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    fundsReleasedAt: timestamp("funds_released_at", { withTimezone: true }),
    propertyId: integer("property_id").notNull().references(() => properties.id),
    hostId: integer("host_id").references(() => users.id),
    guestName: varchar("guest_name", { length: 120 }).notNull(),
    guestPhone: varchar("guest_phone", { length: 32 }).notNull(),
    checkIn: timestamp("check_in", { withTimezone: true }).notNull(),
    checkOut: timestamp("check_out", { withTimezone: true }).notNull(),
    guestCount: integer("guest_count").notNull().default(1),
    carCount: integer("car_count").notNull().default(0),
    nights: integer("nights").notNull(),
    pricePerNight: bigint("price_per_night", { mode: "number" }).notNull(),
    total: bigint("total", { mode: "number" }).notNull(),
    commissionRate: integer("commission_rate").notNull().default(10),
    commission: bigint("commission", { mode: "number" }).notNull(),
    hostShare: bigint("host_share", { mode: "number" }).notNull(),
    status: varchar("status", { length: 16 }).notNull().default("pending"), // pending | confirmed | cancelled | completed
    paymentStatus: varchar("payment_status", { length: 16 }).notNull().default("unpaid"),
    paymentMethod: varchar("payment_method", { length: 16 }), // wallet | gateway
    amountDueNow: bigint("amount_due_now", { mode: "number" }).notNull().default(0),
    remainingAtProperty: bigint("remaining_at_property", { mode: "number" }).notNull().default(0),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancellationReason: text("cancellation_reason"),
    refundAmount: bigint("refund_amount", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("bookings_prop_idx").on(t.propertyId), uniqueIndex("bookings_reservation_code_uq").on(t.reservationCode),
    index("bookings_created_idx").on(t.createdAt), index("bookings_status_idx").on(t.status), index("bookings_host_idx").on(t.hostId),
    index("bookings_guest_phone_idx").on(t.guestPhone), index("bookings_check_in_idx").on(t.checkIn),
  ]
);

// ─── Host booking cancellation requests ──────────────────────────
export const bookingCancellationRequests = pgTable(
  "booking_cancellation_requests",
  {
    id: serial("id").primaryKey(),
    bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }).unique(),
    hostId: integer("host_id").notNull().references(() => users.id),
    reason: text("reason").notNull(),
    status: varchar("status", { length: 16 }).notNull().default("pending"), // pending | approved | rejected
    rejectionReason: text("rejection_reason"),
    reviewedBy: integer("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("booking_cancel_status_idx").on(t.status), index("booking_cancel_host_idx").on(t.hostId)]
);

// ─── Inquiries (Smart Inquiry) ─────────────────────────────────────
export const inquiries = pgTable("inquiries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  requesterName: varchar("requester_name", { length: 120 }).notNull(),
  requesterPhone: varchar("requester_phone", { length: 32 }).notNull(),
  cityId: integer("city_id").references(() => cities.id),
  checkIn: timestamp("check_in", { withTimezone: true }).notNull(),
  checkOut: timestamp("check_out", { withTimezone: true }).notNull(),
  guests: integer("guests").notNull().default(1),
  budget: bigint("budget", { mode: "number" }),
  needs: text("needs"),
  status: varchar("status", { length: 16 }).notNull().default("open"), // open | expired | completed
  /** Hosts may only respond while now < expiresAt (createdAt + 20 minutes). */
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull().defaultNow(),
  notifiedCount: integer("notified_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("inquiries_created_idx").on(t.createdAt)]);

export const inquiryResponses = pgTable("inquiry_responses", {
  id: serial("id").primaryKey(),
  inquiryId: integer("inquiry_id").notNull().references(() => inquiries.id),
  propertyId: integer("property_id").notNull().references(() => properties.id),
  hostName: varchar("host_name", { length: 120 }).notNull(),
  hostPhone: varchar("host_phone", { length: 32 }).notNull(),
  offerPrice: bigint("offer_price", { mode: "number" }).notNull(),
  message: text("message"),
  status: varchar("status", { length: 16 }).notNull().default("offered"), // offered | accepted | rejected | expired
  /** Host-set validity window: the guest may book at this price only until this instant. */
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("inquiry_responses_inquiry_idx").on(t.inquiryId), index("inquiry_responses_property_idx").on(t.propertyId)]);

/** Short, token-based invite sent to a host by SMS — no login required. */
export const inquiryInvites = pgTable("inquiry_invites", {
  id: serial("id").primaryKey(),
  token: varchar("token", { length: 24 }).notNull().unique(),
  inquiryId: integer("inquiry_id").notNull().references(() => inquiries.id, { onDelete: "cascade" }),
  hostId: integer("host_id").notNull().references(() => users.id),
  status: varchar("status", { length: 16 }).notNull().default("pending"), // pending | accepted | rejected | expired
  respondedAt: timestamp("responded_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("inquiry_invites_unique").on(t.inquiryId, t.hostId)]);

// ─── Support Tickets ───────────────────────────────────────────────
export const tickets = pgTable("tickets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  agencyId: integer("agency_id").references(() => agencies.id, { onDelete: "set null" }),
  userName: varchar("user_name", { length: 120 }).notNull(),
  userPhone: varchar("user_phone", { length: 32 }).notNull(),
  category: varchar("category", { length: 32 }).notNull(),
  priority: varchar("priority", { length: 16 }).notNull().default("normal"),
  subject: varchar("subject", { length: 240 }).notNull(),
  body: text("body").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("open"), // open | closed
  rating: integer("rating"),
  /** Staff member the ticket is routed to (admin/host/agency). */
  assignedTo: integer("assigned_to").references(() => users.id, { onDelete: "set null" }),
  /** support | sales | daily | finance | technical | agency */
  department: varchar("department", { length: 32 }).notNull().default("support"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  closedBy: integer("closed_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("tickets_assigned_to_idx").on(t.assignedTo),
  index("tickets_department_idx").on(t.department),
]);

export const ticketMessages = pgTable("ticket_messages", {
  id: serial("id").primaryKey(),
  ticketId: integer("ticket_id").notNull().references(() => tickets.id),
  sender: varchar("sender", { length: 16 }).notNull(), // user | agency | admin
  /** Real author when known (staff replies / admin-created tickets). */
  authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
  body: text("body").notNull(),
  /** Internal staff-only note — never returned to the ticket owner. */
  isInternal: boolean("is_internal").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("ticket_messages_ticket_idx").on(t.ticketId)]);

// ─── SMS Logs ──────────────────────────────────────────────────────
export const smsLogs = pgTable("sms_logs", {
  id: serial("id").primaryKey(),
  provider: varchar("provider", { length: 16 }).notNull(), // sms.ir | kavenegar
  phone: varchar("phone", { length: 32 }).notNull(),
  body: text("body").notNull(),
  template: varchar("template", { length: 40 }),
  status: varchar("status", { length: 16 }).notNull().default("queued"), // sent | failed | sandbox | skipped | queued
  /** Provider-side status code (sms.ir `status`, Kavenegar `return.status`) when available. */
  providerStatus: varchar("provider_status", { length: 32 }),
  providerMessageId: varchar("provider_message_id", { length: 64 }),
  httpStatus: integer("http_status"),
  errorCode: varchar("error_code", { length: 32 }),
  errorMessage: text("error_message"),
  /** Truncated raw provider response, for debugging failed sends. */
  response: text("response"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("sms_logs_provider_idx").on(t.provider),
  index("sms_logs_status_idx").on(t.status),
  index("sms_logs_created_idx").on(t.createdAt),
]);

// ─── Price History (per neighborhood, per month) ───────────────────
export const priceHistory = pgTable(
  "price_history",
  {
    id: serial("id").primaryKey(),
    neighborhoodId: integer("neighborhood_id").notNull().references(() => neighborhoods.id),
    monthKey: varchar("month_key", { length: 8 }).notNull(), // e.g. "1403-04"
    avgPricePerMeter: bigint("avg_price_per_meter", { mode: "number" }).notNull(),
    minPricePerMeter: bigint("min_price_per_meter", { mode: "number" }).notNull(),
    maxPricePerMeter: bigint("max_price_per_meter", { mode: "number" }).notNull(),
    samples: integer("samples").notNull().default(0),
  },
  (t) => [index("price_hist_neigh_idx").on(t.neighborhoodId)]
);

// ─── Banned Words (chat & content) ────────────────────────────────
export const bannedWords = pgTable("banned_words", {
  id: serial("id").primaryKey(),
  word: varchar("word", { length: 80 }).notNull().unique(),
  scope: varchar("scope", { length: 24 }).notNull().default("all"), // chat | listing | all
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Feature Definitions (dynamic amenities) ──────────────────────
export const featureDefinitions = pgTable("feature_definitions", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 60 }).notNull().unique(),
  label: varchar("label", { length: 120 }).notNull(),
  groupName: varchar("group_name", { length: 60 }).notNull().default("عمومی"),
  icon: varchar("icon", { length: 8 }),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Category ↔ Feature (many-to-many) ────────────────────────────
export const categoryFeatures = pgTable(
  "category_features",
  {
    id: serial("id").primaryKey(),
    categoryId: integer("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
    featureId: integer("feature_id").notNull().references(() => featureDefinitions.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("catfeat_cat_feat_uq").on(t.categoryId, t.featureId)]
);

// ─── OTP codes (phone login) ──────────────────────────────────────
export const otpCodes = pgTable(
  "otp_codes",
  {
    id: serial("id").primaryKey(),
    phone: varchar("phone", { length: 32 }).notNull(),
    code: varchar("code", { length: 8 }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    verified: boolean("verified").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("otp_phone_idx").on(t.phone)]
);

// ─── Sessions (cookie-backed) ─────────────────────────────────────
export const sessions = pgTable(
  "sessions",
  {
    id: varchar("id", { length: 80 }).primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 24 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)]
);

// ─── Blog ────────────────────────────────────────────────────────
export const blogCategories = pgTable("blog_categories", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  coverImage: text("cover_image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 200 }).notNull().unique(),
    title: varchar("title", { length: 240 }).notNull(),
    excerpt: text("excerpt"),
    body: text("body").notNull(),
    coverImage: text("cover_image"),
    coverAlt: varchar("cover_alt", { length: 240 }),
    noIndex: boolean("no_index").notNull().default(false),
    ogImage: text("og_image"),
    authorName: varchar("author_name", { length: 120 }).notNull().default("تیم املاک‌یاب"),
    authorAvatar: text("author_avatar"),
    categoryId: integer("category_id").references(() => blogCategories.id),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    readingMinutes: integer("reading_minutes").notNull().default(4),
    viewsCount: integer("views_count").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    canonical: text("canonical"),
    metaTitle: varchar("meta_title", { length: 240 }),
    metaDescription: text("meta_description"),
    metaKeywords: text("meta_keywords"),
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("blog_published_idx").on(t.publishedAt),
    index("blog_cat_idx").on(t.categoryId),
  ]
);

// ─── Page Builder Documents (Elementor-style, JSON document per slug) ──
export const pageBuilderDocs = pgTable("page_builder_docs", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull().unique(), // "home"
  title: varchar("title", { length: 120 }).notNull().default("صفحه اصلی"),
  /** Working copy edited in the builder. */
  draftDoc: jsonb("draft_doc").$type<Record<string, unknown>>().notNull().default({}),
  /** Last published copy rendered on the public site. */
  publishedDoc: jsonb("published_doc").$type<Record<string, unknown>>().notNull().default({}),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Property Renewals (admin-driven, independent of packages) ─────
export const propertyRenewals = pgTable("property_renewals", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  adminId: integer("admin_id").references(() => users.id, { onDelete: "set null" }),
  previousExpiresAt: timestamp("previous_expires_at", { withTimezone: true }),
  newExpiresAt: timestamp("new_expires_at", { withTimezone: true }).notNull(),
  days: integer("days"),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("property_renewals_property_idx").on(t.propertyId)]);

// ─── Home Page Builder Blocks (legacy, superseded by page_builder_docs) ──
export const homeBlocks = pgTable("home_blocks", {
  id: serial("id").primaryKey(),
  kind: varchar("kind", { length: 32 }).notNull(), // hero | banner | category-grid | featured-list | latest-list | cta | html | stats | why | faq | blog
  title: varchar("title", { length: 200 }),
  subtitle: text("subtitle"),
  props: jsonb("props").$type<Record<string, unknown>>().notNull().default({}),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Host Panel Requests (user asks to become a daily-rental host) ─
export const hostRequests = pgTable(
  "host_requests",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    fullName: varchar("full_name", { length: 200 }).notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),
    email: varchar("email", { length: 200 }),
    propertyType: varchar("property_type", { length: 80 }),
    city: varchar("city", { length: 120 }),
    address: text("address"),
    experience: text("experience"),
    message: text("message"),
    status: varchar("status", { length: 16 }).notNull().default("pending"), // pending | approved | rejected
    adminNote: text("admin_note"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("host_req_user_idx").on(t.userId), index("host_req_status_idx").on(t.status)]
);

// ─── Per-date pricing (booking calendar) ───────────────────────────
export const bookingPricing = pgTable(
  "booking_pricing",
  {
    id: serial("id").primaryKey(),
    propertyId: integer("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
    date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD (gregorian)
    price: bigint("price", { mode: "number" }).notNull(),
    isBlocked: boolean("is_blocked").notNull().default(false),
    requiresApproval: boolean("requires_approval").notNull().default(false),
    commissionOnly: boolean("commission_only").notNull().default(false),
    note: varchar("note", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("booking_pricing_prop_date_uq").on(t.propertyId, t.date)]
);

// ─── Agency Case Files (پرزنت آژانس‌ها به مشتری) ───────────────────
export const caseFiles = pgTable(
  "case_files",
  {
    id: serial("id").primaryKey(),
    agencyId: integer("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
    ownerUserId: integer("owner_user_id").references(() => users.id),
    title: varchar("title", { length: 240 }).notNull(),
    description: text("description"),
    clientName: varchar("client_name", { length: 200 }),
    clientPhone: varchar("client_phone", { length: 32 }),
    // Preferences
    dealType: varchar("deal_type", { length: 24 }), // sale | rent | mortgage | daily
    budgetMin: bigint("budget_min", { mode: "number" }),
    budgetMax: bigint("budget_max", { mode: "number" }),
    areaMin: integer("area_min"),
    areaMax: integer("area_max"),
    rooms: integer("rooms"),
    notes: text("notes"),
    // Presentation
    shareToken: varchar("share_token", { length: 64 }).notNull().unique(),
    theme: varchar("theme", { length: 24 }).notNull().default("emerald"),
    status: varchar("status", { length: 16 }).notNull().default("active"), // draft | active | closed
    viewsCount: integer("views_count").notNull().default(0),
    lastViewedAt: timestamp("last_viewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("cf_agency_idx").on(t.agencyId)]
);

export const caseFileItems = pgTable(
  "case_file_items",
  {
    id: serial("id").primaryKey(),
    caseFileId: integer("case_file_id").notNull().references(() => caseFiles.id, { onDelete: "cascade" }),
    propertyId: integer("property_id").references(() => properties.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    agentNote: text("agent_note"), // یادداشت شخصی کارشناس
    // Client-facing feedback
    clientReaction: varchar("client_reaction", { length: 16 }), // liked | disliked | interested | rejected
    clientNote: text("client_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("cfi_case_idx").on(t.caseFileId),
    uniqueIndex("cfi_case_prop_uq").on(t.caseFileId, t.propertyId),
  ]
);

// ─── Favorites: no change to existing table needed ────────────────

// ─── SMS Templates (patterns configured in admin, sent by name+vars) ─
export const smsTemplates = pgTable(
  "sms_templates",
  {
    id: serial("id").primaryKey(),
    key: varchar("key", { length: 60 }).notNull().unique(), // canonical event name (e.g. "booking_confirmed")
    label: varchar("label", { length: 120 }).notNull(),
    provider: varchar("provider", { length: 16 }).notNull().default("sms.ir"), // sms.ir | kavenegar
    method: varchar("method", { length: 16 }).notNull().default("pattern"), // pattern | verify | send
    patternCode: varchar("pattern_code", { length: 80 }), // e.g. sms.ir template code or kavenegar template
    body: text("body"), // for `send` (raw method) — supports {{var}} placeholders
    variables: jsonb("variables").$type<string[]>().notNull().default([]), // e.g. ["name","code","date"]
    isActive: boolean("is_active").notNull().default(true),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ─── Push Subscriptions (Web Push) ──────────────────────────────────
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("push_sub_user_idx").on(t.userId)]
);

// ─── Notifications (in-app + push queue) ────────────────────────────
export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 32 }).notNull(), // booking_new | booking_paid | booking_cancelled | payout | chat | inquiry
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    url: varchar("url", { length: 300 }),
    icon: varchar("icon", { length: 60 }),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("notif_user_idx").on(t.userId),
    index("notif_read_idx").on(t.isRead),
  ]
);

// ─── Host Analytics Snapshot (loyalty engine cache) ─────────────────
export const hostAnalytics = pgTable(
  "host_analytics",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    cityId: integer("city_id").references(() => cities.id),
    // Metrics
    inquiriesReceived: integer("inquiries_received").notNull().default(0),
    inquiriesResponded: integer("inquiries_responded").notNull().default(0),
    avgResponseSeconds: integer("avg_response_seconds"), // avg reply time
    fastestResponseSeconds: integer("fastest_response_seconds"),
    bookingsConfirmed: integer("bookings_confirmed").notNull().default(0),
    bookingsCancelled: integer("bookings_cancelled").notNull().default(0),
    totalRevenue: bigint("total_revenue", { mode: "number" }).notNull().default(0),
    avgOfferPrice: bigint("avg_offer_price", { mode: "number" }),
    cityAvgOfferPrice: bigint("city_avg_offer_price", { mode: "number" }),
    priceCompetitivenessScore: integer("price_competitiveness_score").notNull().default(50), // 0-100
    responseScore: integer("response_score").notNull().default(50), // 0-100
    reliabilityScore: integer("reliability_score").notNull().default(50), // 0-100 (accepted / offered)
    loyaltyScore: integer("loyalty_score").notNull().default(50), // 0-100 composite
    loyaltyTier: varchar("loyalty_tier", { length: 20 }).notNull().default("bronze"), // bronze | silver | gold | platinum
    priorityBoost: integer("priority_boost").notNull().default(0),
    isFeatured: boolean("is_featured").notNull().default(false),
    computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("host_analytics_user_uq").on(t.userId),
    index("host_analytics_tier_idx").on(t.loyaltyTier),
  ]
);

// ─── Price Estimator Config (per city / per neighborhood) ──────────
export const priceEstimatorConfig = pgTable(
  "price_estimator_config",
  {
    id: serial("id").primaryKey(),
    scopeType: varchar("scope_type", { length: 16 }).notNull(), // city | neighborhood | global
    scopeId: integer("scope_id"), // city_id or neighborhood_id (null for global)
    basePricePerMeter: bigint("base_price_per_meter", { mode: "number" }).notNull(),
    // coefficients (percent, e.g. 5 means +5% or -5% depending on sign)
    floorCoef: integer("floor_coef").notNull().default(1),
    ageCoef: integer("age_coef").notNull().default(-2),
    elevatorCoef: integer("elevator_coef").notNull().default(5),
    parkingCoef: integer("parking_coef").notNull().default(6),
    storageCoef: integer("storage_coef").notNull().default(3),
    documentSingleCoef: integer("document_single_coef").notNull().default(5),
    documentSharedCoef: integer("document_shared_coef").notNull().default(-8),
    southCoef: integer("south_coef").notNull().default(4),
    cornerCoef: integer("corner_coef").notNull().default(6),
    poolCoef: integer("pool_coef").notNull().default(3),
    isActive: boolean("is_active").notNull().default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("price_cfg_scope_idx").on(t.scopeType, t.scopeId)]
);

export const financeAudit = pgTable("finance_audit", {
 id: serial("id").primaryKey(),
 actorId: integer("actor_id").references(() => users.id),
 action: varchar("action", { length: 40 }).notNull(),
 entityId: integer("entity_id"),
 detail: jsonb("detail").$type<Record<string, unknown>>().notNull(),
 createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Property viewings (قرار بازدید) ────────────────────────────────
// status: requested | confirmed | cancelled | done
export const propertyViewings = pgTable(
  "property_viewings",
  {
    id: serial("id").primaryKey(),
    propertyId: integer("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
    requesterId: integer("requester_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    ownerId: integer("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("requested"),
    // Owner's counter-proposal while status = reschedule_proposed (visitor accepts or declines).
    proposedAt: timestamp("proposed_at", { withTimezone: true }),
    note: text("note"),
    reminderSent: boolean("reminder_sent").notNull().default(false), // 1 hour before
    reminderDaySent: boolean("reminder_day_sent").notNull().default(false), // 24 hours before
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("viewings_owner_idx").on(t.ownerId, t.scheduledAt),
    index("viewings_requester_idx").on(t.requesterId),
    // One live visit per owner and time: two visitors can never hold the same slot.
    uniqueIndex("viewings_owner_slot_uq").on(t.ownerId, t.scheduledAt).where(sql`status in ('requested','confirmed','reschedule_proposed')`),
  ]
);

// Owner's weekly visiting hours. weekday: 0 = Saturday … 6 = Friday (Iranian week). Minutes are Tehran local time.
export const viewingAvailability = pgTable(
  "viewing_availability",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
    slotMinutes: integer("slot_minutes").notNull().default(30),
  },
  (t) => [index("viewing_availability_owner_idx").on(t.ownerId)]
);

// ─── CRM for agents (پیگیری مشتریان) ───────────────────────────────
export const crmContacts = pgTable(
  "crm_contacts",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }), // linked account, if any
    name: varchar("name", { length: 128 }).notNull(),
    phone: varchar("phone", { length: 32 }),
    // new | visited | interested | negotiating | won | lost
    category: varchar("category", { length: 16 }).notNull().default("new"),
    source: varchar("source", { length: 16 }).notNull().default("manual"), // manual | visitor | favorite | viewing
    // What the client is looking for (drives property matching).
    dealType: varchar("deal_type", { length: 24 }), // sale | rent | mortgage | daily
    cityId: integer("city_id").references(() => cities.id, { onDelete: "set null" }),
    budgetMax: bigint("budget_max", { mode: "number" }), // tomans, for the price of the chosen deal
    roomsMin: integer("rooms_min"),
    areaMin: integer("area_min"),
    // Follow-up cadence.
    lastContactedAt: timestamp("last_contacted_at", { withTimezone: true }),
    nextActionAt: timestamp("next_action_at", { withTimezone: true }),
    nextAction: varchar("next_action", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("crm_contacts_owner_idx").on(t.ownerId, t.category)]
);

export const crmContactProperties = pgTable(
  "crm_contact_properties",
  {
    contactId: integer("contact_id").notNull().references(() => crmContacts.id, { onDelete: "cascade" }),
    propertyId: integer("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.contactId, t.propertyId] })]
);

export const crmContactCaseFiles = pgTable(
  "crm_contact_case_files",
  {
    contactId: integer("contact_id").notNull().references(() => crmContacts.id, { onDelete: "cascade" }),
    caseFileId: integer("case_file_id").notNull().references(() => caseFiles.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.contactId, t.caseFileId] })]
);

// kind: note | task | reminder | meeting. Tasks, reminders and meetings may carry a due time that triggers an SMS to the agent.
export const crmActivities = pgTable(
  "crm_activities",
  {
    id: serial("id").primaryKey(),
    contactId: integer("contact_id").notNull().references(() => crmContacts.id, { onDelete: "cascade" }),
    ownerId: integer("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 12 }).notNull(),
    body: text("body").notNull(),
    outcome: varchar("outcome", { length: 24 }), // for call | message: answered | no_answer | callback | interested | not_interested | visit_set
    dueAt: timestamp("due_at", { withTimezone: true }),
    done: boolean("done").notNull().default(false),
    reminderSent: boolean("reminder_sent").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("crm_activities_due_idx").on(t.ownerId, t.dueAt)]
);

