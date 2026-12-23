import { isValidPhoneNumber, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

export type { CountryCode };

/** Most clients have UK numbers; the country picker starts here. */
export const DEFAULT_PHONE_COUNTRY: CountryCode = "GB";

/**
 * Normalises a phone number to E.164 (+44…), or returns null if it isn't a valid number.
 * `country` reads national numbers ("07…"); a number typed with its own "+" code keeps that code.
 */
export function normalisePhone(input: string, country: CountryCode = DEFAULT_PHONE_COUNTRY): string | null {
  const parsed = parsePhoneNumberFromString(input, country);
  return parsed?.isValid() ? parsed.number : null;
}

export const isValidPhone = (input: string, country: CountryCode = DEFAULT_PHONE_COUNTRY) => isValidPhoneNumber(input, country);

/** A stored E.164 number for display: "+44 7700 900123". */
export const formatPhone = (e164: string) => parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;

export const normaliseEmail = (input: string) => input.trim().toLowerCase();

export const normaliseInstagram = (input: string) => input.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "");
