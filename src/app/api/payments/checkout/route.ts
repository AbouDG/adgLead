import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkoutSchema } from "@/lib/validation";
import { getCreditPack } from "@/lib/pricing";
import { getPaymentProvider } from "@/lib/paydunya";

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

    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Pack invalide." },
        { status: 400 }
      );
    }

    const pack = getCreditPack(parsed.data.packId);
    if (!pack) {
      return NextResponse.json(
        { error: "Pack de crédits introuvable." },
        { status: 404 }
      );
    }

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin
    ).replace(/\/$/, "");

    const provider = getPaymentProvider();
    const invoice = await provider.createInvoice({
      amountXof: pack.amountXof,
      credits: pack.credits,
      packName: pack.name,
      description: `adgLead — Pack ${pack.name} (${pack.credits} crédits)`,
      userId: user.id,
      returnUrl: `${appUrl}/credits?status=success`,
      cancelUrl: `${appUrl}/credits?status=cancelled`,
      callbackUrl: `${appUrl}/api/webhooks/paydunya`,
    });

    const admin = createAdminClient();
    const { error: insertError } = await admin.from("payments").insert({
      user_id: user.id,
      provider: provider.name,
      provider_token: invoice.token,
      amount_xof: pack.amountXof,
      credits: pack.credits,
      status: "pending",
      raw: invoice.raw as Record<string, unknown>,
    });

    if (insertError) {
      return NextResponse.json(
        { error: `Erreur enregistrement paiement: ${insertError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      checkoutUrl: invoice.checkoutUrl,
      token: invoice.token,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Impossible d'initialiser le paiement.",
      },
      { status: 500 }
    );
  }
}
