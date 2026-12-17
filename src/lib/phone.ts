import {
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

/**
 * Normalizes a raw phone number to E.164 (e.g. "+221771234567") using the search
 * country as default when no international prefix is present.
 */
export function normalizePhoneToE164(
  phoneRaw: string | null | undefined,
  defaultCountryCode: string
): string | null {
  if (!phoneRaw) return null;
  const trimmed = phoneRaw.trim();
  if (!trimmed) return null;

  // Handle "00..." international dialing format common across West/North Africa
  const normalizedInput = trimmed.startsWith("00")
    ? `+${trimmed.slice(2)}`
    : trimmed;

  const country = defaultCountryCode.toUpperCase() as CountryCode;
  const parsed = parsePhoneNumberFromString(normalizedInput, country);

  if (!parsed || !parsed.isValid()) {
    return null;
  }

  return parsed.number;
}

export function formatPhoneForDisplay(phoneE164: string | null | undefined): string {
  if (!phoneE164) return "";
  const parsed = parsePhoneNumberFromString(phoneE164);
  return parsed ? parsed.formatInternational() : phoneE164;
}
