import type { Settings } from "@/server/settings";

/**
 * Who the client is dealing with, for the legal pages: legal name, address for notices and ICO number,
 * each from Settings. Until the owner fills them in, the trading name and email stand in.
 */
export function BusinessIdentity({ settings: s }: { settings: Settings }) {
  const address = s.legalAddress?.split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <dl className="grid gap-x-6 gap-y-2 rounded-xl border border-line bg-white p-4 text-sm sm:grid-cols-[10rem_1fr]">
      <dt className="text-muted">Business</dt>
      <dd>{s.legalName || s.businessName}</dd>
      {s.legalName && s.legalName !== s.businessName && (
        <>
          <dt className="text-muted">Trading as</dt>
          <dd>{s.businessName}</dd>
        </>
      )}
      {address?.length ? (
        <>
          <dt className="text-muted">Address</dt>
          <dd>{address.join(", ")}</dd>
        </>
      ) : (
        <>
          <dt className="text-muted">Based in</dt>
          <dd>{s.serviceArea}, United Kingdom</dd>
        </>
      )}
      <dt className="text-muted">Email</dt>
      <dd>
        <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>
      </dd>
      {s.icoNumber && (
        <>
          <dt className="text-muted">ICO registration</dt>
          <dd>{s.icoNumber}</dd>
        </>
      )}
    </dl>
  );
}
