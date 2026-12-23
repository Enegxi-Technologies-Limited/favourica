"use client";

import { useEffect, useLayoutEffect, useMemo, useReducer, useRef } from "react";
import type { HomeServiceQuote } from "@/app/(site)/actions";
import type { Category, Service } from "@/domain/catalogue";
import { bookingTotals, canPayInFull, dueNowPence, quoteStyle, type DepositPolicy } from "@/domain/pricing";
import { emptyPhone, phoneFromE164, phoneToE164, type PhoneValue } from "../ui/phone-input";
import { loadDraft, saveDraft } from "./booking-draft";

export type StepId = "category" | "style" | "hair" | "location" | "time" | "details" | "review";

export const STEP_LABELS: Record<StepId, string> = {
  category: "Style",
  style: "Build",
  hair: "Hair",
  location: "Where",
  time: "When",
  details: "You",
  review: "Pay",
};

export interface ClientDetails {
  name: string;
  email: string;
  phone: PhoneValue;
  instagram: string;
  notes: string;
  smsOptIn: boolean;
}

const EMAIL = /^\S+@\S+\.\S+$/;

/** What's wrong with each contact field, if anything. Shared by the inline messages and the Continue check. */
export function detailErrors(d: ClientDetails): Partial<Record<"name" | "email" | "phone", string>> {
  return {
    ...(d.name.trim().length < 2 && { name: "Add your name" }),
    ...(!EMAIL.test(d.email.trim()) && { email: "Add an email address like name@example.com" }),
    ...(!phoneToE164(d.phone) && { phone: d.phone.number.trim() ? "Check the number and the country code" : "Add your mobile number" }),
  };
}

export type LocationState = { type: "studio" } | { type: "home"; postcode: string; address: string; quote: HomeServiceQuote | null };

export interface FlowState {
  step: StepId;
  categoryId: string | null;
  serviceId: string | null;
  optionIds: string[];
  hairChecks: { shorter: boolean; noHairIncluded: boolean };
  location: LocationState;
  startAt: string | null;
  /** The time they had chosen was taken by someone else before they booked it. */
  timeTaken: boolean;
  details: ClientDetails;
  /** Pay the whole price now instead of only the deposit. */
  payInFull: boolean;
  policyAgreed: boolean;
}

type Action =
  | { type: "restore"; state: FlowState }
  | { type: "go"; step: StepId }
  | { type: "category"; categoryId: string; serviceId: string | null }
  | { type: "service"; serviceId: string }
  | { type: "options"; optionIds: string[] }
  | { type: "hair"; hairChecks: FlowState["hairChecks"] }
  | { type: "location"; location: LocationState }
  | { type: "address"; address: string }
  | { type: "time"; startAt: string }
  | { type: "slots"; free: string[] }
  | { type: "details"; details: Partial<ClientDetails> }
  | { type: "policy"; agreed: boolean }
  | { type: "payment"; payInFull: boolean };

/** Changing what is booked or where invalidates the chosen time (duration and travel may differ). */
function reducer(state: FlowState, action: Action): FlowState {
  switch (action.type) {
    case "restore":
      return action.state;
    case "go":
      return { ...state, step: action.step };
    case "category":
      return { ...state, categoryId: action.categoryId, serviceId: action.serviceId, optionIds: [], startAt: null, step: "style" };
    case "service":
      return { ...state, serviceId: action.serviceId, optionIds: [], startAt: null };
    case "options":
      return { ...state, optionIds: action.optionIds, startAt: null, location: state.location.type === "home" ? { ...state.location, quote: null } : state.location };
    case "hair":
      return { ...state, hairChecks: action.hairChecks };
    case "location":
      return { ...state, location: action.location, startAt: null };
    case "address":
      return state.location.type === "home" ? { ...state, location: { ...state.location, address: action.address } } : state;
    case "time":
      return { ...state, startAt: action.startAt, timeTaken: false };
    case "slots":
      return state.startAt && !action.free.includes(state.startAt) ? { ...state, startAt: null, timeTaken: true } : state;
    case "details":
      return { ...state, details: { ...state.details, ...action.details } };
    case "policy":
      return { ...state, policyAgreed: action.agreed };
    case "payment":
      return { ...state, payInFull: action.payInFull };
  }
}

/** Where the flow starts: a style picked from the price list, a postcode checked on the home service page, or neither. */
export interface FlowStart {
  serviceSlug?: string;
  postcode?: string;
  /** A signed-in client's details from last time, so they don't type them again. */
  client?: KnownClient;
}

export interface KnownClient {
  name: string;
  email: string;
  phone: string | null;
  instagram: string | null;
  smsOptIn: boolean;
}

function initialState(catalogue: Category[], { serviceSlug, postcode, client }: FlowStart): FlowState {
  const service = serviceSlug ? catalogue.flatMap((c) => c.services).find((s) => s.slug === serviceSlug) : undefined;
  return {
    step: service ? "style" : "category",
    categoryId: service?.categoryId ?? null,
    serviceId: service?.id ?? null,
    optionIds: [],
    hairChecks: { shorter: false, noHairIncluded: false },
    // The fee is re-checked on the location step, since it can depend on the style.
    location: postcode ? { type: "home", postcode, address: "", quote: null } : { type: "studio" },
    startAt: null,
    timeTaken: false,
    details: {
      name: client?.name ?? "",
      email: client?.email ?? "",
      phone: client?.phone ? phoneFromE164(client.phone) : emptyPhone,
      instagram: client?.instagram ?? "",
      notes: "",
      smsOptIn: client?.smsOptIn ?? true,
    },
    payInFull: false,
    policyAgreed: false,
  };
}

export function useBookingFlow(catalogue: Category[], depositPolicy: DepositPolicy, start: FlowStart) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState(catalogue, start));

  // Pick up a booking left half-way in this tab (a reload, or a look at another page), before first
  // paint so the visitor never sees step one flash. A link to a different style, or a postcode just
  // checked on the home service page, is a fresh start and wins over the draft.
  const restored = useRef(false);
  useLayoutEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const draft = loadDraft(catalogue);
    if (!draft || start.postcode) return;
    const linked = start.serviceSlug ? catalogue.flatMap((c) => c.services).find((s) => s.slug === start.serviceSlug) : undefined;
    if (linked && linked.id !== draft.serviceId) return;
    dispatch({ type: "restore", state: draft });
  }, [catalogue, start.postcode, start.serviceSlug]);

  // Keep the draft up to date as they go. A fresh start is saved straight away too, so an older
  // draft for a different style can't resurface later; a restore re-saves on the next render.
  useEffect(() => saveDraft(state), [state]);

  const derived = useMemo(() => {
    const category = catalogue.find((c) => c.id === state.categoryId) ?? null;
    const service: Service | null = category?.services.find((s) => s.id === state.serviceId) ?? null;
    const quote = service ? quoteStyle(service, { serviceId: service.id, optionIds: state.optionIds }) : null;
    const style = quote?.ok ? quote.value : null;
    const travelPence = state.location.type === "home" ? (state.location.quote?.feePence ?? 0) : 0;
    const totals = style ? bookingTotals(style.pricePence, travelPence, depositPolicy) : null;
    const isCustom = service?.pricingType === "custom";
    // Paying in full is offered once the price is final and more than the deposit; quotes pay later.
    const payInFull = !!style?.priceIsFinal && !!totals && canPayInFull(totals) && state.payInFull;
    const dueNow = totals ? dueNowPence(totals, payInFull) : 0;

    const steps: StepId[] = isCustom
      ? ["category", "style"]
      : ["category", "style", ...(style && style.hairPacks > 0 ? (["hair"] as const) : []), "location", "time", "details", "review"];

    const { location } = state;
    /** What still needs doing on each step, in words the visitor can act on; null once it's done. */
    const blockers: Record<StepId, string | null> = {
      category: category ? null : "Choose a style",
      style: style ? null : quote && !quote.ok ? quote.message : "Choose a service",
      hair: state.hairChecks.shorter && state.hairChecks.noHairIncluded ? null : "Tick both boxes to confirm your hair",
      location:
        location.type === "studio" ? null : !location.quote ? "Check your postcode" : location.address.trim().length < 5 ? "Add your street address" : null,
      time: state.startAt ? null : "Choose a time",
      details: Object.values(detailErrors(state.details))[0] ?? null,
      review: state.policyAgreed ? null : "Tick to accept the booking policy",
    };
    const complete = Object.fromEntries(Object.entries(blockers).map(([step, blocker]) => [step, blocker === null])) as Record<StepId, boolean>;

    const index = steps.indexOf(state.step);
    const next = steps[index + 1] ?? null;
    const previous = steps[index - 1] ?? null;
    /** A step can be opened once every step before it is complete. */
    const reachable = (step: StepId) => steps.slice(0, steps.indexOf(step)).every((s) => complete[s]);

    return { payInFull, dueNow, category, service, style, quoteError: quote && !quote.ok ? quote.message : null, totals, travelPence, steps, blockers, complete, next, previous, reachable, isCustom };
  }, [catalogue, depositPolicy, state]);

  // A resumed draft can land on a step that no longer applies (the catalogue changed, a time was
  // cleared): take the visitor to the first step that still needs them.
  const { steps, complete, reachable } = derived;
  useEffect(() => {
    if (steps.includes(state.step) && reachable(state.step)) return;
    dispatch({ type: "go", step: steps.find((s) => !complete[s]) ?? steps[steps.length - 1] });
  }, [steps, complete, reachable, state.step]);

  return { state, dispatch, catalogue, ...derived };
}

export type BookingFlow = ReturnType<typeof useBookingFlow>;
