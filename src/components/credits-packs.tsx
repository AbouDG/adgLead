"use client";

import { useState } from "react";
import { Check, Loader2, Smartphone } from "lucide-react";
import { CREDIT_PACKS } from "@/lib/pricing";
import { formatXof } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function CreditsPacks() {
  const [loadingPackId, setLoadingPackId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout(packId: string) {
    setError(null);
    setLoadingPackId(packId);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      });

      const data = (await res.json()) as {
        checkoutUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.checkoutUrl) {
        setError(data.error || "Impossible d'ouvrir le paiement PayDunya.");
        setLoadingPackId(null);
        return;
      }

      window.location.href = data.checkoutUrl;
    } catch {
      setError("Erreur réseau lors de la création de la facture.");
      setLoadingPackId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        {CREDIT_PACKS.map((pack) => {
          const highlighted = pack.id === "growth-500";
          const isLoading = loadingPackId === pack.id;
          return (
            <div
              key={pack.id}
              className={
                highlighted
                  ? "flex flex-col justify-between rounded-3xl border-2 border-sky-500 bg-white p-6 shadow-soft"
                  : "flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm"
              }
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-950">
                    {pack.name}
                  </h3>
                  {pack.badge && (
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
                      {pack.badge}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {pack.description}
                </p>
                <p className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950">
                  {formatXof(pack.amountXof)}
                </p>
                <p className="mt-0.5 font-mono text-xs font-medium text-slate-500">
                  {pack.credits} crédits · {pack.unitPriceXof} FCFA / crédit
                </p>
                <ul className="mt-5 space-y-2 text-xs text-slate-600">
                  {pack.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                className="mt-6 w-full"
                variant={highlighted ? "default" : "outline"}
                disabled={loadingPackId !== null}
                onClick={() => handleCheckout(pack.id)}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Smartphone className="h-4 w-4" />
                )}
                Payer avec PayDunya
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
