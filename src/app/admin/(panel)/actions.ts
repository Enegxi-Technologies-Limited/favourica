"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, fields } from "@/server/auth/admin-action";
import { setEnquiryStatus } from "@/server/enquiries";

export const closeEnquiry = adminAction(z.object({ id: fields.id }), async ({ id }) => {
  await setEnquiryStatus(id, "closed");
  revalidatePath("/admin");
  return "Marked as handled";
});
