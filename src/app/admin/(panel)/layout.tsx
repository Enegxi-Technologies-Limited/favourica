import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/server/auth/admin";
import Loading from "./loading";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Favourica admin" }, robots: { index: false } };

async function Authorised({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminShell>
      <Suspense fallback={<Loading />}>
        <Authorised>{children}</Authorised>
      </Suspense>
    </AdminShell>
  );
}
