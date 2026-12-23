import { io } from "next/cache";
import Link from "next/link";
import { AdminForm } from "@/components/admin/admin-form";
import { BookingList } from "@/components/admin/booking-list";
import { BarList, ColumnChart, SplitBar } from "@/components/admin/charts";
import { EmptyState, PageHeader, Panel, Stat } from "@/components/admin/ui";
import { percentChange, WEEKS_AHEAD, WEEKS_BACK } from "@/domain/analytics";
import { formatPhone } from "@/domain/contact";
import { formatPence } from "@/domain/money";
import { addDays, formatUk, toDateKey, ukInstant } from "@/domain/time";
import { getAnalytics } from "@/server/bookings/analytics";
import { balanceDue } from "@/server/bookings/present";
import { listBookings } from "@/server/bookings/queries";
import { listOpenEnquiries } from "@/server/enquiries";
import { closeEnquiry } from "./actions";

const ENQUIRY_TYPE = { custom_style: "Custom style", outside_area: "Outside the area" } as const;

const noon = (key: string) => ukInstant(key, 12 * 60);
const monthName = (month: string) => formatUk(noon(`${month}-01`), "MMMM");
/** Axis ticks in whole pounds, shortened past £1,000. */
const WINDOW = `Last ${WEEKS_BACK} weeks and next ${WEEKS_AHEAD + 1}`;
const compactPounds = (pence: number) => (pence >= 100_000 ? `£${pence / 100_000}k` : formatPence(pence));

export default async function DashboardPage() {
  await io(); // "today" is request-time data
  const now = new Date();
  const startOfToday = ukInstant(toDateKey(now), 0);
  const [today, upcoming, quotes, enquiries, stats] = await Promise.all([
    listBookings({ statuses: ["confirmed", "completed"], from: startOfToday, to: addDays(startOfToday, 1) }),
    listBookings({ statuses: ["confirmed"], from: addDays(startOfToday, 1), to: addDays(startOfToday, 8) }),
    listBookings({ statuses: ["awaiting_quote"] }),
    listOpenEnquiries(),
    getAnalytics(now),
  ]);
  const toCollect = today.filter((b) => b.status === "confirmed").reduce((sum, b) => sum + balanceDue(b), 0);
  const { thisMonth, lastMonth } = stats;
  const versus = lastMonth.count ? `vs ${monthName(lastMonth.month)}` : `None in ${monthName(lastMonth.month)}`;
  const hasHistory = stats.weeks.some((w) => w.count > 0);

  return (
    <>
      <PageHeader title="Dashboard" description={formatUk(now, "EEEE d MMMM yyyy")} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Appointments today" value={today.length} hint={toCollect ? `${formatPence(toCollect)} to collect` : "Nothing to collect"} />
        <Stat
          label={`Booked in ${monthName(thisMonth.month)}`}
          value={formatPence(thisMonth.valuePence)}
          change={percentChange(thisMonth.valuePence, lastMonth.valuePence)}
          hint={versus}
        />
        <Stat
          label="Appointments this month"
          value={thisMonth.count}
          change={percentChange(thisMonth.count, lastMonth.count)}
          hint={versus}
        />
        <Stat label="Needs a reply" value={quotes.length + enquiries.length} hint="Prices and requests" href="#attention" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Booked value" description={`Per week. ${WINDOW}.`} className="lg:col-span-2">
          {hasHistory ? (
            <ColumnChart
              label={`Booked value per week. ${WINDOW}.`}
              data={stats.weeks.map((w) => ({
                label: formatUk(noon(w.start), "d MMM"),
                detail: `Week of ${formatUk(noon(w.start), "d MMMM")} · ${w.count} ${w.count === 1 ? "appointment" : "appointments"}`,
                value: w.valuePence,
                muted: w.ahead,
              }))}
              format={formatPence}
              tickFormat={compactPounds}
              labelEvery={2}
              legend={{ normal: "Up to this week", muted: "Booked ahead" }}
            />
          ) : (
            <EmptyState>Your weekly takings will show here once bookings come in.</EmptyState>
          )}
        </Panel>
        <Panel title="Popular styles" description={WINDOW}>
          {stats.topStyles.length ? (
            <BarList data={stats.topStyles.map((s) => ({ label: s.name, value: s.count }))} />
          ) : (
            <EmptyState>No bookings yet.</EmptyState>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Today" description={formatUk(now, "EEEE d MMMM")} flush>
            <BookingList bookings={today} empty="Nothing booked today." showDate={false} />
          </Panel>
          <Panel
            title="Coming up"
            description="The next 7 days"
            flush
            action={
              <Link href="/admin/bookings" className="text-sm font-medium text-coral-dark hover:underline">
                All bookings
              </Link>
            }
          >
            <BookingList bookings={upcoming} empty="Nothing booked yet." />
          </Panel>
        </div>

        <div id="attention" className="scroll-mt-20 space-y-6">
          <Panel title="Waiting for your price" description="Custom styles to quote before the client pays." flush>
            <BookingList bookings={quotes} empty="Nothing to price." />
          </Panel>
          <Panel title="Requests" description="Messages from the booking page." flush>
            {enquiries.length === 0 ? (
              <EmptyState>No open requests.</EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {enquiries.map((e) => (
                  <li key={e.id} className="space-y-2 px-5 py-4 text-sm">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      {ENQUIRY_TYPE[e.type]}
                      {e.postcode && ` · ${e.postcode}`}
                    </p>
                    <p className="font-semibold">{e.name}</p>
                    <p className="text-muted">
                      <a href={`tel:${e.phone}`} className="hover:text-ink">
                        {formatPhone(e.phone)}
                      </a>{" "}
                      ·{" "}
                      <a href={`mailto:${e.email}`} className="hover:text-ink">
                        {e.email}
                      </a>
                    </p>
                    <p className="whitespace-pre-line">{e.message}</p>
                    <AdminForm action={closeEnquiry} submitLabel="Mark handled" variant="secondary">
                      <input type="hidden" name="id" value={e.id} />
                    </AdminForm>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Busiest days" description={`Appointments by weekday. ${WINDOW}.`}>
          <ColumnChart
            label="Appointments by weekday"
            data={stats.weekdays.map((d) => ({ label: d.day, value: d.count }))}
            format={String}
            height="h-36"
            integer
          />
        </Panel>
        <Panel title="Studio or home" description={WINDOW}>
          <SplitBar
            parts={[
              { label: "At the studio", value: stats.locations.studio },
              { label: "Home visits", value: stats.locations.home },
            ]}
          />
        </Panel>
        <Panel title="No-shows" description="Share of finished appointments the client missed">
          <p className="text-3xl font-semibold">{stats.noShowRate === null ? "None yet" : `${Math.round(stats.noShowRate * 100)}%`}</p>
          <p className="mt-2 text-sm text-muted">Deposits are kept on no-shows.</p>
        </Panel>
      </div>
    </>
  );
}
