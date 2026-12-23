import type { ReactNode } from "react";
import { lengthsForSize, optionsOfKind, type ServiceOption } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import { formatDuration } from "@/domain/time";
import { fromPrice, StyleTile } from "../site/style-card";
import { Notice } from "../ui/primitives";
import { Choice, StepHeading } from "./choice";
import { EnquiryForm } from "./enquiry-form";
import { LengthGuide } from "./length-guide";
import { TILE_SIZES } from "./step-category";
import type { BookingFlow } from "./use-booking-flow";

const price = (pence: number, additive: boolean) => (additive ? (pence ? `+${formatPence(pence)}` : "Included") : formatPence(pence));

export function StepStyle({ flow }: { flow: BookingFlow }) {
  const { category, service, state, dispatch } = flow;
  if (!category) return null;

  if (!service) {
    return (
      <section>
        <StepHeading title={category.name} intro="Which service would you like?" />
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3">
          {category.services.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => dispatch({ type: "service", serviceId: s.id })} className="group block w-full rounded-card text-left">
                <StyleTile name={s.name} photoUrl={s.photoUrl} price={fromPrice(s)} sizes={TILE_SIZES} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (service.pricingType === "custom") {
    return (
      <section>
        <StepHeading title="Custom request" intro="Want something that isn't listed? Tell us what you have in mind and we'll get back to you with a price." />
        <EnquiryForm type="custom_style" />
      </section>
    );
  }

  const chosen = new Set(state.optionIds);
  const selectedOf = (kind: ServiceOption["kind"]) => service.options.find((o) => o.kind === kind && chosen.has(o.id));
  const size = selectedOf("size");
  const length = selectedOf("length");
  const lengths = size ? lengthsForSize(service, size.id) : optionsOfKind(service, "length");

  /** Picks one option of a kind; picking a size drops a length that isn't offered with it. */
  const pick = (option: ServiceOption) => {
    let ids = state.optionIds.filter((id) => service.options.find((o) => o.id === id)?.kind !== option.kind);
    if (option.kind === "size" && length && !lengthsForSize(service, option.id).some((l) => l.id === length.id)) {
      ids = ids.filter((id) => id !== length.id);
    }
    dispatch({ type: "options", optionIds: [...ids, option.id] });
  };

  /** Extras toggle; extras sharing a group replace each other. */
  const toggleExtra = (option: ServiceOption) => {
    if (chosen.has(option.id)) return dispatch({ type: "options", optionIds: state.optionIds.filter((id) => id !== option.id) });
    const clash = (id: string) => {
      const o = service.options.find((x) => x.id === id);
      return option.groupKey !== null && o?.kind === "extra" && o.groupKey === option.groupKey;
    };
    dispatch({ type: "options", optionIds: [...state.optionIds.filter((id) => !clash(id)), option.id] });
  };

  /** A titled set of choices, optionally beside a visual aid (stacked above it on small screens). */
  const group = (title: string, options: ServiceOption[], onSelect: (o: ServiceOption) => void, additive: boolean, visual?: ReactNode) =>
    options.length > 0 && (
      <fieldset>
        <legend className="mb-3 text-eyebrow text-muted">{title}</legend>
        <div className={visual ? "grid items-start gap-4 md:grid-cols-[1fr_240px]" : undefined}>
          <div className={`grid gap-2 ${visual ? "order-2 md:order-1" : "sm:grid-cols-2"}`}>
            {options.map((o) => (
              <Choice
                key={o.id}
                selected={chosen.has(o.id)}
                onSelect={() => onSelect(o)}
                multiple={onSelect === toggleExtra}
                title={o.label}
                detail={o.description}
                aside={price(o.pricePence, additive)}
              />
            ))}
          </div>
          {visual && <div className="order-1 md:order-2">{visual}</div>}
        </div>
      </fieldset>
    );

  return (
    <section>
      <StepHeading title={service.name} intro={service.description} />
      {category.services.length > 1 && (
        <button
          type="button"
          onClick={() => dispatch({ type: "category", categoryId: category.id, serviceId: null })}
          className="-mt-3 mb-6 min-h-11 text-sm font-semibold underline decoration-ink/25 underline-offset-[6px] hover:decoration-current"
        >
          ← Choose a different {category.name.toLowerCase()} service
        </button>
      )}

      {service.pricingType === "from" ? (
        <Notice>
          From {formatPence(service.basePricePence)} · about {formatDuration(service.baseDurationMin)}. We&apos;ll confirm your final price first, then send
          you a link to pay the deposit.
        </Notice>
      ) : (
        <div className="space-y-9">
          {group("Size", optionsOfKind(service, "size"), pick, false)}
          {group("Length", lengths, pick, true, <LengthGuide lengths={lengths} selectedId={length?.id} onSelect={pick} />)}
          {group("Number of braids", optionsOfKind(service, "count"), pick, false)}
          {group("Finish & extras", optionsOfKind(service, "extra"), toggleExtra, true)}
          {flow.quoteError && state.optionIds.length > 1 && <Notice tone="error">{flow.quoteError}</Notice>}
        </div>
      )}
    </section>
  );
}
