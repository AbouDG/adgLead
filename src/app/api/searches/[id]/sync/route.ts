import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { settleSearchFromApify } from "@/lib/search-settlement";
import type { SearchRecord } from "@/types/database";

export const maxDuration = 60;

export async function POST(
  _request: Request,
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

    const { data: search, error } = await supabase
      .from("searches")
      .select("*")
      .eq("id", context.params.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !search) {
      return NextResponse.json(
        { error: "Recherche introuvable." },
        { status: 404 }
      );
    }

    const result = await settleSearchFromApify(search as SearchRecord);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Impossible de synchroniser le run Apify.",
      },
      { status: 500 }
    );
  }
}
