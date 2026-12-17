import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { settleSearchFromApify } from "@/lib/search-settlement";
import type { SearchRecord } from "@/types/database";

export const maxDuration = 60;

function verifySecretConstantTime(provided: string | null): boolean {
  const expected = process.env.APIFY_WEBHOOK_SECRET;
  if (!expected || !provided) return false;

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const providedSecret = searchParams.get("secret");

  if (!verifySecretConstantTime(providedSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = (await request.json().catch(() => ({}))) as {
      runId?: string;
      resource?: { id?: string };
    };

    const runId = payload.runId || payload.resource?.id;
    if (!runId) {
      return NextResponse.json({ error: "Missing runId" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: search, error } = await admin
      .from("searches")
      .select("*")
      .eq("apify_run_id", runId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!search) {
      return NextResponse.json({ ignored: true, reason: "search_not_found" });
    }

    const result = await settleSearchFromApify(search as SearchRecord);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Webhook processing failed.",
      },
      { status: 500 }
    );
  }
}
