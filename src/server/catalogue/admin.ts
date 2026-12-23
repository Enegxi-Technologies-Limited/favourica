import "server-only";
import { asc, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db, schema } from "../db";
import { deleteImage, storeImage } from "../media";
import { CATALOGUE_TAG } from "./index";

const { categories, services, serviceOptions, serviceVariants } = schema;

/** Everything about one service, including inactive rows, for the owner's editor. */
export async function getServiceForAdmin(id: string) {
  const [service] = await db.select().from(services).where(eq(services.id, id));
  if (!service) return undefined;
  const [options, variants] = await Promise.all([
    db.select().from(serviceOptions).where(eq(serviceOptions.serviceId, id)).orderBy(asc(serviceOptions.kind), asc(serviceOptions.sortOrder)),
    db.select().from(serviceVariants).where(eq(serviceVariants.serviceId, id)),
  ]);
  return { service, options, variants };
}

export async function listServicesForAdmin() {
  const [cats, svcs] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    db.select().from(services).orderBy(asc(services.sortOrder)),
  ]);
  return cats.map((c) => ({ ...c, services: svcs.filter((s) => s.categoryId === c.id) }));
}

type ServicePatch = Partial<Pick<typeof services.$inferInsert, "name" | "description" | "basePricePence" | "baseDurationMin" | "hairAdvice" | "active">>;
type OptionPatch = Partial<Pick<typeof serviceOptions.$inferInsert, "label" | "description" | "pricePence" | "durationMin" | "hairPacks" | "active">>;
type VariantPatch = Partial<Pick<typeof serviceVariants.$inferInsert, "durationMin" | "hairPacks" | "active">>;

export async function updateService(id: string, patch: ServicePatch) {
  await db.update(services).set(patch).where(eq(services.id, id));
  updateTag(CATALOGUE_TAG);
}

/** Replaces (or, with null, removes) a service's photo; the previous image is deleted with it. */
export async function setServicePhoto(id: string, file: File | null) {
  await db.transaction(async (tx) => {
    const [current] = await tx.select({ photoUrl: services.photoUrl }).from(services).where(eq(services.id, id)).for("update");
    if (!current) throw new Error("Service not found");
    const photoUrl = file ? await storeImage(tx, file) : null;
    await tx.update(services).set({ photoUrl }).where(eq(services.id, id));
    await deleteImage(tx, current.photoUrl);
  });
  updateTag(CATALOGUE_TAG);
}

export async function updateOption(id: string, patch: OptionPatch) {
  await db.update(serviceOptions).set(patch).where(eq(serviceOptions.id, id));
  updateTag(CATALOGUE_TAG);
}

export async function updateVariant(id: string, patch: VariantPatch) {
  await db.update(serviceVariants).set(patch).where(eq(serviceVariants.id, id));
  updateTag(CATALOGUE_TAG);
}

/**
 * Adds an option. For a sized service, a new size or length is paired with every existing
 * length or size as variants, so the combination is immediately bookable and editable.
 */
export async function addOption(input: { serviceId: string; kind: "size" | "length" | "count" | "extra"; label: string; pricePence: number; durationMin: number }) {
  await db.transaction(async (tx) => {
    const siblings = await tx.select().from(serviceOptions).where(eq(serviceOptions.serviceId, input.serviceId));
    const [option] = await tx
      .insert(serviceOptions)
      .values({ ...input, sortOrder: siblings.filter((o) => o.kind === input.kind).length })
      .returning();

    if (input.kind === "size" || input.kind === "length") {
      const partners = siblings.filter((o) => o.kind === (input.kind === "size" ? "length" : "size"));
      if (partners.length) {
        await tx.insert(serviceVariants).values(
          partners.map((p) => ({
            serviceId: input.serviceId,
            sizeOptionId: input.kind === "size" ? option.id : p.id,
            lengthOptionId: input.kind === "length" ? option.id : p.id,
            durationMin: input.durationMin,
          })),
        );
      }
    }
  });
  updateTag(CATALOGUE_TAG);
}
