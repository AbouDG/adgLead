import { createAdminClient } from "@/lib/supabase/admin";

export class InsufficientCreditsError extends Error {
  constructor(message = "Solde de crédits insuffisant.") {
    super(message);
    this.name = "InsufficientCreditsError";
  }
}

function handleRpcError(error: { message?: string }): never {
  if (error.message?.includes("INSUFFICIENT_CREDITS")) {
    throw new InsufficientCreditsError();
  }
  throw new Error(error.message || "Erreur lors de la mise à jour des crédits.");
}

export async function reserveCredits(
  userId: string,
  amount: number,
  reference: string
): Promise<number> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("reserve_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_reference: reference,
  });

  if (error) handleRpcError(error);
  return data as number;
}

export async function refundCredits(
  userId: string,
  amount: number,
  reference: string
): Promise<number> {
  if (amount <= 0) return 0;
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("refund_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_reference: reference,
  });

  if (error) handleRpcError(error);
  return data as number;
}

export async function consumeCredits(
  userId: string,
  amount: number,
  reference: string
): Promise<number> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("consume_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_reference: reference,
  });

  if (error) handleRpcError(error);
  return data as number;
}

export async function addCredits(
  userId: string,
  amount: number,
  reference: string
): Promise<number> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("add_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_reference: reference,
  });

  if (error) handleRpcError(error);
  return data as number;
}
