import "server-only";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";
import { db, schema, type Executor } from "../db";

const { media } = schema;

/** Largest upload accepted before processing; keep below `serverActions.bodySizeLimit`. */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
/** File types offered in the picker. iOS converts HEIC photos to JPEG for this list. */
export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/avif";

const MAX_EDGE = 2000;
const PREFIX = "/media/";

export const mediaUrl = (id: string) => `${PREFIX}${id}`;

function mediaIdFromUrl(url: string | null): string | null {
  if (!url?.startsWith(PREFIX)) return null;
  const id = z.uuid().safeParse(url.slice(PREFIX.length));
  return id.success ? id.data : null;
}

/** Form field for an uploaded image file. */
export const imageFile = z
  .instanceof(File, { message: "Choose a photo" })
  .refine((f) => f.size > 0, "Choose a photo")
  .refine((f) => f.size <= MAX_UPLOAD_BYTES, `Photos must be under ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`);

/**
 * Decodes, auto-rotates and re-encodes an upload as WebP, capped at 2000px. Re-encoding
 * rejects anything that isn't really an image and strips metadata such as GPS location.
 */
async function processImage(file: File) {
  try {
    const { data, info } = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { bytes: data, width: info.width, height: info.height, contentType: "image/webp" };
  } catch {
    throw new Error("That file couldn't be read as a photo. Try a JPEG or PNG.");
  }
}

/** Stores an image and returns its public URL. */
export async function storeImage(ex: Executor, file: File): Promise<string> {
  const image = await processImage(file);
  const [row] = await ex.insert(media).values(image).returning({ id: media.id });
  return mediaUrl(row.id);
}

/** Deletes a stored image by URL; URLs that aren't ours (or are empty) are ignored. */
export async function deleteImage(ex: Executor, url: string | null) {
  const id = mediaIdFromUrl(url);
  if (id) await ex.delete(media).where(eq(media.id, id));
}

export async function getImage(id: string) {
  const [row] = await db
    .select({ bytes: media.bytes, contentType: media.contentType })
    .from(media)
    .where(eq(media.id, id))
    .limit(1);
  return row;
}
