import { Field, Input } from "../ui/form";
import { Card } from "../ui/primitives";
import { Choice, StepHeading } from "./choice";
import { PostcodeCheck } from "./postcode-check";
import type { BookingFlow } from "./use-booking-flow";

export function StepLocation({ flow, serviceArea }: { flow: BookingFlow; serviceArea: string }) {
  const { location } = flow.state;
  const setLocation = flow.dispatch;

  return (
    <section className="space-y-4">
      <StepHeading title="Studio or home?" intro="Come to us, or we'll come to you." />
      <div className="grid gap-3 sm:grid-cols-2">
        <Choice
          selected={location.type === "studio"}
          onSelect={() => setLocation({ type: "location", location: { type: "studio" } })}
          title="At the studio"
          detail={`A private studio in ${serviceArea}. We send the address with your confirmation.`}
          aside="Free"
        />
        <Choice
          selected={location.type === "home"}
          onSelect={() => location.type !== "home" && setLocation({ type: "location", location: { type: "home", postcode: "", address: "", quote: null } })}
          title="At your home"
          detail="We come to you. You'll see the travel fee before you pay."
          aside="+ travel"
        />
      </div>

      {location.type === "home" && (
        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="text-2xl">Where should we come to?</h2>
          <PostcodeCheck
            key={flow.style?.pricePence}
            autoFocus={!location.quote}
            servicePence={flow.style?.pricePence}
            initial={location.quote}
            initialPostcode={location.postcode}
            onResult={(quote, postcode) => setLocation({ type: "location", location: { ...location, postcode, quote } })}
          />
          {location.quote && (
            <Field label="Street address" hint="Only used to find you on the day.">
              <Input
                value={location.address}
                onChange={(e) => setLocation({ type: "address", address: e.target.value })}
                autoComplete="street-address"
                autoFocus={!location.address}
                placeholder="House number and street"
              />
            </Field>
          )}
        </Card>
      )}
    </section>
  );
}
