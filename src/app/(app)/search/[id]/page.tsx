import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SearchResultsClient } from "@/components/search-results-client";
import type { LeadRecord, MessageRecord, SearchRecord } from "@/types/database";

export default async function SearchDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: search }, { data: leads }, { data: profile }] =
    await Promise.all([
      supabase
        .from("searches")
        .select("*")
        .eq("id", params.id)
        .eq("user_id", user!.id)
        .maybeSingle(),
      supabase
        .from("leads")
        .select("*")
        .eq("search_id", params.id)
        .eq("user_id", user!.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("profiles")
        .select("credits")
        .eq("id", user!.id)
        .maybeSingle(),
    ]);

  if (!search) {
    notFound();
  }

  const typedLeads = (leads ?? []) as LeadRecord[];
  const leadIds = typedLeads.map((l) => l.id);

  let messages: MessageRecord[] = [];
  if (leadIds.length > 0) {
    const { data: msgRows } = await supabase
      .from("messages")
      .select("*")
      .in("lead_id", leadIds)
      .eq("user_id", user!.id);
    messages = (msgRows ?? []) as MessageRecord[];
  }

  return (
    <SearchResultsClient
      initialSearch={search as SearchRecord}
      initialLeads={typedLeads}
      initialMessages={messages}
      initialCredits={profile?.credits ?? 0}
    />
  );
}
