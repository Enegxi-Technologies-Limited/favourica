/** Static brand facts. Anything the owner may change lives in the database settings instead. */
export const site = {
  name: "Favourica Hair & Beauty",
  shortName: "Favourica",
  description:
    "Knotless, box, Fulani braids and cornrows in Derby & Burton. See your exact price and book in minutes, at the studio or at home.",
  url: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  /** Towns served, for local search: page titles, structured data and llms.txt. */
  areaLabel: "Derby & Burton",
  areas: [
    { name: "Derby", region: "Derbyshire" },
    { name: "Burton upon Trent", region: "Staffordshire" },
  ],
} as const;

export const nav = [
  { href: "/services", label: "Services & prices" },
  { href: "/home-service", label: "Home service" },
  { href: "/reviews", label: "Reviews" },
  { href: "/policies", label: "Policies & FAQ" },
  { href: "/contact", label: "Contact" },
] as const;
