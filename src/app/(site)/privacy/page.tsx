import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import Link from "next/link";
import { BusinessIdentity } from "@/components/site/business-identity";
import { LegalPage, LegalTable, type LegalSection } from "@/components/site/legal";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description: "How Favourica Hair & Beauty collects, uses and protects your personal information, and your rights under UK GDPR.",
  path: "/privacy",
});

export default async function PrivacyPage() {
  const { settings: s } = await getBusiness();
  const email = <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>;

  const sections: LegalSection[] = [
    {
      id: "who-we-are",
      title: "Who we are",
      body: (
        <>
          <p>
            {s.businessName} is the &ldquo;controller&rdquo; of the personal information described here. That means we decide how it is used and are responsible for
            looking after it under the UK General Data Protection Regulation (UK GDPR) and the Data Protection Act 2018.
          </p>
          <BusinessIdentity settings={s} />
          <p>For anything to do with your personal information, email {email}.</p>
        </>
      ),
    },
    {
      id: "what-we-collect",
      title: "The information we collect",
      body: (
        <>
          <p>We only collect what we need to book and carry out your appointment.</p>
          <ul>
            <li>
              <strong>Contact details:</strong> your name, mobile number, email address and, if you give it, your Instagram handle.
            </li>
            <li>
              <strong>Booking details:</strong> the style, date and time you choose, prices, deposits and balances paid, and any changes or cancellations.
            </li>
            <li>
              <strong>Home appointments:</strong> your address and postcode, and the travel distance we work out from them.
            </li>
            <li>
              <strong>Notes you choose to give us:</strong> for example your hair type, inspiration photos or links, and any allergies or health information relevant to
              your appointment.
            </li>
            <li>
              <strong>Payments:</strong> a record that you paid, the amount and a payment reference. Your card details are entered directly with Stripe, and we never see
              or store them.
            </li>
            <li>
              <strong>Signing in:</strong> if you sign in to see your bookings, your email address and a scrambled copy of the one-time code we send you, so we can
              check it. We don&apos;t use passwords.
            </li>
            <li>
              <strong>Enquiries and messages:</strong> what you send us through the website, by email, WhatsApp or social media.
            </li>
            <li>
              <strong>Reviews:</strong> if you leave a review or agree to us sharing one, your name, your words and, with your permission, a photo of your style.
            </li>
            <li>
              <strong>Technical information:</strong> our hosting provider keeps short-lived server logs (such as IP address and browser type) to keep the website secure
              and working. We don&apos;t use analytics or advertising trackers.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "how-we-use-it",
      title: "How we use it, and our lawful basis",
      body: (
        <>
          <p>UK GDPR requires us to have a lawful basis for each way we use your information:</p>
          <LegalTable
            head={["What we do", "Lawful basis"]}
            rows={[
              ["Take and manage your booking, carry out your appointment, take payments and give refunds", "Contract: we need it to provide the service you asked for"],
              ["Send confirmations, reminders and changes to your booking by email", "Contract"],
              ["Send the same messages by text message (SMS)", "Consent: only if you tick the box when booking. You can opt out at any time"],
              ["Work out travel fees for home appointments", "Contract"],
              ["Reply to enquiries and messages", "Legitimate interests: answering the people who contact us"],
              ["Ask how your appointment went and invite a review", "Legitimate interests: improving our service. You can ask us to stop"],
              ["Publish your review or a photo of your style", "Consent: you can withdraw it at any time"],
              ["Keep financial records", "Legal obligation: tax and accounting law"],
              ["Keep the website secure and prevent misuse or fraud", "Legitimate interests"],
            ]}
          />
          <h3>Health information</h3>
          <p>
            Information about allergies or health conditions is &ldquo;special category&rdquo; data. We only use it if you choose to give it to us, and only to keep you
            safe during your appointment. Our lawful basis is your <strong>explicit consent</strong>, given by including it in your booking notes or telling us directly.
            You can ask us to delete it at any time.
          </p>
          <h3>Marketing</h3>
          <p>We don&apos;t send marketing messages or share your details with anyone for marketing. If we ever offer a newsletter, we will ask you first.</p>
        </>
      ),
    },
    {
      id: "sharing",
      title: "Who we share it with",
      body: (
        <>
          <p>We never sell your information. We share it only with trusted providers who help us run the business, and only as far as they need it:</p>
          <LegalTable
            head={["Provider", "What for"]}
            rows={[
              ["Stripe", "Taking card payments and refunds securely"],
              ["Our email provider (Resend)", "Sending booking emails"],
              ["Our SMS provider (Twilio)", "Sending text messages, if you opted in"],
              ["Google (Distance Matrix)", "Working out travel distance from your postcode for home appointments"],
              ["Our website hosting and database providers", "Running this website and storing booking records securely"],
            ]}
          />
          <p>
            These providers act on our instructions under contracts that require them to keep your information secure. We may also share information where the law requires
            it, for example with HMRC or the police, or to protect our legal rights.
          </p>
        </>
      ),
    },
    {
      id: "international",
      title: "Transfers outside the UK",
      body: (
        <p>
          Some of our providers (such as Stripe, Resend, Twilio and Google) may process information in the United States or elsewhere outside the UK. When this happens, the
          transfer is protected by safeguards approved under UK law, such as the UK–US Data Bridge, the UK International Data Transfer Agreement or Addendum, or an adequacy
          decision.
        </p>
      ),
    },
    {
      id: "retention",
      title: "How long we keep it",
      body: (
        <LegalTable
          head={["Information", "How long"]}
          rows={[
            ["Booking and payment records", "6 years after your appointment, as required for tax and accounting"],
            ["Your contact details and booking history", "Until 3 years after your last appointment, so you can rebook easily"],
            ["Health information in your notes", "Only as long as needed for your appointments, or until you ask us to delete it"],
            ["Enquiries that didn't lead to a booking", "12 months"],
            ["Sign-in codes", "Deleted after a day (each code only works once, for 10 minutes)"],
            ["Published reviews and photos", "Until you ask us to remove them"],
          ]}
        />
      ),
    },
    {
      id: "security",
      title: "Keeping it safe",
      body: (
        <p>
          The website uses encrypted connections (HTTPS). Booking records are kept in a secure, access-controlled database, and only the owner can sign in to the admin
          area. Card payments are handled by Stripe, a PCI DSS Level 1 certified provider. Your booking link is private: please don&apos;t share it. Signing in to your bookings uses a single-use code sent to
          your email, which stops working after 10 minutes or 5 wrong tries.
        </p>
      ),
    },
    {
      id: "your-rights",
      title: "Your rights",
      body: (
        <>
          <p>Under UK GDPR you have the right to:</p>
          <ul>
            <li>
              <strong>Access</strong> the personal information we hold about you and get a copy.
            </li>
            <li>
              <strong>Correct</strong> information that is wrong or incomplete.
            </li>
            <li>
              <strong>Delete</strong> your information, where we don&apos;t need to keep it for a legal reason.
            </li>
            <li>
              <strong>Restrict</strong> or <strong>object to</strong> how we use it, including stopping review requests.
            </li>
            <li>
              <strong>Move</strong> information you gave us to another provider (data portability).
            </li>
            <li>
              <strong>Withdraw consent</strong> at any time, for example to text messages or a published review. This doesn&apos;t affect anything we did before.
            </li>
          </ul>
          <p>
            To use any of these rights, email {email}. It&apos;s free, and we will reply within one month. We may need to confirm your identity first.
          </p>
        </>
      ),
    },
    {
      id: "children",
      title: "Children",
      body: (
        <p>
          Appointments for anyone under 18 must be booked by a parent or guardian, who gives us the information we need about the child. We don&apos;t knowingly collect
          information directly from children.
        </p>
      ),
    },
    {
      id: "cookies",
      title: "Cookies",
      body: (
        <p>
          We don&apos;t use advertising or analytics cookies. See our <Link href="/cookies">cookie policy</Link> for the few that are used and why.
        </p>
      ),
    },
    {
      id: "complaints",
      title: "Changes and complaints",
      body: (
        <>
          <p>
            We may update this policy from time to time. The date at the top shows when it last changed. If the changes are significant, we will let our clients know.
          </p>
          <p>
            If you are unhappy with how we have used your information, please contact us first at {email}. You also have the right to complain to the Information
            Commissioner&apos;s Office (ICO), the UK&apos;s data protection regulator, at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk/make-a-complaint</a> or on 0303 123 1113.
          </p>
        </>
      ),
    },
  ];

  return (
    <LegalPage
      title="Privacy policy"
      intro="What personal information we collect when you book, why we need it, who we share it with and the rights you have over it."
      sections={sections}
    />
  );
}
