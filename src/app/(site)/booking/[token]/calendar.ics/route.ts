import { calendarIcs } from "@/server/bookings/present";
import { getBookingByToken } from "@/server/bookings/queries";
import { getBusiness } from "@/server/settings";

/**
 * The appointment as an .ics file, for Apple Calendar and other calendar apps. Served inline so
 * iPhones and Macs open it straight in Calendar ("Add to Calendar") rather than as a download.
 */
export async function GET(_request: Request, { params }: RouteContext<"/booking/[token]/calendar.ics">) {
  const booking = await getBookingByToken((await params).token);
  if (!booking || booking.status !== "confirmed") return new Response("Not found", { status: 404 });
  const { settings } = await getBusiness();

  return new Response(calendarIcs(booking, settings), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `inline; filename="favourica-${booking.reference}.ics"`,
      "cache-control": "private, no-store",
    },
  });
}
