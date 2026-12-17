import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildLeadsCsv, type LeadMessagesMap } from "@/lib/csv";
import { slugifyFilename } from "@/lib/utils";
import type { LeadRecord, MessageRecord } from "@/types/database";

export async function GET(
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

    const { searchParams } = new URL(request.url);
    const separator = searchParams.get("sep") === "comma" ? "," : ";";

    const { data: search, error: searchError } = await supabase
      .from("searches")
      .select("id, query, location")
      .eq("id", context.params.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (searchError || !search) {
      return NextResponse.json(
        { error: "Recherche introuvable." },
        { status: 404 }
      );
    }

    const { data: leads, error: leadsError } = await supabase
      .from("leads")
      .select("*")
      .eq("search_id", search.id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (leadsError) {
      return NextResponse.json({ error: leadsError.message }, { status: 500 });
    }

    const typedLeads = (leads ?? []) as LeadRecord[];
    const leadIds = typedLeads.map((l) => l.id);

    const messagesByLeadId: LeadMessagesMap = {};
    if (leadIds.length > 0) {
      const { data: messages } = await supabase
        .from("messages")
        .select("lead_id, channel, content, status")
        .in("lead_id", leadIds)
        .eq("user_id", user.id);

      for (const msg of (messages ?? []) as Pick<
        MessageRecord,
        "lead_id" | "channel" | "content" | "status"
      >[]) {
        if (!messagesByLeadId[msg.lead_id]) {
          messagesByLeadId[msg.lead_id] = {};
        }
        messagesByLeadId[msg.lead_id][msg.channel] = {
          content: msg.content,
          status: msg.status,
        };
      }
    }

    const csv = buildLeadsCsv(typedLeads, messagesByLeadId, separator);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const querySlug = slugifyFilename(`${search.query}-${search.location}`) || "leads";
    const filename = `adglead-${querySlug}-${dateStamp}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Erreur lors de l'export CSV." },
      { status: 500 }
    );
  }
}
