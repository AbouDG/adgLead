import { NextResponse } from "next/server";
import pLimit from "p-limit";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateMessagesSchema } from "@/lib/validation";
import {
  InsufficientCreditsError,
  consumeCredits,
  refundCredits,
} from "@/lib/credits";
import { checkGenerationRateLimit } from "@/lib/rate-limit";
import { generateMessagesForLead } from "@/lib/ai";
import type {
  LanguageCode,
  LeadRecord,
  MessageChannel,
  Profile,
} from "@/types/database";

export const maxDuration = 60;

export async function POST(
  request: Request,
  context: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
    }

    const allowed = await checkGenerationRateLimit(user.id);
    if (!allowed) {
      return NextResponse.json(
        { error: "Trop de générations en peu de temps. Patientez un instant." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = generateMessagesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Paramètres invalides." },
        { status: 400 }
      );
    }

    const { leadIds, channels } = parsed.data;
    const searchId = context.params.id;

    // Fetch search, profile, and selected leads (scoped to authenticated user)
    const [{ data: search }, { data: profile }, { data: leads, error: leadsError }] =
      await Promise.all([
        supabase
          .from("searches")
          .select("id, language")
          .eq("id", searchId)
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("company_name, offer_description, sender_name, full_name, tone, credits")
          .eq("id", user.id)
          .single(),
        supabase
          .from("leads")
          .select("*")
          .eq("search_id", searchId)
          .eq("user_id", user.id)
          .in("id", leadIds),
      ]);

    if (!search) {
      return NextResponse.json(
        { error: "Recherche introuvable." },
        { status: 404 }
      );
    }

    if (leadsError || !leads || leads.length === 0) {
      return NextResponse.json(
        { error: "Aucun lead valide trouvé pour cette sélection." },
        { status: 404 }
      );
    }

    // Consume 1 credit per lead before calling OpenAI
    let creditsRemaining: number;
    try {
      creditsRemaining = await consumeCredits(
        user.id,
        leads.length,
        `generate:${searchId}:${Date.now()}`
      );
    } catch (err) {
      if (err instanceof InsufficientCreditsError) {
        return NextResponse.json(
          {
            error: `Crédits insuffisants : ${leads.length} crédit(s) requis pour ce lot.`,
          },
          { status: 402 }
        );
      }
      throw err;
    }

    const admin = createAdminClient();
    const limit = pLimit(5);
    const language = (search.language || "fr") as LanguageCode;
    const sellerProfile = (profile ?? {
      company_name: null,
      offer_description: null,
      sender_name: null,
      full_name: null,
      tone: "chaleureux",
    }) as Pick<
      Profile,
      "company_name" | "offer_description" | "sender_name" | "full_name" | "tone"
    >;

    let done = 0;
    let failed = 0;
    const upsertedRows: Array<{
      lead_id: string;
      user_id: string;
      channel: MessageChannel;
      content: string;
      status: "generated";
      model: string;
    }> = [];

    await Promise.all(
      (leads as LeadRecord[]).map((lead) =>
        limit(async () => {
          try {
            const { messages, model } = await generateMessagesForLead({
              lead,
              profile: sellerProfile,
              language,
              channels,
            });

            for (const channel of channels) {
              const content = messages[channel]?.trim();
              if (content) {
                upsertedRows.push({
                  lead_id: lead.id,
                  user_id: user.id,
                  channel,
                  content,
                  status: "generated",
                  model,
                });
              }
            }
            done += 1;
          } catch {
            failed += 1;
          }
        })
      )
    );

    if (upsertedRows.length > 0) {
      const { error: upsertError } = await admin
        .from("messages")
        .upsert(upsertedRows, { onConflict: "lead_id,channel" });

      if (upsertError) {
        // Refund full batch if DB upsert fails
        creditsRemaining = await refundCredits(
          user.id,
          leads.length,
          `generate:${searchId}:db_error`
        );
        return NextResponse.json(
          { error: `Erreur sauvegarde messages: ${upsertError.message}` },
          { status: 500 }
        );
      }
    }

    if (failed > 0) {
      creditsRemaining = await refundCredits(
        user.id,
        failed,
        `generate:${searchId}:partial_failed`
      );
    }

    return NextResponse.json({
      done,
      failed,
      creditsRemaining,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erreur lors de la génération IA.",
      },
      { status: 500 }
    );
  }
}
