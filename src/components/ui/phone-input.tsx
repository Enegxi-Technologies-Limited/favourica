"use client";

import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from "libphonenumber-js";
import { useSyncExternalStore, type ComponentProps } from "react";
import { DEFAULT_PHONE_COUNTRY, normalisePhone, type CountryCode } from "@/domain/contact";

export interface PhoneValue {
  country: CountryCode;
  /** As typed, usually the national number ("07…"). */
  number: string;
}

export const emptyPhone: PhoneValue = { country: DEFAULT_PHONE_COUNTRY, number: "" };

/** The number in E.164 (+44…) for the server, or null while it isn't a valid number. */
export const phoneToE164 = (phone: PhoneValue) => normalisePhone(phone.number, phone.country);

/** A stored number (E.164) back into the field's country and local digits. */
export function phoneFromE164(e164: string): PhoneValue {
  const parsed = parsePhoneNumberFromString(e164);
  return parsed?.country ? { country: parsed.country, number: parsed.formatNational() } : { ...emptyPhone, number: e164 };
}

/** "GB" → 🇬🇧, from the two regional-indicator letters. */
const flag = (country: string) => String.fromCodePoint(...[...country].map((c) => 0x1f1a5 + c.charCodeAt(0)));

const names = new Intl.DisplayNames(["en-GB"], { type: "region" });
const COUNTRIES = getCountries()
  .map((code) => ({ code, name: names.of(code) ?? code, dial: `+${getCountryCallingCode(code)}` }))
  .sort((a, b) => (a.code === DEFAULT_PHONE_COUNTRY ? -1 : b.code === DEFAULT_PHONE_COUNTRY ? 1 : a.name.localeCompare(b.name)));

/**
 * Country names (and their sort order) come from the runtime's own data, which differs between the
 * server and browsers ("Falkland Islands" vs "Falkland Islands (Islas Malvinas)"). The full list is
 * only rendered once hydrated, so server HTML and the first browser render always match.
 */
const noSubscribe = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

type Props = { value: PhoneValue; onChange: (value: PhoneValue) => void } & Omit<ComponentProps<"input">, "value" | "onChange" | "type">;

/**
 * A phone field with a country picker (flag + dial code, UK first). The picker is a native select laid
 * invisibly over the flag, so it opens the platform's own list on phones and stays keyboard/screen-reader friendly.
 * A full number pasted or autofilled with its "+" code switches the country to match.
 */
export function PhoneInput({ value, onChange, className = "", ...inputProps }: Props) {
  const dial = `+${getCountryCallingCode(value.country)}`;
  const hydrated = useHydrated();
  const options = hydrated ? COUNTRIES : COUNTRIES.filter((c) => c.code === value.country);

  const changeNumber = (number: string) => {
    const parsed = number.trim().startsWith("+") ? parsePhoneNumberFromString(number) : undefined;
    onChange(parsed?.country ? { country: parsed.country, number: parsed.formatNational() } : { ...value, number });
  };

  return (
    <div
      className={`flex w-full rounded-[0.625rem] border border-line bg-white text-base text-ink transition-colors hover:border-clay focus-within:border-ink focus-within:ring-1 focus-within:ring-ink has-[input[aria-invalid=true]]:border-coral-dark sm:text-sm ${className}`}
    >
      <div className="relative flex shrink-0 items-center gap-1.5 border-r border-line pr-2.5 pl-3.5">
        <span aria-hidden className="text-lg leading-none">{flag(value.country)}</span>
        <span aria-hidden className="tabular-nums">{dial}</span>
        <svg aria-hidden viewBox="0 0 12 12" className="size-3 text-muted">
          <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <select
          aria-label="Country code"
          value={value.country}
          onChange={(e) => onChange({ ...value, country: e.target.value as CountryCode })}
          className="absolute inset-0 cursor-pointer opacity-0"
        >
          {options.map((c) => (
            <option key={c.code} value={c.code}>
              {hydrated ? `${flag(c.code)} ${c.name} (${c.dial})` : `${flag(c.code)} ${c.dial}`}
            </option>
          ))}
        </select>
      </div>
      <input
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        value={value.number}
        onChange={(e) => changeNumber(e.target.value)}
        className="min-w-0 flex-1 rounded-r-[0.625rem] bg-transparent px-3.5 py-3 placeholder:text-muted/70 focus:outline-none"
        {...inputProps}
      />
    </div>
  );
}
