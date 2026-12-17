import crypto from "node:crypto";

export interface CheckoutInvoiceRequest {
  amountXof: number;
  credits: number;
  packName: string;
  description: string;
  userId: string;
  returnUrl: string;
  cancelUrl: string;
  callbackUrl: string;
}

export interface CheckoutInvoiceResponse {
  token: string;
  checkoutUrl: string;
  raw: unknown;
}

export interface ConfirmedInvoice {
  status: "completed" | "pending" | "failed" | "cancelled";
  amountXof: number | null;
  raw: unknown;
}

export interface PaymentProvider {
  readonly name: string;
  createInvoice(req: CheckoutInvoiceRequest): Promise<CheckoutInvoiceResponse>;
  confirmInvoice(token: string): Promise<ConfirmedInvoice>;
  verifyWebhookHash(receivedHash: string | null | undefined): boolean;
}

function getPayDunyaBaseUrl(): string {
  const mode = process.env.PAYDUNYA_MODE === "live" ? "live" : "test";
  return mode === "live"
    ? "https://app.paydunya.com/api/v1"
    : "https://app.paydunya.com/sandbox-api/v1";
}

function getPayDunyaHeaders(): Record<string, string> {
  const masterKey = process.env.PAYDUNYA_MASTER_KEY;
  const privateKey = process.env.PAYDUNYA_PRIVATE_KEY;
  const token = process.env.PAYDUNYA_TOKEN;

  if (!masterKey || !privateKey || !token) {
    throw new Error(
      "Missing PAYDUNYA_MASTER_KEY, PAYDUNYA_PRIVATE_KEY or PAYDUNYA_TOKEN."
    );
  }

  return {
    "Content-Type": "application/json",
    "PAYDUNYA-MASTER-KEY": masterKey,
    "PAYDUNYA-PRIVATE-KEY": privateKey,
    "PAYDUNYA-TOKEN": token,
  };
}

export class PayDunyaProvider implements PaymentProvider {
  readonly name = "paydunya";

  async createInvoice(
    req: CheckoutInvoiceRequest
  ): Promise<CheckoutInvoiceResponse> {
    const baseUrl = getPayDunyaBaseUrl();
    const payload = {
      invoice: {
        total_amount: req.amountXof,
        description: req.description,
      },
      store: {
        name: "adgLead",
        tagline: "Prospection B2B intelligente en Afrique",
      },
      actions: {
        cancel_url: req.cancelUrl,
        return_url: req.returnUrl,
        callback_url: req.callbackUrl,
      },
      custom_data: {
        user_id: req.userId,
        credits: req.credits,
        pack_name: req.packName,
      },
    };

    const res = await fetch(`${baseUrl}/checkout-invoice/create`, {
      method: "POST",
      headers: getPayDunyaHeaders(),
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as {
      response_code?: string;
      response_text?: string;
      token?: string;
    };

    if (!res.ok || data.response_code !== "00" || !data.token) {
      throw new Error(
        data.response_text || "Impossible de créer la facture PayDunya."
      );
    }

    return {
      token: data.token,
      checkoutUrl: data.response_text!,
      raw: data,
    };
  }

  async confirmInvoice(token: string): Promise<ConfirmedInvoice> {
    const baseUrl = getPayDunyaBaseUrl();
    const res = await fetch(
      `${baseUrl}/checkout-invoice/confirm/${encodeURIComponent(token)}`,
      {
        method: "GET",
        headers: getPayDunyaHeaders(),
      }
    );

    const data = (await res.json()) as {
      status?: string;
      invoice?: { total_amount?: number | string };
    };

    const rawStatus = (data.status || "").toLowerCase();
    let status: ConfirmedInvoice["status"] = "pending";
    if (rawStatus === "completed") status = "completed";
    else if (rawStatus === "cancelled") status = "cancelled";
    else if (rawStatus === "failed") status = "failed";

    const parsedAmount = Number(data.invoice?.total_amount);

    return {
      status,
      amountXof: Number.isFinite(parsedAmount) ? parsedAmount : null,
      raw: data,
    };
  }

  verifyWebhookHash(receivedHash: string | null | undefined): boolean {
    const masterKey = process.env.PAYDUNYA_MASTER_KEY;
    if (!masterKey || !receivedHash) return false;

    const expectedHash = crypto
      .createHash("sha512")
      .update(masterKey)
      .digest("hex");

    const a = Buffer.from(expectedHash, "utf8");
    const b = Buffer.from(receivedHash.trim().toLowerCase(), "utf8");
    if (a.length !== b.length) return false;

    return crypto.timingSafeEqual(a, b);
  }
}

export function getPaymentProvider(): PaymentProvider {
  return new PayDunyaProvider();
}
