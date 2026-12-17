import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSearchSchema } from "@/lib/validation";
import { getCountryByCode } from "@/lib/countries";
import {
  InsufficientCreditsError,
  refundCredits,
  reserveCredits,
} from "@/lib/credits";
import { checkSearchRateLimit } from "@/lib/rate-limit";
import { startGooglePlacesRun } from "@/lib/apify";

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
    }

    const allowed = await checkSearchRateLimit(user.id);
    if (!allowed) {
      return NextResponse.json(
        {
          error:
            "Trop de recherches lancées récemment. Patientez quelques minutes.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createSearchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Paramètres invalides." },
        { status: 400 }
      );
    }

    const { query, location, country_code, max_results, language } =
      parsed.data;
    const country = getCountryByCode(country_code);
    if (!country) {
      return NextResponse.json({ error: "Pays non supporté." }, { status: 400 });
    }

    const admin = createAdminClient();

    // 1. Insert pending search
    const { data: search, error: insertError } = await admin
      .from("searches")
      .insert({
        user_id: user.id,
        query,
        location,
        country_code,
        max_results,
        language,
        status: "pending",
        credits_reserved: max_results,
      })
      .select("*")
      .single();

    if (insertError || !search) {
      return NextResponse.json(
        { error: insertError?.message || "Impossible de créer la recherche." },
        { status: 500 }
      );
    }

    // 2. Reserve credits atomically
    try {
      await reserveCredits(user.id, max_results, `search:${search.id}`);
    } catch (err) {
      await admin.from("searches").delete().eq("id", search.id);
      if (err instanceof InsufficientCreditsError) {
        return NextResponse.json(
          {
            error: `Crédits insuffisants pour réserver ${max_results} résultats. Rechargez votre solde ou réduisez la limite.`,
          },
          { status: 402 }
        );
      }
      throw err;
    }

    // 3. Start Apify run with webhook (if public URL + secret configured)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
    const webhookSecret = process.env.APIFY_WEBHOOK_SECRET;
    const canUseWebhook =
      appUrl &&
      webhookSecret &&
      !appUrl.includes("localhost") &&
      !appUrl.includes("127.0.0.1");

    const webhookUrl = canUseWebhook
      ? `${appUrl}/api/webhooks/apify?secret=${encodeURIComponent(webhookSecret)}`
      : undefined;

    try {
      const run = await startGooglePlacesRun({
        query,
        city: location,
        countryName: country.name,
        maxResults: max_results,
        language,
        webhookUrl,
      });

      const { data: updatedSearch, error: updateError } = await admin
        .from("searches")
        .update({
          status: "running",
          apify_run_id: run.runId,
          apify_dataset_id: run.datasetId ?? null,
        })
        .eq("id", search.id)
        .select("*")
        .single();

      if (updateError) {
        throw new Error(updateError.message);
      }

      return NextResponse.json({ search: updatedSearch }, { status: 201 });
    } catch (apifyErr) {
      const message =
        apifyErr instanceof Error
          ? apifyErr.message
          : "Erreur au démarrage du scraping Apify.";

      await admin
        .from("searches")
        .update({
          status: "failed",
          error: message,
          finished_at: new Date().toISOString(),
        })
        .eq("id", search.id);

      await refundCredits(user.id, max_results, `search:${search.id}:start_failed`);

      return NextResponse.json({ error: message }, { status: 502 });
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erreur interne lors du lancement de la recherche.",
      },
      { status: 500 }
    );
  }
}
