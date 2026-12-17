import { describe, expect, it } from "vitest";
import { enforceSmsLimit, SMS_MAX_LENGTH } from "@/lib/prompts";

describe("enforceSmsLimit", () => {
  it("keeps messages already under 160 characters unchanged", () => {
    const shortMsg =
      "Bonjour Restaurant Le Plateau, créons votre page de réservation WhatsApp en 48h. Intéressé ? — Moussa";
    expect(enforceSmsLimit(shortMsg)).toBe(shortMsg);
    expect(enforceSmsLimit(shortMsg).length).toBeLessThanOrEqual(SMS_MAX_LENGTH);
  });

  it("truncates messages exceeding 160 characters cleanly on a word boundary", () => {
    const longMsg =
      "Bonjour l'équipe de Restaurant Le Plateau à Dakar ! Nous aidons les établissements locaux à attirer plus de clients grâce à une vitrine web rapide et connectée à WhatsApp Business pour prendre des réservations tous les jours. Souhaitez-vous en parler ? — Moussa";
    const truncated = enforceSmsLimit(longMsg);

    expect(truncated.length).toBeLessThanOrEqual(SMS_MAX_LENGTH);
    expect(truncated.endsWith("…")).toBe(true);
  });
});
