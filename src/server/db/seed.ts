/**
 * Seeds an empty database with the current price list from the PRD.
 * Durations, hair packs, hours, zones and fees are placeholders for the owner to edit in the admin.
 *
 * Run: npm run db:seed
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "./schema";

const client = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
const db = drizzle(client, { schema: s });

type OptionSeed = { label: string; pence: number; description?: string; durationMin?: number; hairPacks?: number; groupKey?: string };

type Size = "Small" | "Medium" | "Large" | "Jumbo";
type Length = "Shoulder" | "Mid-back" | "Waist" | "Bum" | "Lemonade style";

/** Placeholder durations (minutes) and hair packs per size × length; the owner refines these. */
const SIZE_FACTOR: Record<Size, { minutes: number; packs: number }> = {
  Small: { minutes: 0, packs: 0 },
  Medium: { minutes: -60, packs: -1 },
  Large: { minutes: -120, packs: -2 },
  Jumbo: { minutes: -150, packs: -3 },
};
const LENGTH_BASE: Record<Length, { minutes: number; packs: number }> = {
  Shoulder: { minutes: 300, packs: 5 },
  "Mid-back": { minutes: 360, packs: 6 },
  Waist: { minutes: 420, packs: 7 },
  Bum: { minutes: 480, packs: 8 },
  "Lemonade style": { minutes: 390, packs: 6 },
};

const BRAID_EXTRAS: OptionSeed[] = [
  { label: "Curled ends / twists", pence: 0, description: "Curled or twisted ends", groupKey: "finish" },
  { label: "Medium full boho / goddess", pence: 500, description: "1–2 curly strands per braid", durationMin: 30, hairPacks: 1, groupKey: "finish" },
  { label: "Extra full boho", pence: 1000, description: "3–5 curly strands per braid", durationMin: 60, hairPacks: 2, groupKey: "finish" },
];

const HAIR_ADVICE =
  "Pre-stretched braiding hair (e.g. X-pression or Spetra). Popular colours: 1, 1B, 2, 4, 27, 30, 350, 613. Message us if you'd like help choosing.";

interface SizedSeed {
  name: string;
  slug: string;
  description: string;
  sizes: Partial<Record<Size, number>>;
  lengths: Partial<Record<Length, number>>;
}

const SIZED: (SizedSeed & { category: string })[] = [
  {
    category: "knotless",
    name: "Knotless braids",
    slug: "knotless-braids",
    description: "Lightweight braids that start with your natural hair for a flat, tension-free root.",
    sizes: { Small: 7500, Medium: 6500, Large: 5500, Jumbo: 5000 },
    lengths: { Shoulder: 0, "Mid-back": 1000, Waist: 2000, Bum: 2500 },
  },
  {
    category: "box-braids",
    name: "Box braids",
    slug: "box-braids",
    description: "Classic protective braids with neat square parts.",
    sizes: { Small: 7000, Medium: 6000, Large: 5000, Jumbo: 4500 },
    lengths: { Shoulder: 0, "Mid-back": 1000, Waist: 2000, Bum: 2500 },
  },
  {
    category: "fulani",
    name: "Fulani braids",
    slug: "fulani-braids",
    description: "Cornrows at the front with braids at the back, finished with a centre braid.",
    sizes: { Small: 8000, Medium: 7000, Large: 6000 },
    lengths: { Shoulder: 0, "Mid-back": 1000, Waist: 2000, "Lemonade style": 3000 },
  },
];

const FROM_SERVICES = [
  { category: "dreadlocks", name: "Re-twist", slug: "loc-retwist", pence: 5000, minutes: 150 },
  { category: "dreadlocks", name: "Loc styles", slug: "loc-styles", pence: 3000, minutes: 90 },
  { category: "men", name: "Men's cornrows", slug: "mens-cornrows", pence: 3000, minutes: 90 },
  { category: "men", name: "Men's braids", slug: "mens-braids", pence: 3500, minutes: 150 },
  { category: "children", name: "Children's cornrows", slug: "kids-cornrows", pence: 3000, minutes: 90 },
  { category: "children", name: "Children's box braids", slug: "kids-box-braids", pence: 4000, minutes: 180 },
];

const CATEGORIES = [
  { slug: "knotless", name: "Knotless braids", description: "Light, neat and gentle on the scalp." },
  { slug: "box-braids", name: "Box braids", description: "The timeless protective style." },
  { slug: "fulani", name: "Fulani braids", description: "Cornrows meet braids, with a lemonade option." },
  { slug: "cornrows", name: "Cornrows", description: "Priced by number of braids." },
  { slug: "dreadlocks", name: "Dreadlocks", description: "Re-twists and loc styles." },
  { slug: "men", name: "Men", description: "Cornrows and braids for men." },
  { slug: "children", name: "Children", description: "Shorter sessions; a parent or guardian stays." },
  { slug: "custom", name: "Custom request", description: "Something else in mind? Send photos for a quote." },
];

const POLICIES = [
  ["deposit", "Deposit", "A £10 non-refundable deposit secures your booking and is deducted from your total. You can also pay in full when you book; only the deposit is non-refundable."],
  ["reschedule", "Rescheduling", "You can reschedule free of charge up to 48 hours before your appointment, once per booking. Your deposit carries over."],
  ["cancellation", "Late cancellation & no-shows", "Cancelling within 48 hours or not attending forfeits your deposit. Repeat no-shows may be blocked from booking online."],
  ["lateness", "Lateness", "There is a 15-minute grace period. After that your style may be shortened or rebooked."],
  ["hair-prep", "Hair preparation", "Please arrive with your hair washed, detangled and blow-dried."],
  ["natural-length", "Natural hair length", "Your natural hair must be shorter than the length of the style you book."],
  ["extensions", "Extensions", "Prices do not include braiding hair. Bring the amount shown in your booking."],
  ["children", "Children", "A parent or guardian must stay for the whole appointment."],
  ["guests", "Extra guests", "Please don't bring extra guests to the studio unless agreed beforehand."],
  ["home-service", "Home service", "Please provide a chair, a power socket and good light."],
] as const;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function insertOptions(tx: Tx, serviceId: string, kind: (typeof s.optionKind.enumValues)[number], options: OptionSeed[]) {
  return tx
    .insert(s.serviceOptions)
    .values(
      options.map((o, i) => ({
        serviceId,
        kind,
        label: o.label,
        description: o.description ?? null,
        pricePence: o.pence,
        durationMin: o.durationMin ?? 0,
        hairPacks: o.hairPacks ?? 0,
        groupKey: o.groupKey ?? null,
        sortOrder: i,
      })),
    )
    .returning();
}

async function seedCatalogue(tx: Tx) {
  const cats = await tx
    .insert(s.categories)
    .values(CATEGORIES.map((c, i) => ({ ...c, sortOrder: i })))
    .returning();
  const categoryId = (slug: string) => cats.find((c) => c.slug === slug)!.id;

  for (const [i, seed] of SIZED.entries()) {
    const [service] = await tx
      .insert(s.services)
      .values({ categoryId: categoryId(seed.category), slug: seed.slug, name: seed.name, description: seed.description, pricingType: "sized", hairAdvice: HAIR_ADVICE, sortOrder: i })
      .returning();
    const sizes = await insertOptions(tx, service.id, "size", Object.entries(seed.sizes).map(([label, pence]) => ({ label, pence })));
    const lengths = await insertOptions(tx, service.id, "length", Object.entries(seed.lengths).map(([label, pence]) => ({ label, pence })));
    await insertOptions(tx, service.id, "extra", BRAID_EXTRAS);

    await tx.insert(s.serviceVariants).values(
      sizes.flatMap((size) =>
        lengths.map((length) => {
          const f = SIZE_FACTOR[size.label as keyof typeof SIZE_FACTOR];
          const b = LENGTH_BASE[length.label as keyof typeof LENGTH_BASE];
          return {
            serviceId: service.id,
            sizeOptionId: size.id,
            lengthOptionId: length.id,
            durationMin: b.minutes + f.minutes,
            hairPacks: Math.max(2, b.packs + f.packs),
          };
        }),
      ),
    );
  }

  const [cornrows] = await tx
    .insert(s.services)
    .values({ categoryId: categoryId("cornrows"), slug: "cornrows", name: "Cornrows", description: "Straight-back or patterned cornrows.", pricingType: "count", hairAdvice: HAIR_ADVICE })
    .returning();
  await insertOptions(tx, 
    cornrows.id,
    "count",
    [6, 8, 10, 12, 14].map((n, i) => ({ label: `${n} braids`, pence: 1000 + i * 500, durationMin: 60 + i * 15 })),
  );
  await insertOptions(tx, cornrows.id, "extra", [{ label: "With extensions", pence: 1000, durationMin: 30, hairPacks: 2 }]);

  await tx.insert(s.services).values([
    ...FROM_SERVICES.map((f, i) => ({
      categoryId: categoryId(f.category),
      slug: f.slug,
      name: f.name,
      pricingType: "from" as const,
      basePricePence: f.pence,
      baseDurationMin: f.minutes,
      sortOrder: i,
    })),
    {
      categoryId: categoryId("custom"),
      slug: "custom-request",
      name: "Custom request",
      description: "Styles not listed can be discussed. Send a description and we'll reply with a quote.",
      pricingType: "custom" as const,
    },
  ]);
}

async function seedBusiness(tx: Tx) {
  await tx.insert(s.settings).values({
    businessName: "Favourica Hair & Beauty",
    contactEmail: "hello@favourica.co.uk",
    instagramUrl: "https://www.instagram.com/favouricahairandbeauty",
    tiktokUrl: "https://www.tiktok.com/@favouricahairandbeauty",
    serviceArea: "Derby & Burton",
    studioPostcode: "DE1 1AA",
    studioAddress: "Studio address to be confirmed",
    depositPence: 1000,
    cancellationWindowHours: 48,
    maxReschedules: 1,
    slotStepMin: 30,
    bufferMin: 30,
    minNoticeHours: 24,
    bookingHorizonDays: 60,
    maxBookingsPerDay: 2,
    slotHoldMinutes: 10,
    quotePaymentHours: 48,
    maxRadiusMiles: 25,
    homeMinSpendPence: 5000,
  });

  // Tuesday–Saturday, 9am–7pm.
  await tx.insert(s.weeklyHours).values([2, 3, 4, 5, 6].map((weekday) => ({ weekday, openMinute: 9 * 60, closeMinute: 19 * 60 })));

  await tx.insert(s.travelZones).values([
    { name: "Derby city", model: "comfort", postcodePrefixes: ["DE1", "DE3", "DE21", "DE22", "DE23", "DE24"], fixedFeePence: 1500, sortOrder: 0 },
    { name: "Burton town", model: "comfort", postcodePrefixes: ["DE13", "DE14", "DE15"], fixedFeePence: 1500, sortOrder: 1 },
    { name: "Outer areas & villages", model: "mileage", postcodePrefixes: ["*"], callOutPence: 500, perMilePence: 60, sortOrder: 2 },
  ]);

  await tx.insert(s.policies).values(POLICIES.map(([slug, title, body], i) => ({ slug, title, body, sortOrder: i })));
}

async function main() {
  if (await db.$count(s.settings)) {
    console.log("Database already seeded, skipping.");
    return;
  }
  await db.transaction(async (tx) => {
    await seedCatalogue(tx);
    await seedBusiness(tx);
  });
  console.log("Seeded catalogue, settings, hours, travel zones and policies.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.end());
