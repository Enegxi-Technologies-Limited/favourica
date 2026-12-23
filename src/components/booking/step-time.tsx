"use client";

import { useEffect, useState } from "react";
import { fetchSlots } from "@/app/(site)/actions";
import type { DayAvailability } from "@/domain/availability";
import { formatDuration } from "@/domain/time";
import { attempt } from "../attempt";
import { LoadingState } from "../ui/braid-loader";
import { Button } from "../ui/button";
import { Notice } from "../ui/primitives";
import { StepHeading } from "./choice";
import { SlotPicker } from "./slot-picker";
import type { BookingFlow } from "./use-booking-flow";

type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; days: DayAvailability[] };

export function StepTime({ flow }: { flow: BookingFlow }) {
  const { serviceId, optionIds, location, startAt } = flow.state;
  const optionKey = optionIds.join(",");
  const postcode = location.type === "home" ? location.postcode : null;
  const requestKey = `${serviceId}|${optionKey}|${postcode}`;
  const [loaded, setLoaded] = useState<{ key: string; load: Load } | null>(null);
  const load: Load = loaded?.key === requestKey ? loaded.load : { status: "loading" };
  const { dispatch } = flow;
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!serviceId) return;
    let cancelled = false;
    attempt(() => fetchSlots({
      selection: {
        serviceId,
        optionIds: optionKey ? optionKey.split(",") : [],
      },
      location: postcode ? { type: "home", postcode } : { type: "studio" },
    })).then((result) => {
      if (cancelled) return;
      if (!result) return setLoaded({ key: requestKey, load: { status: "error", message: "We couldn't load the free times." } });
      // A time carried over from earlier (a resumed booking) may have been taken since.
      if (result.ok) dispatch({ type: "slots", free: result.value.flatMap((d) => d.slots) });
      setLoaded({
        key: requestKey,
        load: result.ok ? { status: "ready", days: result.value } : { status: "error", message: result.message },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey, serviceId, optionKey, postcode, dispatch, tries]);

  return (
    <section>
      <StepHeading
        title="When suits you?"
        intro={
          flow.style &&
          `Your appointment takes about ${formatDuration(flow.style.durationMin)}${location.type === "home" ? ", plus travel" : ""}, so we only show times with room for all of it.`
        }
      />
      {flow.state.timeTaken && <Notice>The time you picked earlier has just been taken. Please choose another.</Notice>}
      {load.status === "loading" && <SlotsSkeleton />}
      {load.status === "error" && (
        <div className="space-y-4">
          <Notice tone="error">{load.message}</Notice>
          <Button
            variant="secondary"
            onClick={() => {
              setLoaded(null);
              setTries((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {load.status === "ready" && <SlotPicker days={load.days} value={startAt} onChange={(slot) => flow.dispatch({ type: "time", startAt: slot })} />}
    </section>
  );
}

/** The calendar's shape, faded, with the braid loader over it while availability loads (no jump when it arrives). */
function SlotsSkeleton() {
  return (
    <div className="@container relative">
      <div aria-hidden className="grid gap-6 opacity-60 @2xl:grid-cols-[20rem_minmax(0,1fr)] @2xl:gap-8">
        <div className="aspect-[20/21] rounded-card bg-sand" />
        <div className="space-y-4">
          <div className="h-7 w-48 rounded bg-sand" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-11 rounded-control bg-sand" />
            ))}
          </div>
        </div>
      </div>
      <LoadingState title="Finding free times" detail="Only times with room for your whole appointment." className="absolute inset-0 py-0" />
    </div>
  );
}
