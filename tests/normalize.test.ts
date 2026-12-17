import { describe, expect, it } from "vitest";
import sampleItems from "./fixtures/apify-sample.json";
import { normalizeApifyItems, type ApifyGooglePlaceItem } from "@/lib/normalize";

describe("normalizeApifyItems", () => {
  it("normalizes valid leads, deduplicates by placeId, and skips closed or contactless entries", () => {
    const result = normalizeApifyItems(sampleItems as ApifyGooglePlaceItem[], {
      searchId: "search-1",
      userId: "user-1",
      defaultCity: "Dakar",
      defaultCountryCode: "SN",
    });

    expect(result).toHaveLength(2);

    expect(result[0]).toMatchObject({
      search_id: "search-1",
      user_id: "user-1",
      place_id: "ChIJ-dakar-001",
      name: "Restaurant Le Plateau",
      category: "Restaurant",
      phone_e164: "+221774582190",
      email: "contact@leplateau.sn",
      facebook_url: "https://facebook.com/leplateaudakar",
      instagram_url: "https://instagram.com/leplateaudakar",
      rating: 4.6,
      reviews_count: 142,
      maps_url: "https://maps.google.com/?cid=101",
      lat: 14.668,
      lng: -17.434,
    });

    expect(result[1]).toMatchObject({
      place_id: "ChIJ-abidjan-004",
      name: "Boulangerie Cocody",
      country_code: "CI",
      phone_e164: "+2250708421930",
      website: "https://boulangerie-cocody.ci",
    });
  });
});
