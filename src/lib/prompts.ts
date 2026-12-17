import type {
  LanguageCode,
  LeadRecord,
  MessageChannel,
  Profile,
} from "@/types/database";

export const SMS_MAX_LENGTH = 160;

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  fr: "français",
  en: "anglais",
  pt: "portugais",
};

/**
 * Truncates an SMS cleanly to <= 160 characters on a word boundary when possible.
 */
export function enforceSmsLimit(text: string, maxLength = SMS_MAX_LENGTH): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }

  const slice = normalized.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace >= Math.floor(maxLength * 0.6)) {
    return `${slice.slice(0, lastSpace).trimEnd()}…`;
  }
  return `${slice.trimEnd()}…`;
}

export function buildSystemPrompt(params: {
  language: LanguageCode;
  tone: string;
  senderName: string;
}): string {
  const langLabel = LANGUAGE_LABELS[params.language];
  return [
    `Tu es un rédacteur commercial B2B expert du marché africain.`,
    `Langue de rédaction obligatoire : ${langLabel}.`,
    `Style : vouvoiement poli, ton ${params.tone}, chaleureux et respectueux, adapté aux dirigeants et commerçants locaux.`,
    `Règles strictes :`,
    `- N'invente AUCUNE information factuelle sur l'entreprise cible ni sur ses résultats.`,
    `- Utilise uniquement les faits fournis dans le prompt utilisateur.`,
    `- Un seul appel à l'action clair et léger (ex: répondre par message ou convenir d'un bref appel).`,
    `- Signe avec le nom : "${params.senderName}".`,
    `- WhatsApp : entre 300 et 500 caractères, commence par une accroche citant l'activité ou la ville, maximum 1 emoji.`,
    `- SMS : 160 caractères MAXIMUM (espaces et signature compris), très direct, sans emoji.`,
    `- Facebook : message destiné à Messenger ou à la page de l'entreprise, 2 à 4 phrases fluides.`,
  ].join("\n");
}

function buildLeadSignals(lead: LeadRecord): string[] {
  const signals: string[] = [];
  if (!lead.website) {
    signals.push(
      "Absence de site web détectée → opportunité d'aborder la visibilité en ligne ou la prise de commande/réservation."
    );
  }
  if (lead.rating !== null && lead.rating < 4) {
    signals.push(
      `Note Google modérée (${lead.rating}/5) → angle pertinent sur l'e-réputation et la collecte d'avis clients.`
    );
  }
  if (!lead.facebook_url && !lead.instagram_url) {
    signals.push("Peu ou pas de présence sociale indexée.");
  }
  return signals;
}

export function buildUserPrompt(params: {
  profile: Pick<
    Profile,
    "company_name" | "offer_description" | "sender_name" | "full_name"
  >;
  lead: LeadRecord;
  channels: MessageChannel[];
}): string {
  const { profile, lead, channels } = params;
  const signals = buildLeadSignals(lead);

  const offer =
    profile.offer_description?.trim() ||
    "Solutions digitales et accompagnement commercial pour développer votre clientèle locale.";
  const company = profile.company_name?.trim() || "Notre équipe";
  const sender =
    profile.sender_name?.trim() || profile.full_name?.trim() || "Votre conseiller";

  return [
    `=== PROFIL VENDEUR ===`,
    `Entreprise : ${company}`,
    `Signataire : ${sender}`,
    `Offre : ${offer}`,
    ``,
    `=== PROSPECT (FAITS VÉRIFIÉS) ===`,
    `Nom : ${lead.name}`,
    `Catégorie : ${lead.category ?? "Non précisée"}`,
    `Ville : ${lead.city ?? "Non précisée"} (${lead.country_code ?? ""})`,
    `Site web : ${lead.website ? `Oui (${lead.website})` : "Non"}`,
    `Réseaux : ${
      [
        lead.facebook_url ? "Facebook" : null,
        lead.instagram_url ? "Instagram" : null,
      ]
        .filter(Boolean)
        .join(", ") || "Aucun détecté"
    }`,
    `Note Google : ${
      lead.rating !== null ? `${lead.rating}/5 (${lead.reviews_count ?? 0} avis)` : "Non disponible"
    }`,
    signals.length > 0 ? `Signaux commerciaux :\n- ${signals.join("\n- ")}` : "",
    ``,
    `=== CANAUX DEMANDÉS ===`,
    `Génère uniquement les clés JSON pour : ${channels.join(", ")}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildMessageJsonSchema(channels: MessageChannel[]) {
  const properties: Record<string, { type: "string"; description: string }> = {};
  for (const channel of channels) {
    if (channel === "whatsapp") {
      properties.whatsapp = {
        type: "string",
        description:
          "Message WhatsApp de 300 à 500 caractères avec accroche activité/ville et au plus 1 emoji.",
      };
    } else if (channel === "sms") {
      properties.sms = {
        type: "string",
        description: "Message SMS strictement inférieur ou égal à 160 caractères.",
      };
    } else if (channel === "facebook") {
      properties.facebook = {
        type: "string",
        description: "Message Facebook Messenger de 2 à 4 phrases.",
      };
    }
  }

  return {
    name: "lead_outreach_messages",
    strict: true,
    schema: {
      type: "object" as const,
      properties,
      required: [...channels],
      additionalProperties: false,
    },
  };
}
