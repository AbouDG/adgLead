import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import type {
  LanguageCode,
  LeadRecord,
  MessageChannel,
  Profile,
} from "@/types/database";
import {
  SMS_MAX_LENGTH,
  buildMessageJsonSchema,
  buildSystemPrompt,
  buildUserPrompt,
  enforceSmsLimit,
} from "./prompts";

export type GeneratedChannelMessages = Partial<Record<MessageChannel, string>>;

interface ProviderRequest {
  systemPrompt: string;
  userPrompt: string;
  channels: MessageChannel[];
}

function getAnthropicClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("Missing ANTHROPIC_API_KEY environment variable.");
  }
  return new Anthropic({ apiKey });
}

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY environment variable.");
  }
  return new OpenAI({ apiKey });
}

async function requestWithAnthropic(
  req: ProviderRequest
): Promise<{ messages: GeneratedChannelMessages; model: string }> {
  const client = getAnthropicClient();
  const model = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5-20251001";
  const jsonSchema = buildMessageJsonSchema(req.channels);

  const response = await client.messages.create({
    model,
    max_tokens: 1024,
    system: req.systemPrompt,
    messages: [{ role: "user", content: req.userPrompt }],
    tools: [
      {
        name: "submit_outreach_messages",
        description:
          "Enregistre les messages de prospection personnalisés pour les canaux demandés.",
        input_schema: jsonSchema.schema,
      },
    ],
    tool_choice: { type: "tool", name: "submit_outreach_messages" },
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Réponse Anthropic sans outil structuré.");
  }

  return {
    messages: toolUse.input as GeneratedChannelMessages,
    model: response.model || model,
  };
}

async function requestWithOpenAI(
  req: ProviderRequest
): Promise<{ messages: GeneratedChannelMessages; model: string }> {
  const client = getOpenAIClient();
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const response = await client.chat.completions.create({
    model,
    temperature: 0.65,
    messages: [
      { role: "system", content: req.systemPrompt },
      { role: "user", content: req.userPrompt },
    ],
    response_format: {
      type: "json_schema",
      json_schema: buildMessageJsonSchema(req.channels),
    },
  });

  const rawContent = response.choices[0]?.message?.content;
  if (!rawContent) {
    throw new Error("Réponse OpenAI vide.");
  }

  return {
    messages: JSON.parse(rawContent) as GeneratedChannelMessages,
    model,
  };
}

async function requestStructuredMessages(
  req: ProviderRequest
): Promise<{ messages: GeneratedChannelMessages; model: string }> {
  if (process.env.ANTHROPIC_API_KEY) {
    return requestWithAnthropic(req);
  }
  if (process.env.OPENAI_API_KEY) {
    return requestWithOpenAI(req);
  }
  throw new Error(
    "Aucune clé IA configurée (ANTHROPIC_API_KEY ou OPENAI_API_KEY)."
  );
}

export async function generateMessagesForLead(params: {
  lead: LeadRecord;
  profile: Pick<
    Profile,
    "company_name" | "offer_description" | "sender_name" | "full_name" | "tone"
  >;
  language: LanguageCode;
  channels: MessageChannel[];
}): Promise<{ messages: GeneratedChannelMessages; model: string }> {
  const senderName =
    params.profile.sender_name?.trim() ||
    params.profile.full_name?.trim() ||
    params.profile.company_name?.trim() ||
    "L'équipe adgLead";

  const systemPrompt = buildSystemPrompt({
    language: params.language,
    tone: params.profile.tone || "chaleureux",
    senderName,
  });

  const userPrompt = buildUserPrompt({
    profile: params.profile,
    lead: params.lead,
    channels: params.channels,
  });

  const { messages: generated, model } = await requestStructuredMessages({
    systemPrompt,
    userPrompt,
    channels: params.channels,
  });

  // Server-side guard for SMS 160-char ceiling: regenerate SMS once if exceeded, then truncate cleanly.
  if (
    params.channels.includes("sms") &&
    generated.sms &&
    generated.sms.trim().length > SMS_MAX_LENGTH
  ) {
    try {
      const retry = await requestStructuredMessages({
        systemPrompt,
        userPrompt: `${userPrompt}\n\nIMPORTANT : Le SMS précédent faisait ${generated.sms.length} caractères. Raccourcis-le impérativement à <= ${SMS_MAX_LENGTH} caractères.`,
        channels: ["sms"],
      });
      if (retry.messages.sms) {
        generated.sms = retry.messages.sms;
      }
    } catch {
      // Fallback to deterministic clean truncation below
    }
    generated.sms = enforceSmsLimit(generated.sms);
  } else if (generated.sms) {
    generated.sms = enforceSmsLimit(generated.sms);
  }

  return { messages: generated, model };
}
