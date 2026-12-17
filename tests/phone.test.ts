import { describe, expect, it } from "vitest";
import { normalizePhoneToE164 } from "@/lib/phone";

describe("normalizePhoneToE164", () => {
  it("normalizes Senegal local & international numbers", () => {
    expect(normalizePhoneToE164("77 458 21 90", "SN")).toBe("+221774582190");
    expect(normalizePhoneToE164("00221 33 821 10 10", "SN")).toBe("+221338211010");
  });

  it("normalizes Côte d'Ivoire 10-digit numbers", () => {
    expect(normalizePhoneToE164("07 08 42 19 30", "CI")).toBe("+2250708421930");
  });

  it("normalizes Nigeria local numbers", () => {
    expect(normalizePhoneToE164("0803 123 4567", "NG")).toBe("+2348031234567");
  });

  it("normalizes Morocco local numbers", () => {
    expect(normalizePhoneToE164("06 61 23 45 67", "MA")).toBe("+212661234567");
  });

  it("returns null for empty or invalid numbers", () => {
    expect(normalizePhoneToE164("", "SN")).toBeNull();
    expect(normalizePhoneToE164("123", "SN")).toBeNull();
  });
});
