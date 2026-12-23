"use client";

import { useState, type ComponentProps } from "react";
import { formatDuration } from "@/domain/time";
import { Input } from "../ui/form";

type NumberProps = Omit<ComponentProps<"input">, "type">;

/** Pounds, with a £ inside the field. */
export function PoundsInput({ className = "", ...props }: NumberProps) {
  return (
    <span className="relative block">
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">£</span>
      <Input type="number" inputMode="decimal" step="0.01" min="0" className={`pl-7 tabular-nums ${className}`} {...props} />
    </span>
  );
}

/** Minutes, with the length read back in hours as it's typed ("270" → "4 hr 30 min"). */
export function MinutesInput({ className = "", defaultValue, ...props }: NumberProps & { defaultValue?: number }) {
  const [minutes, setMinutes] = useState(defaultValue ?? 0);
  return (
    <span className="relative block">
      <Input
        type="number"
        inputMode="numeric"
        min="0"
        defaultValue={defaultValue}
        onChange={(e) => setMinutes(e.target.valueAsNumber || 0)}
        className={`pr-24 tabular-nums ${className}`}
        {...props}
      />
      {minutes >= 60 && (
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs text-muted">
          {formatDuration(minutes)}
        </span>
      )}
    </span>
  );
}

/** A whole count, such as hair packs. */
export const CountInput = ({ className = "", ...props }: NumberProps) => (
  <Input type="number" inputMode="numeric" min="0" step="1" className={`tabular-nums ${className}`} {...props} />
);
