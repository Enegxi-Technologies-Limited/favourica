import type { Metadata } from "next";
import { LogoMark } from "@/components/site/logo";
import { Card } from "@/components/ui/primitives";
import { totpRequired } from "@/server/auth/admin";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Owner sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-sand px-4">
      <Card className="w-full max-w-sm">
        <LogoMark className="mx-auto mb-4 size-16" />
        <p className="text-center font-logo text-5xl font-medium">Favourica</p>
        <p className="mb-6 text-center text-sm text-muted">Owner dashboard</p>
        <LoginForm needsCode={totpRequired()} />
      </Card>
    </main>
  );
}
