export type LanguageCode = "fr" | "en" | "pt";

export type SearchStatus = "pending" | "running" | "succeeded" | "failed";

export type MessageChannel = "whatsapp" | "sms" | "facebook";

export type MessageStatus = "generated" | "edited" | "sent";

export type CreditTransactionType =
  | "bonus"
  | "purchase"
  | "scrape_reserve"
  | "scrape_refund"
  | "generation";

export type PaymentStatus = "pending" | "completed" | "failed" | "cancelled";

export interface Profile {
  id: string;
  full_name: string | null;
  company_name: string | null;
  offer_description: string | null;
  sender_name: string | null;
  tone: string;
  default_language: LanguageCode;
  credits: number;
  created_at: string;
  updated_at: string;
}

export interface SearchRecord {
  id: string;
  user_id: string;
  query: string;
  location: string;
  country_code: string;
  max_results: number;
  language: LanguageCode;
  status: SearchStatus;
  apify_run_id: string | null;
  apify_dataset_id: string | null;
  results_count: number;
  credits_reserved: number;
  error: string | null;
  created_at: string;
  finished_at: string | null;
}

export interface LeadRecord {
  id: string;
  search_id: string;
  user_id: string;
  place_id: string;
  name: string;
  category: string | null;
  address: string | null;
  city: string | null;
  country_code: string | null;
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
  raw?: unknown;
  created_at: string;
}

export interface MessageRecord {
  id: string;
  lead_id: string;
  user_id: string;
  channel: MessageChannel;
  content: string;
  status: MessageStatus;
  model: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadWithMessages extends LeadRecord {
  messages: Partial<Record<MessageChannel, MessageRecord>>;
}

export interface CreditTransactionRecord {
  id: string;
  user_id: string;
  amount: number;
  type: CreditTransactionType;
  reference: string | null;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  user_id: string;
  provider: string;
  provider_token: string | null;
  amount_xof: number;
  credits: number;
  status: PaymentStatus;
  created_at: string;
  updated_at: string;
}
