import type { Metadata } from "next";
import { site } from "./site";

/**
 * Metadata for one public page: title, description, canonical URL and social previews.
 * Next merges metadata one key deep, so a page's openGraph replaces the layout's: this always sends the full set.
 */
export function pageMetadata({ title, description, path, absoluteTitle = false, image }: {
  title: string;
  description: string;
  /** The page's path, e.g. "/services". Becomes the canonical URL. */
  path: string;
  /** Use the title as-is, without the "| Favourica Hair & Beauty" suffix. */
  absoluteTitle?: boolean;
  /** A page-specific preview image (e.g. the style's photo); the site's branded card otherwise. */
  image?: string | null;
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${site.name}`;
  // Setting openGraph here replaces the default card from app/opengraph-image, so name it explicitly.
  const preview = image ?? "/opengraph-image";
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: site.name,
      locale: "en_GB",
      type: "website",
      images: [{ url: preview, alt: title }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [preview] },
  };
}
