"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { DayAvailability } from "@/domain/availability";
import { formatTime, formatUk, ukInstant, type DateKey } from "@/domain/time";
import { Card, Notice } from "../ui/primitives";
import { MonthCalendar } from "./month-calendar";

// Start times are grouped by part of the day, so a long list is easy to scan.
const DAY_PARTS = [
  { label: "Morning", before: 12 },
  { label: "Afternoon", before: 17 },
  { label: "Evening", before: 24 },
] as const;

const partOf = (slot: string) => {
  const hour = Number(formatUk(new Date(slot), "H"));
  return DAY_PARTS.find((part) => hour < part.before)!.label;
};

/** Month calendar beside the start times for the chosen day (stacked on phones). */
export function SlotPicker({ days, value, onChange }: { days: DayAvailability[]; value: string | null; onChange: (startAt: string) => void }) {
  const firstOpen = days.find((d) => d.slots.length)?.date ?? null;
  const [activeDay, setActiveDay] = useState<DateKey | null>(value ? (days.find((d) => d.slots.includes(value))?.date ?? firstOpen) : firstOpen);
  const day = days.find((d) => d.date === activeDay);
  const timesRef = useRef<HTMLDivElement>(null);

  if (!firstOpen) {
    return (
      <Notice>
        No times fit this appointment in the next few weeks.{" "}
        <Link href="/contact" className="font-semibold underline underline-offset-4">
          Message us
        </Link>{" "}
        and we&apos;ll try to fit you in.
      </Notice>
    );
  }

  const chooseDay = (date: DateKey) => {
    setActiveDay(date);
    // On phones the times sit under the calendar: bring them into view.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() =>
      timesRef.current?.scrollIntoView({
        block: "nearest",
        behavior: reduceMotion ? "auto" : "smooth",
      }),
    );
  };

  return (
    // Sized by the space it's given, so it also fits the narrow admin reschedule panel.
    <div className="@container">
      <div className="grid gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)] @2xl:items-start @2xl:gap-8">
        <Card className="p-4 sm:p-5">
          <MonthCalendar days={days} selected={activeDay} onSelect={chooseDay} />
        </Card>

        {day && (
          <div ref={timesRef} className="scroll-mt-24 scroll-mb-36 space-y-5">
            <div>
              <p className="font-display text-2xl">{formatUk(ukInstant(day.date, 12 * 60), "EEEE d MMMM")}</p>
              <p className="mt-1 text-sm text-muted">Pick a start time.</p>
            </div>
            {DAY_PARTS.map(({ label }) => {
              const slots = day.slots.filter((slot) => partOf(slot) === label);
              if (slots.length === 0) return null;
              return (
                <fieldset key={label}>
                  <legend className="mb-2 text-eyebrow text-muted">{label}</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {slots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        aria-pressed={value === slot}
                        onClick={() => onChange(slot)}
                        className={`h-11 rounded-control border text-sm font-semibold tabular-nums transition ${value === slot ? "border-coral-dark bg-coral-dark text-white" : "border-line bg-white hover:border-ink/40"}`}
                      >
                        {formatTime(new Date(slot))}
                      </button>
                    ))}
                  </div>
                </fieldset>
              );
            })}
            {value && (
              <Notice tone="success">
                You&apos;re booking <strong>{formatUk(new Date(value), "EEEE d MMMM")}</strong> at <strong>{formatTime(new Date(value))}</strong>.
              </Notice>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
