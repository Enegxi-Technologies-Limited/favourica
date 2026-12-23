-- No two slot-holding bookings may overlap in time (including travel and buffer).
-- Keep the status list in sync with SLOT_HOLDING_STATUSES in src/domain/booking.ts.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (tstzrange("blocked_from", "blocked_to", '[)') WITH &&)
  WHERE ("status" IN ('awaiting_quote', 'pending_payment', 'confirmed'));
