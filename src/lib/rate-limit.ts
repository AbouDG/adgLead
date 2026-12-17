import { createAdminClient } from "@/lib/supabase/admin";

export async function checkSearchRateLimit(
  userId: string,
  maxPerTenMinutes = 10
): Promise<boolean> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();

  const { count, error } = await admin
    .from("searches")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);

  if (error) return true;
  return (count ?? 0) < maxPerTenMinutes;
}

export async function checkGenerationRateLimit(
  userId: string,
  maxBatchesPerFiveMinutes = 25
): Promise<boolean> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - 5 * 60 * 1000).toISOString();

  const { count, error } = await admin
    .from("credit_transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("type", "generation")
    .gte("created_at", since);

  if (error) return true;
  return (count ?? 0) < maxBatchesPerFiveMinutes;
}
