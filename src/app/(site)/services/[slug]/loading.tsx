import { LoadingState } from "@/components/ui/braid-loader";

/** Shown for a moment while a style page streams in. */
export default function Loading() {
  return <LoadingState title="Getting this style" detail="Photos, prices and options, coming right up." className="min-h-[60vh]" />;
}
