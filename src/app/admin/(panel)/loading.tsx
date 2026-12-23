import { LoadingState } from "@/components/ui/braid-loader";

/** Shown while an admin screen loads. */
export default function Loading() {
  return <LoadingState title="One moment" className="min-h-[60vh]" />;
}
