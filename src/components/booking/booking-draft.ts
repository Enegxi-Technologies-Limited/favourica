import type { Category } from "@/domain/catalogue";
import type { FlowState } from "./use-booking-flow";

// A booking in progress survives a reload (or a trip back from another page) in the same tab.
// It lives in sessionStorage, not localStorage: it holds contact details, so it must not linger on a
// shared or borrowed device once the tab is closed. Old drafts are dropped, and anything the catalogue
// no longer offers, or a time that has passed, is cleared on the way back in.

const KEY = "favourica:booking-draft";
const VERSION = 1;
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

interface Stored {
  v: number;
  savedAt: number;
  state: FlowState;
}

function storage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null; // storage blocked (privacy mode, embedded frame): the flow simply starts fresh
  }
}

export function saveDraft(state: FlowState) {
  // Only worth keeping once a style is chosen; consent is always asked for again.
  if (!state.serviceId) return clearDraft();
  const stored: Stored = { v: VERSION, savedAt: Date.now(), state: { ...state, policyAgreed: false } };
  try {
    storage()?.setItem(KEY, JSON.stringify(stored));
  } catch {
    // quota or serialisation trouble: losing the draft is harmless
  }
}

export function clearDraft() {
  try {
    storage()?.removeItem(KEY);
  } catch {}
}

/** The saved draft, checked against today's catalogue, or null when there's nothing usable to resume. */
export function loadDraft(catalogue: Category[], now = Date.now()): FlowState | null {
  let stored: Stored;
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return null;
    stored = JSON.parse(raw);
  } catch {
    return null;
  }
  if (stored?.v !== VERSION || typeof stored.savedAt !== "number" || now - stored.savedAt > MAX_AGE_MS || !stored.state) {
    clearDraft();
    return null;
  }

  const { state } = stored;
  const category = catalogue.find((c) => c.id === state.categoryId);
  const service = category?.services.find((s) => s.id === state.serviceId);
  if (!service) {
    clearDraft();
    return null;
  }

  const optionIds = new Set(service.options.map((o) => o.id));
  const startAt = state.startAt && Date.parse(state.startAt) > now ? state.startAt : null;
  return {
    ...state,
    optionIds: Array.isArray(state.optionIds) ? state.optionIds.filter((id) => optionIds.has(id)) : [],
    startAt,
    timeTaken: false,
    payInFull: state.payInFull === true,
    policyAgreed: false,
  };
}
