import { normalizePhoneToE164 } from "./phone";

export interface ApifyGooglePlaceItem {
  placeId?: string;
  title?: string;
  categoryName?: string;
  categories?: string[];
  address?: string;
  city?: string;
  countryCode?: string;
  phone?: string;
  phoneUnformatted?: string;
  website?: string;
  emails?: string[];
  facebooks?: string[];
  instagrams?: string[];
  totalScore?: number;
  reviewsCount?: number;
  url?: string;
  location?: {
    lat?: number;
    lng?: number;
  };
  permanentlyClosed?: boolean;
  temporarilyClosed?: boolean;
  [key: string]: unknown;
}

export interface NormalizedLeadInput {
  search_id: string;
  user_id: string;
  place_id: string;
  name: string;
  category: string | null;
  address: string | null;
  city: string | null;
  country_code: string;
  phone_raw: string | null;
  phone_e164: string | null;
  website: string | null;
  email: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  rating: number | null;
  reviews_count: number | null;
  maps_url: string | null;
  lat: number | null;
  lng: number | null;
  raw: ApifyGooglePlaceItem;
}

export interface NormalizeContext {
  searchId: string;
  userId: string;
  defaultCity: string;
  defaultCountryCode: string;
}

function firstNonEmptyString(values: unknown): string | null {
  if (!Array.isArray(values)) return null;
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildFallbackPlaceId(item: ApifyGooglePlaceItem, name: string): string {
  const base = `${name.toLowerCase()}|${cleanText(item.address) ?? ""}|${
    cleanText(item.phoneUnformatted) ?? cleanText(item.phone) ?? ""
  }`;
  let hash = 0;
  for (let i = 0; i < base.length; i += 1) {
    hash = (hash * 31 + base.charCodeAt(i)) | 0;
  }
  return `fallback-${Math.abs(hash)}`;
}

/**
 * Maps raw Apify `compass/crawler-google-places` dataset items into deduplicated
 * lead records, filtering out closed businesses and entries with zero contact vectors.
 */
export function normalizeApifyItems(
  items: ApifyGooglePlaceItem[],
  context: NormalizeContext
): NormalizedLeadInput[] {
  const seenPlaceIds = new Set<string>();
  const normalized: NormalizedLeadInput[] = [];

  for (const item of items) {
    if (!item || item.permanentlyClosed) continue;

    const name = cleanText(item.title);
    if (!name) continue;

    const placeId = cleanText(item.placeId) ?? buildFallbackPlaceId(item, name);
    if (seenPlaceIds.has(placeId)) continue;

    const countryCode = (
      cleanText(item.countryCode) ?? context.defaultCountryCode
    ).toUpperCase();

    const phoneRaw =
      cleanText(item.phoneUnformatted) ?? cleanText(item.phone) ?? null;
    const phoneE164 = normalizePhoneToE164(phoneRaw, countryCode);
    const website = cleanText(item.website);
    const email = firstNonEmptyString(item.emails);
    const facebookUrl = firstNonEmptyString(item.facebooks);
    const instagramUrl = firstNonEmptyString(item.instagrams);

    // Discard leads without any actionable contact channel
    if (!phoneE164 && !phoneRaw && !email && !website && !facebookUrl && !instagramUrl) {
      continue;
    }

    seenPlaceIds.add(placeId);

    const category =
      cleanText(item.categoryName) ?? firstNonEmptyString(item.categories);

    const rating =
      typeof item.totalScore === "number" && Number.isFinite(item.totalScore)
        ? Math.round(item.totalScore * 100) / 100
        : null;

    const reviewsCount =
      typeof item.reviewsCount === "number" && Number.isFinite(item.reviewsCount)
        ? Math.max(0, Math.trunc(item.reviewsCount))
        : null;

    const lat =
      typeof item.location?.lat === "number" && Number.isFinite(item.location.lat)
        ? item.location.lat
        : null;
    const lng =
      typeof item.location?.lng === "number" && Number.isFinite(item.location.lng)
        ? item.location.lng
        : null;

    normalized.push({
      search_id: context.searchId,
      user_id: context.userId,
      place_id: placeId,
      name,
      category,
      address: cleanText(item.address),
      city: cleanText(item.city) ?? context.defaultCity,
      country_code: countryCode,
      phone_raw: phoneRaw,
      phone_e164: phoneE164,
      website,
      email,
      facebook_url: facebookUrl,
      instagram_url: instagramUrl,
      rating,
      reviews_count: reviewsCount,
      maps_url: cleanText(item.url),
      lat,
      lng,
      raw: item,
    });
  }

  return normalized;
}
