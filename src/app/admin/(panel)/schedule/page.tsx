import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input } from "@/components/ui/form";
import { EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { formatDateShort } from "@/domain/time";
import { getBusiness } from "@/server/settings";
import { listUpcomingTimeOff } from "@/server/settings/admin";
import { createTimeOff, deleteTimeOff, saveHours } from "./actions";

export const metadata = { title: "Hours" };

const DAYS = [
  [1, "Monday"],
  [2, "Tuesday"],
  [3, "Wednesday"],
  [4, "Thursday"],
  [5, "Friday"],
  [6, "Saturday"],
  [0, "Sunday"],
] as const;

const clock = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

export default async function SchedulePage() {
  const [{ hours }, timeOff] = await Promise.all([getBusiness(), listUpcomingTimeOff()]);

  return (
    <>
      <PageHeader title="Hours" description="When clients can book, and the days you're away." />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel title="Working hours" description="Untick a day to close it every week.">
          <AdminForm action={saveHours} submitLabel="Save hours">
            <div className="divide-y divide-line">
              {DAYS.map(([weekday, name]) => {
                const h = hours.find((x) => x.weekday === weekday);
                return (
                  <div key={weekday} className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[9rem_1fr_auto_1fr]">
                    <label className="col-span-3 flex items-center gap-2 font-medium sm:col-span-1">
                      <input type="checkbox" name={`d${weekday}.open`} defaultChecked={Boolean(h)} className="size-4 accent-coral" /> {name}
                    </label>
                    <Input aria-label={`${name} opens`} type="time" name={`d${weekday}.from`} defaultValue={clock(h?.openMinute ?? 9 * 60)} />
                    <span className="text-muted">to</span>
                    <Input aria-label={`${name} closes`} type="time" name={`d${weekday}.to`} defaultValue={clock(h?.closeMinute ?? 19 * 60)} />
                  </div>
                );
              })}
            </div>
          </AdminForm>
        </Panel>

        <div className="space-y-6">
          <Panel title="Block days off" description="Holidays, training, anything. No one can book these days.">
            <AdminForm action={createTimeOff} submitLabel="Block days">
              <div className="grid grid-cols-2 gap-3">
                <Field label="From">
                  <Input type="date" name="from" required />
                </Field>
                <Field label="To">
                  <Input type="date" name="to" required />
                </Field>
              </div>
              <Field label="Reason (private)">
                <Input name="reason" />
              </Field>
            </AdminForm>
          </Panel>
          <Panel title="Coming up" flush>
            {timeOff.length === 0 ? (
              <EmptyState>No days off booked.</EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {timeOff.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="text-sm">
                      <span className="font-semibold">
                        {formatDateShort(t.startsAt)} – {formatDateShort(new Date(t.endsAt.getTime() - 1))}
                      </span>
                      {t.reason && <span className="block text-muted">{t.reason}</span>}
                    </span>
                    <AdminForm action={deleteTimeOff} submitLabel="Remove" variant="secondary">
                      <input type="hidden" name="id" value={t.id} />
                    </AdminForm>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
