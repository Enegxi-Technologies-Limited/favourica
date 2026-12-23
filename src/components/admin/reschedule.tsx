"use client";

import { useState } from "react";
import { ownerRescheduleSlots, rescheduleAction } from "@/app/admin/(panel)/bookings/[id]/actions";
import type { DayAvailability } from "@/domain/availability";
import { SlotPicker } from "../booking/slot-picker";
import { attempt } from "../attempt";
import { Button } from "../ui/button";
import { AdminForm } from "./admin-form";

export function AdminReschedule({ bookingId }: { bookingId: string }) {
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [slot, setSlot] = useState<string | null>(null);

  if (!days) {
    return (
      <Button variant="secondary" size="sm" onClick={async () => setDays((await attempt(() => ownerRescheduleSlots(bookingId))) ?? null)}>
        Move to another time
      </Button>
    );
  }

  return (
    <AdminForm action={rescheduleAction} submitLabel="Move booking">
      <input type="hidden" name="id" value={bookingId} />
      <input type="hidden" name="startAt" value={slot ?? ""} />
      <SlotPicker days={days} value={slot} onChange={setSlot} />
    </AdminForm>
  );
}
