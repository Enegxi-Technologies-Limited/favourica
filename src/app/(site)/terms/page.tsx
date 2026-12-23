import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/site/legal";
import { BusinessIdentity } from "@/components/site/business-identity";
import { formatPence } from "@/domain/money";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Terms & conditions",
  description: "The terms that apply when you book an appointment with Favourica Hair & Beauty: deposits, rescheduling, cancellations and your rights.",
  path: "/terms",
});

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default async function TermsPage() {
  const { settings: s } = await getBusiness();
  const name = s.businessName;
  const deposit = formatPence(s.depositPence);
  const window = plural(s.cancellationWindowHours, "hour");
  const email = <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>;
  const policies = <Link href="/policies">booking policies</Link>;

  const sections: LegalSection[] = [
    {
      id: "about",
      title: "About these terms",
      body: (
        <>
          <p>
            These terms apply when you book an appointment with {name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) through this website or with us directly. Please read them,
            together with our {policies}, before you book. Our booking policies form part of these terms.
          </p>
          <BusinessIdentity settings={s} />
          <p>
            If you have any questions, email us at {email}. Nothing in these terms affects your statutory rights as a consumer.
          </p>
        </>
      ),
    },
    {
      id: "booking",
      title: "Making a booking",
      body: (
        <>
          <p>
            When you book online you choose your style, where and when. We show you the full price, the time it will take and how much braiding hair to bring before you
            pay anything.
          </p>
          <ul>
            <li>
              <strong>Your booking is confirmed</strong> once your deposit has been paid and we have sent you a confirmation by email. That is when the contract between
              us begins.
            </li>
            <li>
              While you pay, we hold your time for {plural(s.slotHoldMinutes, "minute")}. If payment isn&apos;t completed in that time, the time may be released to
              someone else.
            </li>
            <li>
              <strong>&ldquo;From&rdquo; prices</strong> (for example locs, men&apos;s and children&apos;s styles) are confirmed by us after you send your request. You then
              have {plural(s.quotePaymentHours, "hour")} to pay the deposit using the link we send you.
            </li>
            <li>For custom styles you send an enquiry. Nothing is booked until we have agreed a price and time with you.</li>
            <li>Please give accurate contact details. We use them to confirm your booking and send reminders.</li>
            <li>You must be 18 or over to book. A parent or guardian must book for anyone under 18.</li>
          </ul>
        </>
      ),
    },
    {
      id: "prices",
      title: "Prices and payment",
      body: (
        <>
          <ul>
            <li>Prices are in pounds sterling and are the price of the service shown at the time you book.</li>
            <li>
              <strong>Braiding hair is not included</strong> unless we say otherwise. Your booking tells you how many packs to bring.
            </li>
            <li>For home appointments, a travel fee is added. You see it before you book.</li>
            <li>
              When you book you choose to pay either a <strong>{deposit} deposit</strong> or the <strong>full price</strong>. The deposit comes off your total, and the
              balance is paid on the day of your appointment by the methods we list in your confirmation. If you pay in full, there is nothing to pay on the day.
            </li>
            <li>
              Either way, <strong>only the deposit is non-refundable</strong>. If you paid in full and your appointment does not go ahead (you cancel, we cancel, or you do
              not attend), everything you paid above the deposit is refunded to your card, usually within 5 to 10 working days.
            </li>
            <li>
              Card payments are processed securely by Stripe. We never see or store your full card details.
            </li>
            <li>
              If you ask for changes on the day (for example a longer length or extras), the price may change. We will always tell you before we go ahead.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "changes-by-you",
      title: "Rescheduling and cancelling",
      body: (
        <>
          <h3>Rescheduling</h3>
          <p>
            You can move your appointment free of charge up to {window} before it starts, {s.maxReschedules === 1 ? "once" : `up to ${plural(s.maxReschedules, "time")}`} per
            booking, using the link in your confirmation. Your deposit, or full payment, moves with you.
          </p>
          <h3>Cancelling</h3>
          <p>
            You can cancel at any time using the link in your confirmation or by contacting us. Your deposit pays for the time we reserve for you and turn other clients
            away for, so <strong>it is not refunded when you cancel</strong>. If you paid in full, the rest of your payment is refunded. We recommend rescheduling instead
            where you can.
          </p>
          <h3>Late cancellations and no-shows</h3>
          <p>
            If you cancel within {window} of your appointment, or do not attend, you lose your deposit (anything you paid above it is refunded). If you miss appointments repeatedly, we may ask you to pay in
            full in advance or stop taking online bookings from you.
          </p>
          <h3>Your legal rights</h3>
          <p>
            Your rights under the Consumer Contracts Regulations 2013 and the Consumer Rights Act 2015 are not affected. If you believe a refund is due to you, please
            contact us and we will deal with it fairly and promptly.
          </p>
        </>
      ),
    },
    {
      id: "changes-by-us",
      title: "If we need to change or cancel",
      body: (
        <p>
          Occasionally we may need to move or cancel an appointment, for example because of illness or an emergency. We will tell you as soon as we can and offer you
          another time. If none suits you, we will <strong>refund everything you paid</strong>. We are not responsible for delays caused by events outside our reasonable
          control, but we will always try to keep disruption to a minimum.
        </p>
      ),
    },
    {
      id: "appointment",
      title: "On the day",
      body: (
        <>
          <ul>
            <li>
              Please arrive on time with your hair prepared as described in our {policies} (washed, detangled and blow-dried). Your natural hair must be shorter than the
              length you booked.
            </li>
            <li>
              <strong>Lateness:</strong> there is a short grace period, set out in our booking policies. After that we may need to shorten your style or rebook you, and
              the deposit may be lost.
            </li>
            <li>A parent or guardian must stay for the whole of a child&apos;s appointment.</li>
            <li>Please don&apos;t bring extra guests unless we have agreed it beforehand.</li>
          </ul>
        </>
      ),
    },
    {
      id: "health",
      title: "Your hair, scalp and health",
      body: (
        <>
          <p>
            Please tell us before your appointment about any allergies, sensitivities, scalp conditions, recent treatments or medical conditions that could be affected by
            braiding. You can add this to the notes when you book.
          </p>
          <ul>
            <li>
              We may decline or stop a service if we think it could harm your hair or scalp, for example if there is broken skin, infection or significant breakage. If we
              do, we will discuss options with you and refund or move your deposit.
            </li>
            <li>Tell us straight away if anything feels too tight or uncomfortable during your appointment.</li>
            <li>
              Results depend partly on your hair&apos;s condition and on aftercare. Please follow the aftercare advice we give you and don&apos;t keep a style in for
              longer than recommended.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "home-service",
      title: "Home appointments",
      body: (
        <ul>
          <li>
            We travel within {s.maxRadiusMiles} miles of our studio
            {s.homeMinSpendPence ? `, with a minimum spend of ${formatPence(s.homeMinSpendPence)}` : ""}. The travel fee is shown before you book.
          </li>
          <li>Please provide a chair, a power socket, good light and a safe, reasonably quiet space to work in.</li>
          <li>
            If we can&apos;t safely carry out the appointment when we arrive, or can&apos;t get access at the agreed time, this is treated as a late cancellation.
          </li>
        </ul>
      ),
    },
    {
      id: "not-happy",
      title: "If you're not happy",
      body: (
        <>
          <p>
            We carry out every service with reasonable care and skill. If you are not happy with your style, please tell us <strong>within 7 days</strong>, with photos if
            possible, so we can put it right. Where something is our fault, we will offer to fix it free of charge. If that isn&apos;t possible or doesn&apos;t solve the
            problem, we will offer a fair partial or full refund.
          </p>
          <p>
            We can&apos;t accept responsibility for problems caused by not following aftercare advice, by changes you or another stylist make afterwards, or by braiding
            hair you supplied.
          </p>
        </>
      ),
    },
    {
      id: "photos",
      title: "Photos",
      body: (
        <p>
          We love sharing our work. We will only photograph or film you, or post a photo of your style where you can be identified, if you agree. You can ask us to remove a
          photo at any time.
        </p>
      ),
    },
    {
      id: "liability",
      title: "Our responsibility to you",
      body: (
        <>
          <p>
            We are responsible for loss or damage you suffer that is a foreseeable result of us breaking these terms or failing to use reasonable care and skill. We are
            not responsible for loss or damage that is not foreseeable.
          </p>
          <p>
            We do not exclude or limit our liability where it would be unlawful to do so, including for death or personal injury caused by our negligence, or for fraud.
            We provide services to individuals for personal use only and are not liable for business losses.
          </p>
        </>
      ),
    },
    {
      id: "website",
      title: "Using this website",
      body: (
        <ul>
          <li>The content, photos and design of this website belong to us or are used with permission. Please don&apos;t copy them without asking.</li>
          <li>Your booking link is personal to you. Please don&apos;t share it, as anyone with it can view, move or cancel your booking.</li>
          <li>
            How we use your personal information is explained in our <Link href="/privacy">privacy policy</Link>, and how we use cookies in our{" "}
            <Link href="/cookies">cookie policy</Link>.
          </li>
        </ul>
      ),
    },
    {
      id: "general",
      title: "General",
      body: (
        <ul>
          <li>We may update these terms from time to time. The version on this page when you book is the one that applies to your booking.</li>
          <li>If any part of these terms is found to be unenforceable, the rest still applies.</li>
          <li>
            These terms are governed by the law of England and Wales. You can bring proceedings in the courts of England and Wales, or, if you live in Scotland or Northern
            Ireland, in the courts there.
          </li>
          <li>
            If you have a complaint, please contact us first at {email} and we will do our best to resolve it quickly.
          </li>
        </ul>
      ),
    },
  ];

  return (
    <LegalPage
      title="Terms & conditions"
      intro="The terms that apply when you book with us: deposits, rescheduling, cancellations and what you can expect from us."
      sections={sections}
    />
  );
}
