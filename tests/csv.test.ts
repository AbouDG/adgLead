import { describe, expect, it } from "vitest";
import { buildLeadsCsv, UTF8_BOM } from "@/lib/csv";
import type { LeadRecord } from "@/types/database";

const MOCK_LEAD: LeadRecord = {
  id: "lead-1",
  search_id: "search-1",
  user_id: "user-1",
  place_id: "place-1",
  name: 'Café "Étoile", Dakar',
  category: "Café",
  address: "10 Rue Carnot; Plateau",
  city: "Dakar",
  country_code: "SN",
  phone_raw: "774582190",
  phone_e164: "+221774582190",
  website: null,
  email: "bonjour@etoile.sn",
  facebook_url: null,
  instagram_url: null,
  rating: 4.5,
  reviews_count: 19,
  maps_url: "https://maps.google.com/?cid=1",
  lat: 14.66,
  lng: -17.43,
  created_at: "2026-01-01T00:00:00.000Z",
};

describe("buildLeadsCsv", () => {
  it("prepends UTF-8 BOM, uses semicolon delimiter by default, and quotes fields safely", () => {
    const csv = buildLeadsCsv([MOCK_LEAD], {
      "lead-1": {
        whatsapp: {
          content: "Bonjour Café Étoile !",
          status: "generated",
        },
        sms: {
          content: "Bonjour, découvrez notre offre.",
          status: "sent",
        },
      },
    });

    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[0]).toContain('"Nom";"Catégorie";"Adresse"');
    expect(lines[1]).toContain('"Café ""Étoile"", Dakar"');
    expect(lines[1]).toContain('"10 Rue Carnot; Plateau"');
    expect(lines[1]).toContain('"https://wa.me/221774582190?text=Bonjour%20Caf%C3%A9%20%C3%89toile%20!"');
    expect(lines[1]).toContain('"envoyé"');
  });

  it("supports comma separator when requested", () => {
    const csv = buildLeadsCsv([MOCK_LEAD], {}, ",");
    const headerLine = csv.slice(1).split("\r\n")[0];
    expect(headerLine).toContain('"Nom","Catégorie","Adresse"');
  });
});
