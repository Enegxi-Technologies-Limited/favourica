"use client";

import { useState } from "react";
import type { HomeServiceQuote } from "@/app/(site)/actions";
import { PostcodeCheck } from "../booking/postcode-check";
import { ButtonLink } from "../ui/button";

/** The postcode check, followed by a button into booking with home service and the postcode already filled in. */
export function HomeServiceCheck() {
  const [covered, setCovered] = useState<HomeServiceQuote | null>(null);
  return (
    <div className="space-y-4">
      <PostcodeCheck onResult={setCovered} />
      {covered && (
        <ButtonLink href={`/book?${new URLSearchParams({ postcode: covered.postcode })}`} className="w-full">
          Book at {covered.postcode}
        </ButtonLink>
      )}
    </div>
  );
}
