"use client";

import { useState } from "react";
import type { DayAvailability } from "@/domain/availability";
import { formatUk, monthGrid, parseDateKey, ukInstant, type DateKey } from "@/domain/time";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const noonOf = (key: DateKey) => ukInstant(key, 12 * 60);
const monthOf = (key: DateKey) => key.slice(0, 7);

function statusOf(day: DayAvailability | undefined) {
  if (!day) return "not available";
  if (day.slots.length) return `${day.slots.length} ${day.slots.length === 1 ? "time" : "times"} free`;
  return day.open ? "fully booked" : "closed";
}

/** One month at a time, Monday first. Only days with a free time can be picked. */
export function MonthCalendar({
  days,
  selected,
  onSelect,
}: {
  days: DayAvailability[];
  selected: DateKey | null;
  onSelect: (date: DateKey) => void;
}) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const months = [...new Set(days.map((d) => monthOf(d.date)))];
  const [shown, setShown] = useState(() => Math.max(0, months.indexOf(monthOf(selected ?? days[0].date))));
  const month = months[Math.min(shown, months.length - 1)];
  const { year, month: monthNumber } = parseDateKey(`${month}-01`);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-2xl" aria-live="polite">
          {formatUk(noonOf(`${month}-01`), "MMMM yyyy")}
        </h3>
        <div className="flex gap-1">
          <MonthArrow direction="previous" disabled={shown === 0} onClick={() => setShown(shown - 1)} />
          <MonthArrow direction="next" disabled={shown >= months.length - 1} onClick={() => setShown(shown + 1)} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 text-center">
        {WEEKDAYS.map((name) => (
          <span key={name} aria-hidden className="pb-2 text-[11px] font-semibold tracking-wider text-muted uppercase">
            {name}
          </span>
        ))}
        {monthGrid(year, monthNumber).map((key, i) => {
          if (!key) return <span key={`blank-${i}`} />;
          const day = byDate.get(key);
          const bookable = Boolean(day?.slots.length);
          const isSelected = key === selected;
          return (
            <button
              key={key}
              type="button"
              disabled={!bookable}
              aria-pressed={isSelected}
              aria-label={`${formatUk(noonOf(key), "EEEE d MMMM")}, ${statusOf(day)}`}
              onClick={() => onSelect(key)}
              className="group flex aspect-square items-center justify-center p-0.5"
            >
              <span
                className={`relative flex size-full max-h-11 max-w-11 items-center justify-center rounded-full text-sm tabular-nums transition ${
                  isSelected
                    ? "bg-coral-dark font-semibold text-white"
                    : bookable
                      ? "font-semibold text-ink group-hover:bg-sand"
                      : "text-muted/45"
                }`}
              >
                {parseDateKey(key).day}
                {bookable && !isSelected && <span aria-hidden className="absolute bottom-1.5 size-1 rounded-full bg-coral-dark" />}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 flex items-center gap-2 text-xs text-muted">
        <span aria-hidden className="size-1.5 rounded-full bg-coral-dark" />
        Days with free times
      </p>
    </div>
  );
}

function MonthArrow({ direction, disabled, onClick }: { direction: "previous" | "next"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`${direction === "previous" ? "Previous" : "Next"} month`}
      disabled={disabled}
      onClick={onClick}
      className="flex size-10 items-center justify-center rounded-full transition hover:bg-sand disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <svg aria-hidden viewBox="0 0 16 16" className={`size-4 ${direction === "previous" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 3 5 5-5 5" />
      </svg>
    </button>
  );
}
