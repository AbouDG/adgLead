import Papa from "papaparse";
import type { LeadRecord, MessageChannel, MessageRecord } from "@/types/database";
import { buildWhatsAppLink } from "./utils";

export const UTF8_BOM = "\uFEFF";

export const CSV_HEADERS = [
  "Nom",
  "Catégorie",
  "Adresse",
  "Ville",
  "Pays",
  "Téléphone (E.164)",
  "Site",
  "Email",
  "Facebook",
  "Instagram",
  "Note",
  "Avis",
  "Lien Maps",
  "Message WhatsApp",
  "Lien WhatsApp",
  "Message SMS",
  "Message Facebook",
  "Statut",
] as const;

export type LeadMessagesMap = Record<
  string,
  Partial<Record<MessageChannel, Pick<MessageRecord, "content" | "status">>>
>;

function computeOverallLeadStatus(
  msgs: Partial<Record<MessageChannel, Pick<MessageRecord, "content" | "status">>> | undefined
): string {
  if (!msgs) return "nouveau";
  const entries = Object.values(msgs).filter(Boolean);
  if (entries.length === 0) return "nouveau";
  if (entries.some((m) => m?.status === "sent")) return "envoyé";
  if (entries.some((m) => m?.status === "edited")) return "modifié";
  return "généré";
}

/**
 * Generates an Excel-ready UTF-8 CSV with BOM and semicolon (French Excel) or comma delimiter.
 */
export function buildLeadsCsv(
  leads: LeadRecord[],
  messagesByLeadId: LeadMessagesMap,
  separator: ";" | "," = ";"
): string {
  const rows = leads.map((lead) => {
    const msgs = messagesByLeadId[lead.id];
    const whatsappMsg = msgs?.whatsapp?.content ?? "";
    const smsMsg = msgs?.sms?.content ?? "";
    const facebookMsg = msgs?.facebook?.content ?? "";
    const whatsappLink =
      lead.phone_e164 && whatsappMsg
        ? buildWhatsAppLink(lead.phone_e164, whatsappMsg)
        : lead.phone_e164
          ? buildWhatsAppLink(lead.phone_e164)
          : "";

    return [
      lead.name ?? "",
      lead.category ?? "",
      lead.address ?? "",
      lead.city ?? "",
      lead.country_code ?? "",
      lead.phone_e164 ?? lead.phone_raw ?? "",
      lead.website ?? "",
      lead.email ?? "",
      lead.facebook_url ?? "",
      lead.instagram_url ?? "",
      lead.rating !== null && lead.rating !== undefined ? String(lead.rating) : "",
      lead.reviews_count !== null && lead.reviews_count !== undefined
        ? String(lead.reviews_count)
        : "",
      lead.maps_url ?? "",
      whatsappMsg,
      whatsappLink,
      smsMsg,
      facebookMsg,
      computeOverallLeadStatus(msgs),
    ];
  });

  const csvBody = Papa.unparse(
    {
      fields: [...CSV_HEADERS],
      data: rows,
    },
    {
      delimiter: separator,
      quotes: true,
      newline: "\r\n",
    }
  );

  return UTF8_BOM + csvBody;
}
