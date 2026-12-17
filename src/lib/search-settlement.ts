import { createAdminClient } from "@/lib/supabase/admin";
import { getApifyDatasetItems, getApifyRun } from "@/lib/apify";
import { refundCredits } from "@/lib/credits";
import { normalizeApifyItems } from "@/lib/normalize";
import type { SearchRecord } from "@/types/database";

const FINAL_APIFY_FAILURE_STATUSES = new Set([
  "FAILED",
  "ABORTED",
  "TIMED-OUT",
  "TIMED_OUT",
]);

/**
 * Settles a running/pending search by inspecting the real Apify run status,
 * normalizing & batch-upserting dataset items, and reconciling reserved credits.
 * Idempotent: returns early if the search already reached a final status.
 */
export async function settleSearchFromApify(search: SearchRecord) {
  if (search.status === "succeeded" || search.status === "failed") {
    return {
      status: search.status,
      resultsCount: search.results_count,
      alreadyFinal: true,
    };
  }

  if (!search.apify_run_id) {
    return {
      status: search.status,
      resultsCount: search.results_count,
      alreadyFinal: false,
    };
  }

  const admin = createAdminClient();
  const run = await getApifyRun(search.apify_run_id);

  if (!run) {
    throw new Error(`Apify run ${search.apify_run_id} introuvable.`);
  }

  if (run.status === "READY" || run.status === "RUNNING") {
    return {
      status: "running" as const,
      resultsCount: search.results_count,
      alreadyFinal: false,
    };
  }

  if (FINAL_APIFY_FAILURE_STATUSES.has(run.status)) {
    // Only refund if we transition atomically from non-final to failed
    const { data: updated } = await admin
      .from("searches")
      .update({
        status: "failed",
        error: `Le scraping Apify a terminé avec le statut : ${run.status}`,
        finished_at: new Date().toISOString(),
      })
      .eq("id", search.id)
      .in("status", ["pending", "running"])
      .select("id")
      .maybeSingle();

    if (updated && search.credits_reserved > 0) {
      await refundCredits(
        search.user_id,
        search.credits_reserved,
        `search:${search.id}:failed`
      );
    }

    return {
      status: "failed" as const,
      resultsCount: 0,
      alreadyFinal: false,
    };
  }

  if (run.status === "SUCCEEDED") {
    const datasetId = run.defaultDatasetId || search.apify_dataset_id;
    const rawItems = datasetId ? await getApifyDatasetItems(datasetId) : [];

    const normalizedLeads = normalizeApifyItems(rawItems, {
      searchId: search.id,
      userId: search.user_id,
      defaultCity: search.location,
      defaultCountryCode: search.country_code,
    });

    // Respect the max_results ceiling the user reserved credits for
    const cappedLeads = normalizedLeads.slice(0, search.max_results);

    // Batch upsert in chunks of 500
    for (let i = 0; i < cappedLeads.length; i += 500) {
      const batch = cappedLeads.slice(i, i + 500);
      const { error: upsertError } = await admin
        .from("leads")
        .upsert(batch, { onConflict: "search_id,place_id" });

      if (upsertError) {
        throw new Error(`Erreur insertion leads: ${upsertError.message}`);
      }
    }

    const actualCount = cappedLeads.length;

    const { data: updated } = await admin
      .from("searches")
      .update({
        status: "succeeded",
        apify_dataset_id: datasetId ?? null,
        results_count: actualCount,
        finished_at: new Date().toISOString(),
      })
      .eq("id", search.id)
      .in("status", ["pending", "running"])
      .select("id")
      .maybeSingle();

    if (updated) {
      const surplus = Math.max(0, search.credits_reserved - actualCount);
      if (surplus > 0) {
        await refundCredits(
          search.user_id,
          surplus,
          `search:${search.id}:surplus`
        );
      }
    }

    return {
      status: "succeeded" as const,
      resultsCount: actualCount,
      alreadyFinal: false,
    };
  }

  return {
    status: search.status,
    resultsCount: search.results_count,
    alreadyFinal: false,
  };
}
