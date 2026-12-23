import { startingPrice, type Category } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import { StyleTile } from "../site/style-card";
import { StepHeading } from "./choice";
import type { BookingFlow } from "./use-booking-flow";

export const TILE_SIZES = "(min-width: 640px) 15rem, 50vw";

/** The category's own photo, else the first of its services that has one. */
const categoryPhoto = (category: Category) => category.photoUrl ?? category.services.find((s) => s.photoUrl)?.photoUrl ?? null;

/** The lowest "from" price across the category, or null when every style is priced by quote. */
function categoryPrice(category: Category) {
  const priced = category.services.filter((s) => s.pricingType !== "custom");
  return priced.length ? formatPence(Math.min(...priced.map(startingPrice))) : null;
}

export function StepCategory({ flow }: { flow: BookingFlow }) {
  return (
    <section>
      <StepHeading title="What would you like?" intro="Choose a style to start building your look." />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3">
        {flow.catalogue.map((category, i) => {
          const selected = flow.state.categoryId === category.id;
          return (
            <li key={category.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  flow.dispatch({ type: "category", categoryId: category.id, serviceId: category.services.length === 1 ? category.services[0].id : null })
                }
                className="group block w-full rounded-card text-left"
              >
                <StyleTile name={category.name} photoUrl={categoryPhoto(category)} price={categoryPrice(category)} sizes={TILE_SIZES} priority={i < 2} selected={selected} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
