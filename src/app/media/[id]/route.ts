import { z } from "zod";
import { getImage } from "@/server/media";

/** Serves an uploaded image. Media rows never change, so responses are cached forever. */
export async function GET(_request: Request, { params }: RouteContext<"/media/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  const image = id.success ? await getImage(id.data) : undefined;
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
