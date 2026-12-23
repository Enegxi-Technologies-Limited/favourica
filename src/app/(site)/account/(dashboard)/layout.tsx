import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";
import { Container } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

/** The signed-in client's area. Every page checks the session itself, so none can be reached signed out. */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <Container className="py-8 sm:py-14">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-14">
        <AccountNav />
        <div className="max-w-3xl min-w-0 space-y-8">{children}</div>
      </div>
    </Container>
  );
}
