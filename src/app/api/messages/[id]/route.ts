import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateMessageSchema } from "@/lib/validation";

export async function PATCH(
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

    const body = await request.json();
    const parsed = updateMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const updates: Record<string, string> = {};
    if (parsed.data.content !== undefined) {
      updates.content = parsed.data.content;
      if (!parsed.data.status) {
        updates.status = "edited";
      }
    }
    if (parsed.data.status !== undefined) {
      updates.status = parsed.data.status;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Aucune modification fournie." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("messages")
      .update(updates)
      .eq("id", context.params.id)
      .eq("user_id", user.id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json(
        { error: "Message introuvable." },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: data });
  } catch {
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du message." },
      { status: 500 }
    );
  }
}
