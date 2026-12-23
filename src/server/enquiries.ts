import "server-only";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "./db";
import { env } from "./env";
import { sendEmail } from "./integrations/notify";
import { renderEmail } from "./messages/email-layout";

export interface NewEnquiry {
  type: "custom_style" | "outside_area";
  name: string;
  email: string;
  phone: string;
  postcode?: string;
  message: string;
}

const TITLES: Record<NewEnquiry["type"], string> = {
  custom_style: "New custom style request",
  outside_area: "Home-service request outside the area",
};

export const listOpenEnquiries = () =>
  db.select().from(schema.enquiries).where(eq(schema.enquiries.status, "new")).orderBy(desc(schema.enquiries.createdAt)).limit(50);

export const setEnquiryStatus = (id: string, status: "new" | "replied" | "closed") =>
  db.update(schema.enquiries).set({ status }).where(eq(schema.enquiries.id, id));

/** Stores a quote/area request and alerts the owner. The alert is best-effort: the request is never lost. */
export async function createEnquiry(input: NewEnquiry) {
  await db.insert(schema.enquiries).values(input);
  try {
    await sendEmail(
      renderEmail(env().OWNER_EMAIL, TITLES[input.type], TITLES[input.type], [
        { facts: [["Name", input.name], ["Phone", input.phone], ["Email", input.email], ...(input.postcode ? ([["Postcode", input.postcode]] as [string, string][]) : [])] },
        { p: input.message },
      ]),
    );
  } catch (error) {
    console.error("[enquiry] owner alert failed", error);
  }
}
