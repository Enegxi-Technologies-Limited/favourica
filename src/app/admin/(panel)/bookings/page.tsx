import { io } from "next/cache";
import { BookingList } from "@/components/admin/booking-list";
import { FilterTabs, PageHeader, Panel, SearchBox } from "@/components/admin/ui";
import { BOOKING_STATUSES, STATUS_LABELS, type BookingStatus } from "@/domain/booking";
import { formatPence } from "@/domain/money";
import { toDateKey, ukInstant } from "@/domain/time";
import { balanceDue } from "@/server/bookings/present";
import { countByStatus, listBookings, type BookingFilter } from "@/server/bookings/queries";

export const metadata = { title: "Bookings" };

const VIEWS = { upcoming: "Upcoming", past: "Past" } as const;
type View = keyof typeof VIEWS;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function BookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  const params = await searchParams;
  await io(); // compares against the current time
  const now = new Date();
  const view: View = params.view === "past" ? "past" : "upcoming";
  const status = BOOKING_STATUSES.find((s) => s === params.status);
  const search = first(params.q)?.trim() || undefined;

  const hrefFor = (next: { view?: View; status?: BookingStatus | null }) => {
    const query = new URLSearchParams({ view: next.view ?? view });
    const s = next.status === undefined ? status : next.status;
    if (s) query.set("status", s);
    if (search) query.set("q", search);
    return `/admin/bookings?${query}`;
  };

  const startOfToday = ukInstant(toDateKey(now), 0);
  const filter: BookingFilter = { search, ...(view === "upcoming" ? { from: startOfToday } : { to: startOfToday }) };
  const [bookings, counts] = await Promise.all([listBookings({ ...filter, statuses: status ? [status] : undefined }), countByStatus(filter)]);

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const toCollect = bookings.filter((b) => b.status === "confirmed").reduce((sum, b) => sum + balanceDue(b), 0);
  const summary = [
    `${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"}`,
    view === "upcoming" && toCollect > 0 && `${formatPence(toCollect)} still to collect`,
  ].filter(Boolean);

  // Only the statuses that have bookings here, so the tabs stay short.
  const statusTabs = BOOKING_STATUSES.filter((s) => counts[s] || s === status).map((s) => ({
    href: hrefFor({ status: s }),
    label: STATUS_LABELS[s],
    count: counts[s] ?? 0,
    active: status === s,
  }));

  return (
    <>
      <PageHeader
        title="Bookings"
        description={summary.join(" · ")}
        actions={
          <FilterTabs
            label="When"
            variant="segmented"
            items={(Object.keys(VIEWS) as View[]).map((v) => ({ href: hrefFor({ view: v, status: null }), label: VIEWS[v], active: view === v }))}
          />
        }
      />
      <Panel
        flush
        title={<FilterTabs label="Status" items={[{ href: hrefFor({ status: null }), label: "All", count: total, active: !status }, ...statusTabs]} />}
        action={<SearchBox value={search} placeholder="Search name, phone or ref" keep={{ view, status }} />}
      >
        <BookingList
          bookings={bookings}
          grouped
          now={now}
          empty={search ? `Nothing matches “${search}”.` : view === "upcoming" ? "Nothing booked yet." : "No past bookings."}
        />
      </Panel>
    </>
  );
}
