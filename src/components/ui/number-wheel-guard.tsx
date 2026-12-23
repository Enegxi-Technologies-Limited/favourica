"use client";

import { useEffect } from "react";

/**
 * Browsers change a focused number field when the mouse wheel turns over it, so scrolling past a
 * price or duration silently edits it. Blurring the field first lets the wheel scroll the page instead.
 */
export function NumberWheelGuard() {
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      const field = event.target;
      if (field instanceof HTMLInputElement && field.type === "number" && field === document.activeElement) field.blur();
    };
    document.addEventListener("wheel", onWheel, { passive: true });
    return () => document.removeEventListener("wheel", onWheel);
  }, []);
  return null;
}
