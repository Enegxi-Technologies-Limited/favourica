"use client";

import { useEffect } from "react";
import { Button } from "./button";
import { Container, Heading } from "./primitives";

/** What an error boundary shows. A full reload (not just a re-render) also recovers a tab from an older deployment. */
export function ErrorScreen({ error }: { error: unknown }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Container width="text" className="py-20">
      <Heading as="h1" title="Something went wrong" intro="Sorry about that. Reloading the page usually fixes it." />
      <Button className="mt-8" onClick={() => window.location.reload()}>
        Reload page
      </Button>
    </Container>
  );
}
