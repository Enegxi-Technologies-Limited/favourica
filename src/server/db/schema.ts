import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { BOOKING_STATUSES } from "@/domain/booking";
import type { PriceLine } from "@/domain/pricing";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());
const instant = (name: string) => timestamp(name, { withTimezone: true });
const pence = (name: string) => integer(name).notNull().default(0);
const sortOrder = () => integer("sort_order").notNull().default(0);
const active = () => boolean("active").notNull().default(true);

export const pricingType = pgEnum("pricing_type", ["sized", "count", "from", "custom"]);
export const optionKind = pgEnum("option_kind", ["size", "length", "count", "extra"]);
export const bookingStatus = pgEnum("booking_status", BOOKING_STATUSES);
export const locationType = pgEnum("location_type", ["studio", "home"]);
export const travelModel = pgEnum("travel_model", ["comfort", "mileage"]);
// "full": the whole price paid online up front, deposit included.
export const paymentType = pgEnum("payment_type", ["deposit", "full", "balance", "refund"]);
export const paymentMethod = pgEnum("payment_method", ["card", "cash", "bank_transfer"]);
export const jobStatus = pgEnum("job_status", ["pending", "processing", "done", "failed", "cancelled"]);
export const enquiryType = pgEnum("enquiry_type", ["custom_style", "outside_area"]);
export const enquiryStatus = pgEnum("enquiry_status", ["new", "replied", "closed"]);

// ─── Catalogue ──────────────────────────────────────────────────────────────

export const categories = pgTable("categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  photoUrl: text("photo_url"),
  sortOrder: sortOrder(),
  active: active(),
});

export const services = pgTable(
  "services",
  {
    id: id(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    photoUrl: text("photo_url"),
    pricingType: pricingType("pricing_type").notNull(),
    basePricePence: pence("base_price_pence"),
    baseDurationMin: integer("base_duration_min").notNull().default(0),
    hairAdvice: text("hair_advice"),
    sortOrder: sortOrder(),
    active: active(),
  },
  (t) => [index("services_category_idx").on(t.categoryId)],
);

export const serviceOptions = pgTable(
  "service_options",
  {
    id: id(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    kind: optionKind("kind").notNull(),
    label: text("label").notNull(),
    description: text("description"),
    pricePence: pence("price_pence"),
    durationMin: integer("duration_min").notNull().default(0),
    hairPacks: integer("hair_packs").notNull().default(0),
    groupKey: text("group_key"),
    sortOrder: sortOrder(),
    active: active(),
  },
  (t) => [index("service_options_service_idx").on(t.serviceId)],
);

/** Valid size × length combinations, with the duration and hair needed for each. */
export const serviceVariants = pgTable(
  "service_variants",
  {
    id: id(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    sizeOptionId: uuid("size_option_id")
      .notNull()
      .references(() => serviceOptions.id, { onDelete: "cascade" }),
    lengthOptionId: uuid("length_option_id")
      .notNull()
      .references(() => serviceOptions.id, { onDelete: "cascade" }),
    durationMin: integer("duration_min").notNull(),
    hairPacks: integer("hair_packs").notNull().default(0),
    active: active(),
  },
  (t) => [unique("service_variants_combo_uq").on(t.sizeOptionId, t.lengthOptionId)],
);

// ─── Clients & bookings ─────────────────────────────────────────────────────

export const clients = pgTable("clients", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  instagram: text("instagram"),
  smsOptIn: boolean("sms_opt_in").notNull().default(false),
  marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
  notes: text("notes"),
  blocked: boolean("blocked").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export interface BookingStyleSnapshot {
  optionIds: string[];
  summary: string;
  lines: PriceLine[];
  /** Recommended hair brand/colours at the time of booking. */
  hairAdvice: string | null;
}

export const bookings = pgTable(
  "bookings",
  {
    id: id(),
    reference: text("reference").notNull().unique(),
    /** Secret in the client's manage link; never shown in admin lists or logs. */
    accessToken: text("access_token").notNull().unique(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id),
    style: jsonb("style").$type<BookingStyleSnapshot>().notNull(),
    status: bookingStatus("status").notNull(),

    startAt: instant("start_at").notNull(),
    endAt: instant("end_at").notNull(),
    /** Start/end including travel and buffer; guarded by the no-overlap constraint. */
    blockedFrom: instant("blocked_from").notNull(),
    blockedTo: instant("blocked_to").notNull(),
    durationMin: integer("duration_min").notNull(),
    holdExpiresAt: instant("hold_expires_at"),
    rescheduleCount: smallint("reschedule_count").notNull().default(0),

    locationType: locationType("location_type").notNull(),
    address: text("address"),
    postcode: text("postcode"),
    travelZone: text("travel_zone"),
    travelModel: travelModel("travel_model"),
    distanceMiles: real("distance_miles"),
    travelMinutes: integer("travel_minutes").notNull().default(0),

    servicePence: pence("service_pence"),
    travelPence: pence("travel_pence"),
    totalPence: pence("total_pence"),
    depositPence: pence("deposit_pence"),
    /** The client pays (or paid) the whole price online instead of only the deposit. */
    payInFull: boolean("pay_in_full").notNull().default(false),
    hairPacks: integer("hair_packs").notNull().default(0),

    clientNotes: text("client_notes"),
    ownerNotes: text("owner_notes"),
    source: text("source"),
    checkoutSessionId: text("checkout_session_id"),
    confirmedAt: instant("confirmed_at"),
    completedAt: instant("completed_at"),
    cancelledAt: instant("cancelled_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("bookings_start_idx").on(t.startAt),
    index("bookings_client_idx").on(t.clientId),
    index("bookings_status_idx").on(t.status),
    check("bookings_times_chk", sql`${t.blockedFrom} <= ${t.startAt} and ${t.startAt} < ${t.endAt} and ${t.endAt} <= ${t.blockedTo}`),
    // The no-overlap EXCLUDE constraint lives in a hand-written migration (drizzle cannot express it).
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id),
    type: paymentType("type").notNull(),
    method: paymentMethod("method").notNull(),
    amountPence: integer("amount_pence").notNull(),
    /** Stripe payment intent / refund id; unique so webhook retries are idempotent. */
    externalRef: text("external_ref").unique(),
    paidAt: instant("paid_at").notNull().defaultNow(),
  },
  (t) => [index("payments_booking_idx").on(t.bookingId)],
);

/**
 * One-time codes for clients signing in with just their email. Only a keyed hash is stored; a code
 * works once, for a few minutes, and only a handful of wrong guesses are allowed.
 */
export const loginCodes = pgTable(
  "login_codes",
  {
    id: id(),
    email: text("email").notNull(),
    codeHash: text("code_hash").notNull(),
    attempts: smallint("attempts").notNull().default(0),
    expiresAt: instant("expires_at").notNull(),
    usedAt: instant("used_at"),
    createdAt: instant("created_at").notNull().defaultNow(),
  },
  (t) => [index("login_codes_email_idx").on(t.email, t.createdAt)],
);

export const enquiries = pgTable("enquiries", {
  id: id(),
  type: enquiryType("type").notNull(),
  status: enquiryStatus("status").notNull().default("new"),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  postcode: text("postcode"),
  message: text("message").notNull(),
  createdAt: createdAt(),
});

// ─── Schedule ───────────────────────────────────────────────────────────────

export const weeklyHours = pgTable(
  "weekly_hours",
  {
    id: id(),
    weekday: smallint("weekday").notNull(),
    openMinute: smallint("open_minute").notNull(),
    closeMinute: smallint("close_minute").notNull(),
  },
  (t) => [
    check("weekly_hours_weekday_chk", sql`${t.weekday} between 0 and 6`),
    check("weekly_hours_range_chk", sql`${t.openMinute} >= 0 and ${t.closeMinute} <= 1440 and ${t.openMinute} < ${t.closeMinute}`),
  ],
);

export const timeOff = pgTable(
  "time_off",
  {
    id: id(),
    startsAt: instant("starts_at").notNull(),
    endsAt: instant("ends_at").notNull(),
    reason: text("reason"),
  },
  (t) => [check("time_off_range_chk", sql`${t.startsAt} < ${t.endsAt}`)],
);

// ─── Business configuration ─────────────────────────────────────────────────

export const travelZones = pgTable("travel_zones", {
  id: id(),
  name: text("name").notNull(),
  model: travelModel("model").notNull(),
  postcodePrefixes: text("postcode_prefixes").array().notNull(),
  fixedFeePence: pence("fixed_fee_pence"),
  callOutPence: pence("call_out_pence"),
  perMilePence: pence("per_mile_pence"),
  sortOrder: sortOrder(),
});

/** Single-row table of owner-editable business settings. */
export const settings = pgTable(
  "settings",
  {
    id: smallint("id").primaryKey().default(1),
    businessName: text("business_name").notNull(),
    contactEmail: text("contact_email").notNull(),
    whatsappNumber: text("whatsapp_number"),
    instagramUrl: text("instagram_url"),
    tiktokUrl: text("tiktok_url"),
    facebookUrl: text("facebook_url"),
    youtubeUrl: text("youtube_url"),
    xUrl: text("x_url"),
    threadsUrl: text("threads_url"),
    serviceArea: text("service_area").notNull(),
    studioPostcode: text("studio_postcode").notNull(),
    /** Shown only in confirmation emails, never on the public site. */
    studioAddress: text("studio_address").notNull(),
    bankDetails: text("bank_details"),
    /** Who clients contract with, e.g. "Jane Doe, trading as Favourica Hair & Beauty". Shown in the legal pages. */
    legalName: text("legal_name"),
    /** Public address for legal notices (may differ from the private studio address). */
    legalAddress: text("legal_address"),
    /** ICO data protection registration number, if registered. */
    icoNumber: text("ico_number"),

    depositPence: pence("deposit_pence"),
    travelFeeInDeposit: boolean("travel_fee_in_deposit").notNull().default(false),
    cancellationWindowHours: integer("cancellation_window_hours").notNull(),
    maxReschedules: integer("max_reschedules").notNull(),

    slotStepMin: integer("slot_step_min").notNull(),
    bufferMin: integer("buffer_min").notNull(),
    minNoticeHours: integer("min_notice_hours").notNull(),
    bookingHorizonDays: integer("booking_horizon_days").notNull(),
    maxBookingsPerDay: integer("max_bookings_per_day").notNull(),
    slotHoldMinutes: integer("slot_hold_minutes").notNull(),
    quotePaymentHours: integer("quote_payment_hours").notNull(),

    maxRadiusMiles: integer("max_radius_miles").notNull(),
    homeMinSpendPence: pence("home_min_spend_pence"),
    updatedAt: updatedAt(),
  },
  (t) => [check("settings_singleton_chk", sql`${t.id} = 1`)],
);

/** Owner-editable policy text shown on the Policies page and accepted at booking. */
export const policies = pgTable("policies", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  sortOrder: sortOrder(),
});

// ─── Reviews ────────────────────────────────────────────────────────────────

/** Client reviews the owner collects (in person, Instagram, TikTok, Google) and shows on the site. */
export const reviews = pgTable(
  "reviews",
  {
    id: id(),
    clientName: text("client_name").notNull(),
    rating: smallint("rating").notNull(),
    body: text("body").notNull(),
    /** The style the review is about; shown as a tag that links to booking it. */
    serviceId: uuid("service_id").references(() => services.id, { onDelete: "set null" }),
    /** Set when the client left it themselves from their booking link; one review per booking. */
    bookingId: uuid("booking_id")
      .unique()
      .references(() => bookings.id, { onDelete: "set null" }),
    source: text("source"),
    photoUrl: text("photo_url"),
    reviewedOn: date("reviewed_on").notNull(),
    published: boolean("published").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [check("reviews_rating_chk", sql`${t.rating} between 1 and 5`), index("reviews_published_idx").on(t.published, t.reviewedOn)],
);

// ─── Media ──────────────────────────────────────────────────────────────────

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/**
 * Uploaded images, stored in Postgres so the app needs no separate file storage. Rows are
 * immutable (a new upload gets a new id), so they can be cached forever at /media/<id>.
 */
export const media = pgTable("media", {
  id: id(),
  contentType: text("content_type").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: bytea("bytes").notNull(),
  createdAt: createdAt(),
});

// ─── Background jobs ────────────────────────────────────────────────────────

export const scheduledJobs = pgTable(
  "scheduled_jobs",
  {
    id: id(),
    type: text("type").notNull(),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
    runAt: instant("run_at").notNull(),
    status: jobStatus("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    lockedAt: instant("locked_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("scheduled_jobs_due_idx").on(t.status, t.runAt),
    unique("scheduled_jobs_booking_type_uq").on(t.bookingId, t.type),
  ],
);
