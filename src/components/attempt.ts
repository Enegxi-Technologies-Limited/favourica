import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { dismissToast, toastError } from "./ui/toast";

/**
 * Calls a server action so that a failure shows a toast instead of taking the page down. Expected
 * problems come back as the action's own result; this is for what gets thrown: a dropped connection,
 * a server error, or a tab left open across a deployment (its action ids no longer exist).
 * Resolves to undefined when the call failed and the visitor has been told.
 */
export async function attempt<T>(call: () => Promise<T>): Promise<T | undefined> {
  dismissToast();
  try {
    return await call();
  } catch (error) {
    unstable_rethrow(error); // redirects are thrown too, and must reach Next
    console.error(error);
    if (unstable_isUnrecognizedActionError(error))
      toastError("We've just updated the site. Please refresh the page and try again.", { label: "Refresh", onClick: () => window.location.reload() });
    else toastError("Sorry, something went wrong. Please check your connection and try again.");
    return undefined;
  }
}
