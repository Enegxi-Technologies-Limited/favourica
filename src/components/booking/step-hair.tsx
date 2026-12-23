import { Checkbox } from "../ui/form";
import { Card } from "../ui/primitives";
import { StepHeading } from "./choice";
import { HairCard } from "./hair-card";
import type { BookingFlow } from "./use-booking-flow";

export function StepHair({ flow }: { flow: BookingFlow }) {
  const { hairChecks } = flow.state;
  const set = (patch: Partial<typeof hairChecks>) => flow.dispatch({ type: "hair", hairChecks: { ...hairChecks, ...patch } });

  return (
    <section className="space-y-4">
      <StepHeading title="Hair check" intro="Prices don't include braiding hair, so here's exactly what to buy." />
      {flow.style && <HairCard packs={flow.style.hairPacks} advice={flow.service?.hairAdvice ?? null} />}
      <Card className="space-y-4">
        <Checkbox
          label="My natural hair is shorter than the length I've booked."
          checked={hairChecks.shorter}
          onChange={(e) => set({ shorter: e.target.checked })}
        />
        <Checkbox
          label="I understand prices don't include hair and I'll bring the packs above."
          checked={hairChecks.noHairIncluded}
          onChange={(e) => set({ noHairIncluded: e.target.checked })}
        />
      </Card>
    </section>
  );
}
