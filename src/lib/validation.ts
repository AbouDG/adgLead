import { z } from "zod";
import { COUNTRY_BY_CODE } from "./countries";

export const createSearchSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Précisez l'activité recherchée (ex. restaurants, cliniques).")
    .max(80, "La requête ne doit pas dépasser 80 caractères."),
  location: z
    .string()
    .trim()
    .min(2, "Précisez la ville cible (ex. Dakar, Abidjan).")
    .max(80, "La ville ne doit pas dépasser 80 caractères."),
  country_code: z
    .string()
    .trim()
    .toUpperCase()
    .refine((code) => COUNTRY_BY_CODE.has(code), "Pays non supporté."),
  max_results: z.coerce
    .number()
    .int()
    .min(1, "Minimum 1 résultat.")
    .max(200, "Maximum 200 résultats par recherche."),
  language: z.enum(["fr", "en", "pt"]).default("fr"),
});

export const generateMessagesSchema = z.object({
  leadIds: z
    .array(z.string().uuid())
    .min(1, "Sélectionnez au moins un lead.")
    .max(10, "Maximum 10 leads par lot."),
  channels: z
    .array(z.enum(["whatsapp", "sms", "facebook"]))
    .min(1, "Choisissez au moins un canal.")
    .max(3),
});

export const updateMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Le message ne peut pas être vide.")
    .max(2000, "Message trop long.")
    .optional(),
  status: z.enum(["generated", "edited", "sent"]).optional(),
});

export const updateProfileSchema = z.object({
  full_name: z.string().trim().max(100).optional().or(z.literal("")),
  company_name: z.string().trim().max(120).optional().or(z.literal("")),
  offer_description: z
    .string()
    .trim()
    .max(1200, "Description trop longue (max 1200 caractères).")
    .optional()
    .or(z.literal("")),
  sender_name: z.string().trim().max(80).optional().or(z.literal("")),
  tone: z
    .enum(["chaleureux", "professionnel", "direct", "consultatif"])
    .default("chaleureux"),
  default_language: z.enum(["fr", "en", "pt"]).default("fr"),
});

export const checkoutSchema = z.object({
  packId: z.string().min(1, "Pack requis."),
});
