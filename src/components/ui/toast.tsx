"use client";

import { useSyncExternalStore } from "react";

export interface Toast {
  message: string;
  action?: { label: string; onClick: () => void };
}

// One message at a time, held outside React so any code can raise it. It stays until dismissed or replaced:
// these are problems the visitor needs to read, so they don't vanish on a timer.
let current: Toast | null = null;
const listeners = new Set<() => void>();

function set(next: Toast | null) {
  current = next;
  listeners.forEach((notify) => notify());
}

export const toastError = (message: string, action?: Toast["action"]) => set({ message, action });
export const dismissToast = () => set(null);

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};

/** Shows the current toast. Rendered once, in the root layout. */
export function Toaster() {
  const toast = useSyncExternalStore(subscribe, () => current, () => null);
  return (
    <div role="alert" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+1rem)] z-100 flex justify-center px-4">
      {toast && (
        <div className="pointer-events-auto flex w-full max-w-md animate-fade-in items-center gap-2 rounded-card bg-ink py-2 pr-2 pl-4 text-sm text-paper shadow-lg">
          <p className="flex-1 py-1.5 leading-relaxed">{toast.message}</p>
          {toast.action && (
            <button type="button" onClick={toast.action.onClick} className="min-h-11 shrink-0 px-2 font-semibold underline underline-offset-4">
              {toast.action.label}
            </button>
          )}
          <button type="button" onClick={dismissToast} aria-label="Dismiss" className="size-11 shrink-0 text-lg text-paper/70 hover:text-paper">
            ×
          </button>
        </div>
      )}
    </div>
  );
}
