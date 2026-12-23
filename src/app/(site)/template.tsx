import { ViewTransition } from "react";

/**
 * A template (unlike a layout) mounts afresh on every navigation, so each new page eases in while
 * the old one fades out. Browsers without View Transitions simply swap pages as before.
 */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
