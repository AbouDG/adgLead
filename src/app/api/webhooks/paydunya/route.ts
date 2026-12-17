import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { addCredits } from "@/lib/credits";
import { getPaymentProvider } from "@/lib/paydunya";

interface PayDunyaIpnPayload {
  hash?: string;
  invoice?: { token?: string };
  token?: string;
  data?: {
    hash?: string;
    invoice?: { token?: string };
  };
}

async function parsePayDunyaBody(request: Request): Promise<PayDunyaIpnPayload> {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await request.json().catch(() => ({}))) as PayDunyaIpnPayload;
  }

  const text = await request.text();
  const params = new URLSearchParams(text);
  const rawData = params.get("data");
  if (rawData) {
    try {
      return { data: JSON.parse(rawData) } as PayDunyaIpnPayload;
    } catch {
      // Fallback to flat params
    }
  }

  return {
    hash: params.get("hash") ?? params.get("data[hash]") ?? undefined,
    token:
      params.get("token") ??
      params.get("data[invoice][token]") ??
      undefined,
  };
}

export async function POST(request: Request) {
  try {
    const payload = await parsePayDunyaBody(request);
    const receivedHash = payload.data?.hash ?? payload.hash;
    const token =
      payload.data?.invoice?.token ?? payload.invoice?.token ?? payload.token;

    const provider = getPaymentProvider();
    if (!provider.verifyWebhookHash(receivedHash)) {
      return NextResponse.json({ error: "Invalid IPN hash" }, { status: 401 });
    }

    if (!token) {
      return NextResponse.json({ error: "Missing token" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: payment, error: paymentError } = await admin
      .from("payments")
      .select("*")
      .eq("provider_token", token)
      .maybeSingle();

    if (paymentError || !payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    // Idempotent check
    if (payment.status === "completed") {
      return NextResponse.json({ ok: true, alreadyCompleted: true });
    }

    const confirmed = await provider.confirmInvoice(token);

    if (confirmed.status === "completed") {
      const { data: transitioned } = await admin
        .from("payments")
        .update({
          status: "completed",
          raw: confirmed.raw as Record<string, unknown>,
        })
        .eq("id", payment.id)
        .neq("status", "completed")
        .select("id")
        .maybeSingle();

      if (transitioned) {
        await addCredits(
          payment.user_id,
          payment.credits,
          `payment:${payment.id}`
        );
      }

      return NextResponse.json({ ok: true, status: "completed" });
    }

    if (confirmed.status === "failed" || confirmed.status === "cancelled") {
      await admin
        .from("payments")
        .update({
          status: confirmed.status,
          raw: confirmed.raw as Record<string, unknown>,
        })
        .eq("id", payment.id)
        .eq("status", "pending");
    }

    return NextResponse.json({ ok: true, status: confirmed.status });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "PayDunya IPN error.",
      },
      { status: 500 }
    );
  }
}
