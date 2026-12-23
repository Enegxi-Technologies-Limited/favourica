import type { Settings } from "@/server/settings";

export const whatsappLink = (number: string, text?: string) =>
  `https://wa.me/${number.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Social links the owner has configured, in display order. */
export function socialLinks(settings: Settings) {
  return [
    settings.whatsappNumber && { label: "WhatsApp", href: whatsappLink(settings.whatsappNumber) },
    settings.instagramUrl && { label: "Instagram", href: settings.instagramUrl },
    settings.tiktokUrl && { label: "TikTok", href: settings.tiktokUrl },
    settings.facebookUrl && { label: "Facebook", href: settings.facebookUrl },
    settings.youtubeUrl && { label: "YouTube", href: settings.youtubeUrl },
    settings.xUrl && { label: "X", href: settings.xUrl },
    settings.threadsUrl && { label: "Threads", href: settings.threadsUrl },
  ].filter((link): link is { label: string; href: string } => Boolean(link));
}
